import Foundation
import UIKit
import Vision
import VisionKit
import ShazamKit
import AVFoundation
import WebKit
import Capacitor

/// The app's own window: same as Capacitor's, plus Polaris' native reader.
class SelectorViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(PolarisVisionPlugin())
    }
}

// MARK: - Polaris colours and type (same as the app: paper, ink, hot, cyan)

enum PS {
    static let paper = UIColor(red: 0xf2 / 255, green: 0xef / 255, blue: 0xe6 / 255, alpha: 1)
    static let ink = UIColor(red: 0x0b / 255, green: 0x0b / 255, blue: 0x0d / 255, alpha: 1)
    static let hot = UIColor(red: 1, green: 0x4d / 255, blue: 0x1a / 255, alpha: 1)
    static let cyan = UIColor(red: 0x1a / 255, green: 0xe0 / 255, blue: 1, alpha: 1)
    static let ok = UIColor(red: 0x0a / 255, green: 0x9b / 255, blue: 0x5a / 255, alpha: 1)
    static func head(_ size: CGFloat) -> UIFont { UIFont.systemFont(ofSize: size, weight: .black, width: .condensed) }
    static func mono(_ size: CGFloat, _ bold: Bool = false) -> UIFont { UIFont.monospacedSystemFont(ofSize: size, weight: bold ? .bold : .regular) }
}

// MARK: - The plugin

/// Reads records with Apple's own eyes, all on the phone:
///  · analyze: one picture (words + retail barcodes), coordinates 0…1, top-left origin
///  · live*: Apple's Live Text camera (VisionKit) full screen in Polaris' colours; it streams what it reads to the app
///  · print: stickers and sheets through AirPrint (or Save to Files / Share from the same sheet)
@objc(PolarisVisionPlugin)
public class PolarisVisionPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PolarisVisionPlugin"
    public let jsName = "PolarisVision"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "recognizeSong", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopRecognition", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "analyze", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "liveAvailable", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "liveStart", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "liveUpdate", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "liveShoot", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "liveStop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "printPage", returnType: CAPPluginReturnPromise)
    ]
    private let queue = DispatchQueue(label: "mx.polarissoundlab.selector.vision", qos: .userInitiated)
    private var cancelRecognition: (() -> Void)?

    @objc func stopRecognition(_ call: CAPPluginCall) {
        Task { @MainActor in
            self.cancelRecognition?()
            call.resolve()
        }
    }

    @objc func recognizeSong(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *) else { call.reject("unsupported"); return }
        Task { @MainActor in
            self.cancelRecognition?()
            let session = SHManagedSession()
            var ended = false
            self.cancelRecognition = {
                guard !ended else { return }
                ended = true
                session.cancel()
                self.cancelRecognition = nil
                call.reject("cancelled")
            }
            let result = await session.result()
            if ended { return }
            ended = true
            self.cancelRecognition = nil
            session.cancel()
            switch result {
            case .match(let match):
                guard let item = match.mediaItems.first, let title = item.title else {
                    call.reject("noMatch"); return
                }
                call.resolve(["title": title, "artist": item.artist ?? ""])
            case .noMatch: call.reject("noMatch")
            case .error: call.reject("unavailable")
            @unknown default: call.reject("unavailable")
            }
        }
    }

    static let wanted = ["en-US", "es-ES", "fr-FR", "de-DE", "it-IT", "pt-BR"]
    private var live: UIViewController?
    private var printer: StickerPrinter?

    @objc func available(_ call: CAPPluginCall) {
        Task { @MainActor in
            call.resolve(["text": true, "codes": true, "engine": "apple-vision", "live": Self.liveOk, "print": true])
        }
    }

    @MainActor static var liveOk: Bool {
        if #available(iOS 16.0, *) { return DataScannerViewController.isSupported && DataScannerViewController.isAvailable }
        return false
    }

    // MARK: one picture

    @objc func analyze(_ call: CAPPluginCall) {
        guard var b64 = call.getString("image"), !b64.isEmpty else { call.reject("no image"); return }
        if b64.hasPrefix("data:"), let comma = b64.firstIndex(of: ",") { b64 = String(b64[b64.index(after: comma)...]) }
        let wantText = call.getBool("text") ?? true
        let wantCodes = call.getBool("codes") ?? true
        let fast = call.getBool("fast") ?? false
        queue.async {
            guard let data = Data(base64Encoded: b64, options: .ignoreUnknownCharacters),
                  let image = UIImage(data: data), let cg = image.cgImage else { call.reject("bad image"); return }
            do {
                let r = try Self.read(cg, text: wantText, codes: wantCodes, fast: fast, byWidth: false)
                call.resolve(r)
            } catch { call.reject("vision failed: \(error.localizedDescription)") }
        }
    }

    /// Vision on one image. Several passes on the same picture: the accurate reader with and without language
    /// correction (catalogue numbers hate correction, titles like it), merged; then the barcodes.
    /// byWidth: sizes measured against the picture's width (what the live camera does), so big print means the same everywhere.
    static func read(_ cg: CGImage, text: Bool, codes wantCodes: Bool, fast: Bool, byWidth: Bool) throws -> [String: Any] {
        var lines: [[String: Any]] = []
        var codes: [[String: Any]] = []
        let W = CGFloat(cg.width), H = CGFloat(cg.height), sy = byWidth ? H / W : 1
        var seen = Set<String>()
        func textRequest(correct: Bool) -> VNRecognizeTextRequest {
            let r = VNRecognizeTextRequest { req, _ in
                for o in (req.results as? [VNRecognizedTextObservation]) ?? [] {
                    guard let top = o.topCandidates(1).first else { continue }
                    let b = o.boundingBox
                    let key = top.string.lowercased().filter { $0.isLetter || $0.isNumber } + "@\(Int(b.midX * 20)),\(Int(b.midY * 20))"
                    if seen.contains(key) { continue }
                    seen.insert(key)
                    lines.append([
                        "text": top.string,
                        "conf": Double(top.confidence),
                        "x": Double(b.minX), "y": Double((1 - b.maxY) * sy),
                        "w": Double(b.width), "h": Double(b.height * sy)
                    ])
                }
            }
            r.recognitionLevel = fast ? .fast : .accurate
            r.usesLanguageCorrection = correct
            r.minimumTextHeight = 0.01
            if #available(iOS 16.0, *) { r.revision = VNRecognizeTextRequestRevision3; r.automaticallyDetectsLanguage = true }
            if let supported = try? r.supportedRecognitionLanguages() {
                let langs = wanted.filter { supported.contains($0) }
                if !langs.isEmpty { r.recognitionLanguages = langs }
            }
            return r
        }
        var requests: [VNRequest] = []
        if text {
            requests.append(textRequest(correct: false))
            if !fast { requests.append(textRequest(correct: true)) }
        }
        if wantCodes {
            let r = VNDetectBarcodesRequest { req, _ in
                for o in (req.results as? [VNBarcodeObservation]) ?? [] {
                    guard let v = o.payloadStringValue else { continue }
                    codes.append(["value": v, "format": fmt(o.symbology)])
                }
            }
            r.symbologies = [.ean13, .ean8, .upce]
            requests.append(r)
        }
        try VNImageRequestHandler(cgImage: cg, orientation: .up, options: [:]).perform(requests)
        return ["lines": lines, "codes": codes, "width": cg.width, "height": cg.height]
    }

    static func fmt(_ s: VNBarcodeSymbology) -> String {
        switch s {
        case .ean13: return "ean_13"
        case .ean8: return "ean_8"
        case .upce: return "upc_e"
        default: return "other"
        }
    }

    // MARK: live camera

    @objc func liveAvailable(_ call: CAPPluginCall) { Task { @MainActor in call.resolve(["live": Self.liveOk]) } }

    @objc func liveStart(_ call: CAPPluginCall) {
        let opts = LiveOptions(call)
        Task { @MainActor in
            guard Self.liveOk else { call.reject("unavailable"); return }
            if let open = self.live as? LiveScanController {
                open.restart(opts); call.resolve(["live": true]); return
            }
            AVCaptureDevice.requestAccess(for: .video) { granted in
                Task { @MainActor in
                    guard granted else { call.reject("denied"); return }
                    let vc = LiveScanController(opts: opts)
                    vc.onRead = { [weak self] r in self?.notifyListeners("liveRead", data: r) }
                    vc.onAction = { [weak self] a in self?.notifyListeners("liveAction", data: a) }
                    vc.modalPresentationStyle = .fullScreen
                    self.live = vc
                    guard let host = self.bridge?.viewController else { call.reject("no window"); return }
                    host.present(vc, animated: true) {
                        if vc.begin() { call.resolve(["live": true]) } else { self.live = nil; vc.dismiss(animated: false); call.reject("unavailable") }
                    }
                }
            }
        }
    }

    @objc func liveUpdate(_ call: CAPPluginCall) {
        let d = call.options as? [String: Any] ?? [:]
        DispatchQueue.main.async {
            if #available(iOS 16.0, *), let vc = self.live as? LiveScanController { vc.update(d) }
            call.resolve()
        }
    }

    /// the shutter: a real photo, read as carefully as the phone can, returned with the picture
    @objc func liveShoot(_ call: CAPPluginCall) {
        let keep = call.getBool("keep") ?? false
        DispatchQueue.main.async {
            guard #available(iOS 16.0, *), let vc = self.live as? LiveScanController else { call.reject("not live"); return }
            vc.shoot(keep: keep) { img in
                guard let img = img, let cg = Self.upright(img, max: 1600) else { call.reject("no photo"); return }
                self.queue.async {
                    var r = (try? Self.read(cg, text: true, codes: true, fast: false, byWidth: true)) ?? ["lines": [], "codes": []]
                    let ui = UIImage(cgImage: cg)
                    if let j = ui.jpegData(compressionQuality: 0.85) { r["image"] = j.base64EncodedString() }
                    call.resolve(r)
                }
            }
        }
    }

    @objc func liveStop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let vc = self.live else { call.resolve(); return }
            self.live = nil
            if #available(iOS 16.0, *), let l = vc as? LiveScanController { l.end() }
            vc.dismiss(animated: call.getBool("animated") ?? true) { call.resolve() }
        }
    }

    /// a photo, upright and at most `max` px on its long side
    static func upright(_ img: UIImage, max: CGFloat) -> CGImage? {
        let s = img.size, k = min(1, max / Swift.max(s.width, s.height))
        let size = CGSize(width: (s.width * k).rounded(), height: (s.height * k).rounded())
        let f = UIGraphicsImageRendererFormat(); f.scale = 1
        return UIGraphicsImageRenderer(size: size, format: f).image { _ in img.draw(in: CGRect(origin: .zero, size: size)) }.cgImage
    }

    // MARK: printing

    /// html: a complete page (the app's fonts resolve against the app's own files); size: "a4" | "letter" | "w,h" in mm for label rolls
    @objc func printPage(_ call: CAPPluginCall) {
        guard let html = call.getString("html") else { call.reject("no html"); return }
        let name = call.getString("name") ?? "Polaris Selector"
        let size = call.getString("size") ?? "letter"
        DispatchQueue.main.async {
            let p = StickerPrinter(html: html, name: name, size: size)
            self.printer = p
            p.run(from: self.bridge?.viewController) { done, err in
                self.printer = nil
                if let err = err { call.reject(err) } else { call.resolve(["printed": done]) }
            }
        }
    }
}

// MARK: - Live options

struct LiveOptions {
    var lang = "en"
    var hint = ""
    var known = 0
    init(_ call: CAPPluginCall) {
        lang = call.getString("lang") ?? "en"
        hint = call.getString("hint") ?? ""
        known = call.getInt("known") ?? 0
    }
    var es: Bool { lang == "es" }
    func t(_ en: String, _ es: String) -> String { self.es ? es : en }
}

// MARK: - Live scanner (Apple's Live Text camera, VisionKit)

@available(iOS 16.0, *)
final class LiveScanController: UIViewController, DataScannerViewControllerDelegate {
    var onRead: (([String: Any]) -> Void)?
    var onAction: (([String: Any]) -> Void)?
    private var opts: LiveOptions
    private let scanner: DataScannerViewController
    private var items: [RecognizedItem] = []
    private var pump: Timer?
    private var lastSig = ""
    private var lastSent = Date.distantPast
    private var paused = false
    private var torchOn = false

    // overlay
    private let top = UIView(), stripe = StripeView(), titleL = UILabel(), jp = UILabel(), closeB = UIButton(type: .system), torchB = UIButton(type: .system)
    private let frameV = BracketView(), liveL = UILabel(), statusL = UILabel()
    private let chips = UIStackView(), chipCode = Chip(), chipCat = Chip(), chipWords = Chip()
    private let card = UIControl(), cardImg = UIImageView(), cardTitle = UILabel(), cardSub = UILabel(), cardScore = UILabel()
    private let bottom = UIView(), shutter = ShutterButton(), typeB = UIButton(type: .system), handB = UIButton(type: .system), countL = UILabel()
    private var imgTask: URLSessionDataTask?

    init(opts: LiveOptions) {
        self.opts = opts
        var langs = PolarisVisionPlugin.wanted
        let supported = Set(DataScannerViewController.supportedTextRecognitionLanguages)
        langs = langs.filter { supported.contains($0) }
        scanner = DataScannerViewController(
            recognizedDataTypes: [.text(languages: langs), .barcode(symbologies: [.ean13, .ean8, .upce])],
            qualityLevel: .balanced,
            recognizesMultipleItems: true,
            isHighFrameRateTrackingEnabled: true,
            isPinchToZoomEnabled: true,
            isGuidanceEnabled: true,
            isHighlightingEnabled: true)
        super.init(nibName: nil, bundle: nil)
    }
    required init?(coder: NSCoder) { fatalError() }

    override var preferredStatusBarStyle: UIStatusBarStyle { .darkContent }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .portrait }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = PS.ink
        addChild(scanner)
        scanner.view.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(scanner.view)
        scanner.didMove(toParent: self)
        scanner.delegate = self
        buildOverlay()
        NSLayoutConstraint.activate([
            scanner.view.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            scanner.view.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            scanner.view.topAnchor.constraint(equalTo: top.bottomAnchor),
            scanner.view.bottomAnchor.constraint(equalTo: bottom.topAnchor)
        ])
    }

    func begin() -> Bool {
        do { try scanner.startScanning() } catch { return false }
        paused = false
        pump?.invalidate()
        pump = Timer.scheduledTimer(withTimeInterval: 0.3, repeats: true) { [weak self] _ in self?.emit() }
        return true
    }

    func restart(_ o: LiveOptions) {
        opts = o
        statusL.text = o.hint.isEmpty ? opts.t("Hold the record still…", "Deja el disco quieto…") : o.hint
        card.isHidden = true
        lastSig = ""
        if !scanner.isScanning { try? scanner.startScanning() }
        paused = false
    }

    func end() {
        pump?.invalidate(); pump = nil
        if scanner.isScanning { scanner.stopScanning() }
        setTorch(false)
    }

    // MARK: what the camera reads, a few times a second

    func dataScanner(_ dataScanner: DataScannerViewController, didAdd addedItems: [RecognizedItem], allItems: [RecognizedItem]) {
        items = allItems
        for item in addedItems {
            if case .barcode = item { emit(); break }
        }
    }
    func dataScanner(_ dataScanner: DataScannerViewController, didUpdate updatedItems: [RecognizedItem], allItems: [RecognizedItem]) { items = allItems }
    func dataScanner(_ dataScanner: DataScannerViewController, didRemove removedItems: [RecognizedItem], allItems: [RecognizedItem]) { items = allItems }
    func dataScanner(_ dataScanner: DataScannerViewController, becameUnavailableWithError error: DataScannerViewController.ScanningUnavailable) {
        onAction?(["a": "error"])
    }

    private func emit() {
        guard !paused else { return }
        let vb = scanner.view.bounds
        guard vb.width > 10 else { return }
        let W = vb.width
        var lines: [[String: Any]] = [], codes: [[String: Any]] = []
        for it in items {
            switch it {
            case .text(let t):
                let b = t.bounds
                let xs = [b.topLeft.x, b.topRight.x, b.bottomLeft.x, b.bottomRight.x], ys = [b.topLeft.y, b.topRight.y, b.bottomLeft.y, b.bottomRight.y]
                let minX = xs.min() ?? 0, maxX = xs.max() ?? 0, minY = ys.min() ?? 0
                // the height of the print, along the text (works when the record is tilted)
                let hL = hypot(b.bottomLeft.x - b.topLeft.x, b.bottomLeft.y - b.topLeft.y), hR = hypot(b.bottomRight.x - b.topRight.x, b.bottomRight.y - b.topRight.y)
                let rows = t.transcript.split(whereSeparator: \.isNewline).map { String($0).trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
                guard !rows.isEmpty else { continue }
                let rowH = ((hL + hR) / 2) / CGFloat(rows.count)
                for (i, row) in rows.enumerated() {
                    lines.append(["text": row, "conf": 0.9,
                                  "x": Double(minX / W), "y": Double((minY + rowH * CGFloat(i)) / W),
                                  "w": Double((maxX - minX) / W), "h": Double(rowH / W)])
                }
            case .barcode(let c):
                guard let v = c.payloadStringValue else { continue }
                codes.append(["value": v, "format": PolarisVisionPlugin.fmt(c.observation.symbology)])
            @unknown default: break
            }
        }
        let sig = (lines.compactMap { $0["text"] as? String } + codes.compactMap { $0["value"] as? String }).joined(separator: "|")
        // only what changed, plus a heartbeat so the app can count how long a reading has held
        if sig == lastSig && Date().timeIntervalSince(lastSent) < 0.45 { return }
        lastSig = sig; lastSent = Date()
        onRead?(["lines": lines, "codes": codes, "zoom": 1])
    }

    // MARK: the app talks back: chips, status, the record it thinks it is

    func update(_ d: [String: Any]) {
        if let s = d["status"] as? String { statusL.text = s; statusL.textColor = (d["good"] as? Bool ?? false) ? PS.ok : PS.ink }
        if let c = d["code"] as? String { chipCode.set(opts.t("BARCODE", "CÓDIGO"), c) }
        if let c = d["cat"] as? String { chipCat.set(opts.t("CAT. NO.", "CATÁLOGO"), c) }
        if let c = d["words"] as? String { chipWords.set(opts.t("WORDS", "PALABRAS"), c) }
        if let n = d["count"] as? Int { countL.text = n > 0 ? opts.t("+\(n) this session", "+\(n) en esta sesión") : "" }
        if let busy = d["busy"] as? Bool { frameV.busy = busy }
        if let p = d["pause"] as? Bool { paused = p; if p { scanner.stopScanning() } else if !scanner.isScanning { try? scanner.startScanning() } }
        if let g = d["guess"] as? [String: Any] {
            card.isHidden = false
            cardTitle.text = g["title"] as? String ?? ""
            cardSub.text = g["sub"] as? String ?? ""
            cardScore.text = g["score"] as? String ?? ""
            cardImg.image = nil
            imgTask?.cancel()
            if let u = g["thumb"] as? String, let url = URL(string: u) {
                imgTask = URLSession.shared.dataTask(with: url) { [weak self] data, _, _ in
                    guard let data = data, let im = UIImage(data: data) else { return }
                    DispatchQueue.main.async { self?.cardImg.image = im }
                }
                imgTask?.resume()
            }
            UIView.animate(withDuration: 0.18) { self.card.alpha = 1 }
        } else if d["guess"] is NSNull {
            card.isHidden = true
        }
        if d["hit"] as? Bool == true { frameV.flash() }
    }

    func shoot(keep: Bool, done: @escaping (UIImage?) -> Void) {
        frameV.flash()
        Task { @MainActor in
            let img = try? await scanner.capturePhoto()
            if !keep && img != nil { paused = true }
            done(img)
        }
    }

    // MARK: overlay

    private func buildOverlay() {
        let es = opts.es
        // top: paper strip, the colour bar, title, katakana, close and light
        top.backgroundColor = PS.paper
        [top, bottom].forEach { $0.translatesAutoresizingMaskIntoConstraints = false; view.addSubview($0) }
        stripe.translatesAutoresizingMaskIntoConstraints = false; top.addSubview(stripe)
        titleL.text = es ? "ESCANEAR" : "SCAN"; titleL.font = PS.head(30); titleL.textColor = PS.ink
        jp.text = "スキャン · 視覚"; jp.font = PS.mono(10, true); jp.textColor = PS.ink
        let tl = UIStackView(arrangedSubviews: [titleL, jp]); tl.axis = .vertical; tl.spacing = -2; tl.alignment = .leading
        closeB.setImage(UIImage(systemName: "xmark", withConfiguration: UIImage.SymbolConfiguration(pointSize: 17, weight: .bold)), for: .normal)
        torchB.setImage(UIImage(systemName: "flashlight.off.fill", withConfiguration: UIImage.SymbolConfiguration(pointSize: 17, weight: .bold)), for: .normal)
        for b in [closeB, torchB] {
            b.tintColor = PS.paper; b.backgroundColor = PS.ink
            b.translatesAutoresizingMaskIntoConstraints = false
            b.widthAnchor.constraint(equalToConstant: 46).isActive = true; b.heightAnchor.constraint(equalToConstant: 46).isActive = true
        }
        closeB.accessibilityLabel = es ? "Cerrar" : "Close"; torchB.accessibilityLabel = es ? "Luz" : "Light"
        closeB.addAction(UIAction { [weak self] _ in self?.onAction?(["a": "close"]) }, for: .touchUpInside)
        torchB.addAction(UIAction { [weak self] _ in guard let s = self else { return }; s.setTorch(!s.torchOn) }, for: .touchUpInside)
        torchB.isHidden = !(AVCaptureDevice.default(for: .video)?.hasTorch ?? false)
        let row = UIStackView(arrangedSubviews: [closeB, tl, UIView(), torchB]); row.spacing = 14; row.alignment = .center
        row.translatesAutoresizingMaskIntoConstraints = false; top.addSubview(row)
        let rule = UIView(); rule.backgroundColor = PS.ink; rule.translatesAutoresizingMaskIntoConstraints = false; top.addSubview(rule)

        // the guide: hot brackets, LIVE, and the chips that light up with what was read
        [frameV, liveL, chips, card].forEach { $0.translatesAutoresizingMaskIntoConstraints = false; view.addSubview($0) }
        frameV.isUserInteractionEnabled = false
        liveL.text = es ? " ● EN VIVO · APPLE VISION " : " ● LIVE · APPLE VISION "; liveL.font = PS.mono(10, true); liveL.textColor = PS.paper; liveL.backgroundColor = PS.hot
        UIView.animate(withDuration: 0.9, delay: 0, options: [.autoreverse, .repeat, .allowUserInteraction]) { self.liveL.alpha = 0.55 }
        chips.axis = .vertical; chips.spacing = 4; chips.alignment = .leading
        chipCode.set(es ? "CÓDIGO" : "BARCODE", ""); chipCat.set(es ? "CATÁLOGO" : "CAT. NO.", ""); chipWords.set(es ? "PALABRAS" : "WORDS", "")
        [chipCode, chipCat, chipWords].forEach { chips.addArrangedSubview($0) }
        chips.isUserInteractionEnabled = false

        // the record it thinks it is: tap to see it
        card.backgroundColor = PS.paper; card.layer.borderColor = PS.ink.cgColor; card.layer.borderWidth = 2.5
        card.layer.shadowColor = PS.hot.cgColor; card.layer.shadowOpacity = 1; card.layer.shadowOffset = CGSize(width: 5, height: 5); card.layer.shadowRadius = 0
        card.isHidden = true
        cardImg.contentMode = .scaleAspectFill; cardImg.clipsToBounds = true; cardImg.backgroundColor = PS.ink
        cardTitle.font = PS.head(19); cardTitle.textColor = PS.ink
        cardSub.font = PS.mono(11); cardSub.textColor = PS.ink
        cardScore.font = PS.mono(12, true); cardScore.textColor = PS.paper; cardScore.backgroundColor = PS.ink; cardScore.textAlignment = .center
        let ct = UIStackView(arrangedSubviews: [cardTitle, cardSub]); ct.axis = .vertical; ct.spacing = 1
        let cr = UIStackView(arrangedSubviews: [cardImg, ct, cardScore]); cr.spacing = 12; cr.alignment = .center; cr.isUserInteractionEnabled = false
        cr.translatesAutoresizingMaskIntoConstraints = false; card.addSubview(cr)
        card.addAction(UIAction { [weak self] _ in self?.onAction?(["a": "guess"]) }, for: .touchUpInside)

        // bottom: status, the shutter, type it / by hand
        bottom.backgroundColor = PS.paper
        let brule = UIView(); brule.backgroundColor = PS.ink; brule.translatesAutoresizingMaskIntoConstraints = false; bottom.addSubview(brule)
        statusL.text = opts.hint.isEmpty ? opts.t("Point at the barcode, the sleeve or the centre label. Hold still.", "Apunta al código, la portada o la galleta. Quieto un segundo.") : opts.hint
        statusL.font = PS.mono(12, true); statusL.textColor = PS.ink; statusL.numberOfLines = 2; statusL.textAlignment = .center
        countL.font = PS.mono(10, true); countL.textColor = PS.hot; countL.textAlignment = .center
        shutter.addAction(UIAction { [weak self] _ in
            UIImpactFeedbackGenerator(style: .medium).impactOccurred()
            self?.onAction?(["a": "shoot"])
        }, for: .touchUpInside)
        shutter.accessibilityLabel = es ? "Leerlo ahora" : "Read it now"
        for (b, title, a) in [(typeB, es ? "ESCRIBIR" : "TYPE IT", "type"), (handB, es ? "A MANO" : "BY HAND", "hand")] {
            b.setTitle(title, for: .normal); b.titleLabel?.font = PS.mono(11, true); b.tintColor = PS.ink
            b.layer.borderColor = PS.ink.cgColor; b.layer.borderWidth = 2
            b.contentEdgeInsets = UIEdgeInsets(top: 9, left: 12, bottom: 9, right: 12)
            b.addAction(UIAction { [weak self] _ in self?.onAction?(["a": a]) }, for: .touchUpInside)
        }
        let brow = UIStackView(arrangedSubviews: [typeB, shutter, handB]); brow.alignment = .center; brow.distribution = .equalCentering
        let bcol = UIStackView(arrangedSubviews: [statusL, countL, brow]); bcol.axis = .vertical; bcol.spacing = 8
        bcol.translatesAutoresizingMaskIntoConstraints = false; bottom.addSubview(bcol)

        let g = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            top.leadingAnchor.constraint(equalTo: view.leadingAnchor), top.trailingAnchor.constraint(equalTo: view.trailingAnchor), top.topAnchor.constraint(equalTo: view.topAnchor),
            stripe.leadingAnchor.constraint(equalTo: top.leadingAnchor), stripe.trailingAnchor.constraint(equalTo: top.trailingAnchor), stripe.topAnchor.constraint(equalTo: g.topAnchor), stripe.heightAnchor.constraint(equalToConstant: 6),
            row.leadingAnchor.constraint(equalTo: top.leadingAnchor, constant: 16), row.trailingAnchor.constraint(equalTo: top.trailingAnchor, constant: -16),
            row.topAnchor.constraint(equalTo: stripe.bottomAnchor, constant: 10), row.bottomAnchor.constraint(equalTo: rule.topAnchor, constant: -10),
            rule.leadingAnchor.constraint(equalTo: top.leadingAnchor), rule.trailingAnchor.constraint(equalTo: top.trailingAnchor), rule.heightAnchor.constraint(equalToConstant: 3), rule.bottomAnchor.constraint(equalTo: top.bottomAnchor),

            frameV.centerXAnchor.constraint(equalTo: scanner.view.centerXAnchor), frameV.centerYAnchor.constraint(equalTo: scanner.view.centerYAnchor, constant: -10),
            frameV.widthAnchor.constraint(equalTo: view.widthAnchor, multiplier: 0.84), frameV.heightAnchor.constraint(equalTo: frameV.widthAnchor),
            liveL.leadingAnchor.constraint(equalTo: frameV.leadingAnchor), liveL.bottomAnchor.constraint(equalTo: frameV.topAnchor, constant: -8),
            chips.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 12), chips.topAnchor.constraint(equalTo: top.bottomAnchor, constant: 10),
            chips.trailingAnchor.constraint(lessThanOrEqualTo: view.trailingAnchor, constant: -12),

            card.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 14), card.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -19),
            card.bottomAnchor.constraint(equalTo: bottom.topAnchor, constant: -16), card.heightAnchor.constraint(equalToConstant: 76),
            cr.leadingAnchor.constraint(equalTo: card.leadingAnchor, constant: 8), cr.trailingAnchor.constraint(equalTo: card.trailingAnchor, constant: -10),
            cr.topAnchor.constraint(equalTo: card.topAnchor, constant: 8), cr.bottomAnchor.constraint(equalTo: card.bottomAnchor, constant: -8),
            cardImg.widthAnchor.constraint(equalToConstant: 58), cardImg.heightAnchor.constraint(equalToConstant: 58),
            cardScore.widthAnchor.constraint(equalToConstant: 48), cardScore.heightAnchor.constraint(equalToConstant: 26),

            bottom.leadingAnchor.constraint(equalTo: view.leadingAnchor), bottom.trailingAnchor.constraint(equalTo: view.trailingAnchor), bottom.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            brule.leadingAnchor.constraint(equalTo: bottom.leadingAnchor), brule.trailingAnchor.constraint(equalTo: bottom.trailingAnchor), brule.topAnchor.constraint(equalTo: bottom.topAnchor), brule.heightAnchor.constraint(equalToConstant: 3),
            bcol.leadingAnchor.constraint(equalTo: bottom.leadingAnchor, constant: 18), bcol.trailingAnchor.constraint(equalTo: bottom.trailingAnchor, constant: -18),
            bcol.topAnchor.constraint(equalTo: brule.bottomAnchor, constant: 12), bcol.bottomAnchor.constraint(equalTo: g.bottomAnchor, constant: -10),
            shutter.widthAnchor.constraint(equalToConstant: 78), shutter.heightAnchor.constraint(equalToConstant: 78)
        ])
    }

    private func setTorch(_ on: Bool) {
        torchOn = on
        torchB.setImage(UIImage(systemName: on ? "flashlight.on.fill" : "flashlight.off.fill", withConfiguration: UIImage.SymbolConfiguration(pointSize: 17, weight: .bold)), for: .normal)
        torchB.backgroundColor = on ? PS.hot : PS.ink
        guard let d = AVCaptureDevice.default(for: .video), d.hasTorch else { return }
        do { try d.lockForConfiguration(); d.torchMode = on ? .on : .off; d.unlockForConfiguration() } catch {}
    }
}

// MARK: - Overlay pieces

/// the colour bar of the app's header: hot, ink, cyan, ink…
final class StripeView: UIView {
    override init(frame: CGRect) { super.init(frame: frame); backgroundColor = PS.ink; contentMode = .redraw }
    required init?(coder: NSCoder) { fatalError() }
    override func draw(_ rect: CGRect) {
        var x: CGFloat = 0
        while x < bounds.width {
            PS.hot.setFill(); UIRectFill(CGRect(x: x, y: 0, width: 60, height: bounds.height))
            PS.cyan.setFill(); UIRectFill(CGRect(x: x + 64, y: 0, width: 26, height: bounds.height))
            x += 94
        }
    }
}

/// four corner brackets and a scan line; flashes cyan when the record is found
final class BracketView: UIView {
    private let shape = CAShapeLayer(), laser = CALayer()
    var busy = false { didSet { laser.backgroundColor = (busy ? PS.cyan : PS.hot).cgColor } }
    override init(frame: CGRect) {
        super.init(frame: frame)
        shape.strokeColor = PS.hot.cgColor; shape.fillColor = UIColor.clear.cgColor; shape.lineWidth = 5; shape.lineCap = .square
        layer.addSublayer(shape)
        laser.backgroundColor = PS.hot.cgColor; laser.opacity = 0.85
        layer.addSublayer(laser)
    }
    required init?(coder: NSCoder) { fatalError() }
    override func layoutSubviews() {
        super.layoutSubviews()
        let w = bounds.width, h = bounds.height, l: CGFloat = min(w, h) * 0.14, p = UIBezierPath()
        p.move(to: CGPoint(x: 0, y: l)); p.addLine(to: .zero); p.addLine(to: CGPoint(x: l, y: 0))
        p.move(to: CGPoint(x: w - l, y: 0)); p.addLine(to: CGPoint(x: w, y: 0)); p.addLine(to: CGPoint(x: w, y: l))
        p.move(to: CGPoint(x: w, y: h - l)); p.addLine(to: CGPoint(x: w, y: h)); p.addLine(to: CGPoint(x: w - l, y: h))
        p.move(to: CGPoint(x: l, y: h)); p.addLine(to: CGPoint(x: 0, y: h)); p.addLine(to: CGPoint(x: 0, y: h - l))
        shape.path = p.cgPath; shape.frame = bounds
        laser.frame = CGRect(x: 10, y: 0, width: w - 20, height: 2)
        if laser.animation(forKey: "y") == nil {
            let a = CABasicAnimation(keyPath: "position.y"); a.fromValue = 6; a.toValue = h - 6; a.duration = 1.8
            a.autoreverses = true; a.repeatCount = .infinity; a.timingFunction = CAMediaTimingFunction(name: .easeInEaseOut)
            laser.add(a, forKey: "y")
        }
    }
    func flash() {
        let a = CABasicAnimation(keyPath: "strokeColor"); a.fromValue = PS.cyan.cgColor; a.toValue = PS.hot.cgColor; a.duration = 0.6
        shape.add(a, forKey: "flash")
        let b = CABasicAnimation(keyPath: "lineWidth"); b.fromValue = 10; b.toValue = 5; b.duration = 0.4
        shape.add(b, forKey: "pop")
    }
}

/// one line of what was read: dark until it has a value, then hot
final class Chip: UIView {
    private let k = UILabel(), v = UILabel()
    override init(frame: CGRect) {
        super.init(frame: frame)
        k.font = PS.mono(9, true); v.font = PS.mono(11, true)
        let s = UIStackView(arrangedSubviews: [k, v]); s.spacing = 6; s.translatesAutoresizingMaskIntoConstraints = false; addSubview(s)
        NSLayoutConstraint.activate([s.leadingAnchor.constraint(equalTo: leadingAnchor, constant: 7), s.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -7),
                                     s.topAnchor.constraint(equalTo: topAnchor, constant: 4), s.bottomAnchor.constraint(equalTo: bottomAnchor, constant: -4)])
        v.lineBreakMode = .byTruncatingTail
        set("", "")
    }
    required init?(coder: NSCoder) { fatalError() }
    func set(_ key: String, _ val: String) {
        k.text = key; v.text = val.isEmpty ? "—" : val
        let on = !val.isEmpty
        backgroundColor = on ? PS.hot : PS.ink.withAlphaComponent(0.72)
        k.textColor = on ? PS.ink : PS.paper.withAlphaComponent(0.7); v.textColor = PS.paper
    }
}

/// the big hot shutter, a vinyl in the middle
final class ShutterButton: UIControl {
    override init(frame: CGRect) { super.init(frame: frame); backgroundColor = .clear; isOpaque = false; contentMode = .redraw }
    required init?(coder: NSCoder) { fatalError() }
    override var isHighlighted: Bool { didSet { transform = isHighlighted ? CGAffineTransform(scaleX: 0.93, y: 0.93) : .identity } }
    override func draw(_ rect: CGRect) {
        let r = bounds.insetBy(dx: 3, dy: 3)
        PS.ink.setStroke(); let o = UIBezierPath(ovalIn: r); o.lineWidth = 3; o.stroke()
        PS.hot.setFill(); UIBezierPath(ovalIn: r.insetBy(dx: 7, dy: 7)).fill()
        PS.ink.setStroke()
        for k: CGFloat in [0.36, 0.28] { let g = UIBezierPath(ovalIn: r.insetBy(dx: r.width * k, dy: r.height * k)); g.lineWidth = 1.2; g.stroke() }
        PS.paper.setFill(); UIBezierPath(ovalIn: CGRect(x: r.midX - 4, y: r.midY - 4, width: 8, height: 8)).fill()
    }
}

// MARK: - Printing (AirPrint, or Save as PDF / Share from the same sheet)

final class StickerPrinter: NSObject, WKNavigationDelegate {
    private let html: String, name: String, size: String
    private var web: WKWebView?
    private var done: ((Bool, String?) -> Void)?
    private weak var host: UIViewController?

    init(html: String, name: String, size: String) { self.html = html; self.name = name; self.size = size }

    func run(from host: UIViewController?, done: @escaping (Bool, String?) -> Void) {
        self.done = done; self.host = host
        let w = WKWebView(frame: CGRect(x: -4000, y: 0, width: 800, height: 1000))
        w.navigationDelegate = self
        w.alpha = 0.01
        host?.view.addSubview(w)   // some iOS versions only lay out a page that is in a window
        web = w
        // the app's own files, so the page can use the app's fonts
        let base = Bundle.main.url(forResource: "public", withExtension: nil)
        w.loadHTMLString(html, baseURL: base)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        // give the fonts and pictures a moment
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { self.present(webView) }
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { finish(false, error.localizedDescription) }

    private func present(_ webView: WKWebView) {
        let pc = UIPrintInteractionController.shared
        let info = UIPrintInfo(dictionary: nil)
        info.outputType = .general; info.jobName = name
        pc.printInfo = info
        pc.printFormatter = webView.viewPrintFormatter()
        pc.delegate = self
        let after: UIPrintInteractionController.CompletionHandler = { _, completed, err in self.finish(completed, err?.localizedDescription) }
        if UIDevice.current.userInterfaceIdiom == .pad, let v = host?.view {
            pc.present(from: CGRect(x: v.bounds.midX, y: v.bounds.midY, width: 1, height: 1), in: v, animated: true, completionHandler: after)
        } else {
            pc.present(animated: true, completionHandler: after)
        }
    }

    private func finish(_ ok: Bool, _ err: String?) {
        let d = done; done = nil; web?.removeFromSuperview(); web = nil
        d?(ok, err)
    }
}

extension StickerPrinter: UIPrintInteractionControllerDelegate {
    /// label rolls: the paper the app asked for, when the printer has it
    func printInteractionController(_ pc: UIPrintInteractionController, choosePaper paperList: [UIPrintPaper]) -> UIPrintPaper {
        let pt: CGFloat = 72 / 25.4
        var want: CGSize
        switch size {
        case "a4": want = CGSize(width: 210 * pt, height: 297 * pt)
        case "letter": want = CGSize(width: 8.5 * 72, height: 11 * 72)
        default:
            let p = size.split(separator: ",").compactMap { Double($0) }
            want = p.count == 2 ? CGSize(width: CGFloat(p[0]) * pt, height: CGFloat(p[1]) * pt) : CGSize(width: 8.5 * 72, height: 11 * 72)
        }
        return UIPrintPaper.bestPaper(forPageSize: want, withPapersFrom: paperList)
    }
    func printInteractionControllerParentViewController(_ pc: UIPrintInteractionController) -> UIViewController? { host }
}
