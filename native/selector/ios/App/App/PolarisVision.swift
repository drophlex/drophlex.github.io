import Foundation
import UIKit
import Vision
import CoreImage
@preconcurrency import AVFoundation
import WebKit
import Capacitor

/// The app's own window: same as Capacitor's, plus Polaris' native reader.
class SelectorViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(PolarisVisionPlugin())
        #if targetEnvironment(simulator)
        if let w = bridge?.webView { SimCamera.script(w) }
        #endif
    }
}

// MARK: - The plugin

/// Reads records with Apple's own eyes, all on the phone:
///  · analyze: one picture (words + retail barcodes), coordinates 0…1, top-left origin
///  · cam*: the phone's own camera behind the page (macro lens, full-size photos, tap to focus)
///  · print: stickers and sheets through AirPrint (or Save to Files / Share from the same sheet)
@objc(PolarisVisionPlugin)
public class PolarisVisionPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PolarisVisionPlugin"
    public let jsName = "PolarisVision"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "analyze", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "camStart", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "camAim", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "camTorch", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "camZoom", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "camFocus", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "camShoot", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "camStop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "printPage", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clipRead", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clipLink", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "discogs", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "crateSave", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "crateLoad", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "picSave", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "picLoad", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "picList", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "picDrop", returnType: CAPPluginReturnPromise)
    ]
    private let queue = DispatchQueue(label: "mx.polarissoundlab.selector.vision", qos: .userInitiated)
    static let wanted = ["en-US", "es-ES", "fr-FR", "de-DE", "it-IT", "pt-BR"]
    private var cam: PolarisCamera?
    #if targetEnvironment(simulator)
    private var sim: SimCamera?
    #endif
    private var printer: StickerPrinter?

    @objc func available(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            var cam = PolarisCamera.lens() != nil
            #if targetEnvironment(simulator)
            cam = SimCamera.picture != nil
            #endif
            call.resolve(["text": true, "codes": true, "engine": "apple-vision", "cam": cam, "print": true, "web": true, "lens": true,
                          "build": Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? ""])
        }
    }

    // MARK: Discogs, inside the app

    /** opens Discogs over the app. Resolves with the address of the record when the person touches the button, or with nothing if they close it */
    @objc func discogs(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let host = self.bridge?.viewController, host.presentedViewController == nil else { call.reject("busy"); return }
            var c = URLComponents(string: "https://www.discogs.com/search/")!
            c.queryItems = [URLQueryItem(name: "q", value: call.getString("q") ?? ""), URLQueryItem(name: "type", value: "release"), URLQueryItem(name: "format_exact", value: "Vinyl")]
            let page = PolarisWeb(c.url!, image: call.getString("image"), words: call.getObject("words") as? [String: String] ?? [:]) { link in call.resolve(["link": link ?? ""]) }
            page.modalPresentationStyle = .fullScreen; host.present(page, animated: true)
        }
    }

    // MARK: what was copied (a record's link)

    /** the copied text. iPhone asks the person before handing it over */
    @objc func clipRead(_ call: CAPPluginCall) {
        DispatchQueue.main.async { let p = UIPasteboard.general; call.resolve(["text": p.string ?? p.url?.absoluteString ?? ""]) }
    }
    /** is there a web link in there? Answers without reading it, so nobody is asked anything */
    @objc func clipLink(_ call: CAPPluginCall) {
        let want: Set<UIPasteboard.DetectionPattern> = [.probableWebURL]
        UIPasteboard.general.detectPatterns(for: want) { (r: Result<Set<UIPasteboard.DetectionPattern>, Error>) in
            if case .success(let f) = r { call.resolve(["link": f.contains(.probableWebURL)]) } else { call.resolve(["link": false]) }
        }
    }

    // MARK: the collection, in a file of its own

    /** iOS may empty the web view's storage when the phone runs out of room. This file it doesn't touch, and it travels in the phone's own backup */
    private static let crateLine = DispatchQueue(label: "mx.polarissoundlab.selector.crate")
    private static func crateURL(_ name: String) throws -> URL {
        let d = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
        return d.appendingPathComponent(name)
    }
    @objc func crateSave(_ call: CAPPluginCall) {
        guard let text = call.getString("text"), let data = text.data(using: .utf8), !data.isEmpty else { call.reject("empty"); return }
        let first = call.getBool("first") ?? false
        Self.crateLine.async {
            do {
                if first { // what was there before this session, whole or damaged, stays in a file aside
                    let f = try Self.crateURL("crate.json")
                    if FileManager.default.fileExists(atPath: f.path) { let was = try Data(contentsOf: f); if was != data { try was.write(to: Self.crateURL("crate-session.json"), options: .atomic) } }
                }
                let f = try Self.crateURL("crate.json"), old = try Self.crateURL("crate-before.json"), m = FileManager.default
                if m.fileExists(atPath: f.path) { // one copy from another day stays, in case today's is the one with the mistake
                    let made = (try? m.attributesOfItem(atPath: old.path))?[.modificationDate] as? Date
                    if made == nil || Date().timeIntervalSince(made!) > 72000, let was = try? Data(contentsOf: f), (try? JSONSerialization.jsonObject(with: was)) != nil { try was.write(to: old, options: .atomic) }
                }
                try data.write(to: f, options: .atomic)
                call.resolve(["ok": true])
            } catch { call.reject("write") }
        }
    }
    @objc func crateLoad(_ call: CAPPluginCall) {
        Self.crateLine.async {
            // a file that isn't there is an empty answer; one that is there and can't be read is an error, never "empty"
            do {
                let read = { (n: String) throws -> String in
                    let f = try Self.crateURL(n); if !FileManager.default.fileExists(atPath: f.path) { return "" }
                    return String(decoding: try Data(contentsOf: f), as: UTF8.self)
                }
                call.resolve(["text": try read("crate.json"), "before": (try? read("crate-before.json")) ?? ""])
            } catch { call.reject("read") }
        }
    }

    // MARK: your photos, one small file each

    private static func picURL(_ id: String?) -> URL? {
        guard let id = id, id.range(of: "^[A-Za-z0-9_-]{1,64}$", options: .regularExpression) != nil, let d = try? crateURL("pics") else { return nil }
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d.appendingPathComponent(id + ".txt")
    }
    @objc func picSave(_ call: CAPPluginCall) {
        guard let f = Self.picURL(call.getString("id")), let data = call.getString("data"), data.hasPrefix("data:image/"), data.count < 2_000_000 else { call.reject("picture"); return }
        Self.crateLine.async { do { try Data(data.utf8).write(to: f, options: .atomic); call.resolve(["ok": true]) } catch { call.reject("write") } }
    }
    @objc func picLoad(_ call: CAPPluginCall) {
        guard let f = Self.picURL(call.getString("id")) else { call.reject("picture"); return }
        Self.crateLine.async { if let d = try? Data(contentsOf: f) { call.resolve(["data": String(decoding: d, as: UTF8.self)]) } else { call.reject("read") } }
    }
    @objc func picList(_ call: CAPPluginCall) {
        Self.crateLine.async {
            guard let d = try? Self.crateURL("pics") else { call.reject("read"); return }
            let l = (try? FileManager.default.contentsOfDirectory(atPath: d.path)) ?? []
            call.resolve(["ids": l.filter { $0.hasSuffix(".txt") }.map { String($0.dropLast(4)) }])
        }
    }
    @objc func picDrop(_ call: CAPPluginCall) {
        guard let f = Self.picURL(call.getString("id")) else { call.reject("picture"); return }
        Self.crateLine.async { try? FileManager.default.removeItem(at: f); call.resolve(["ok": true]) }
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
        var lines: [[String: Any]] = [], codes: [[String: Any]] = []
        let W = CGFloat(cg.width), H = CGFloat(cg.height), sy = byWidth ? H / W : 1
        var taken: [(CGRect, String)] = []
        /// `part`: which piece of the picture (0…1, top-left) the reader is looking at
        func textRequest(correct: Bool, part: CGRect) -> VNRecognizeTextRequest {
            let r = VNRecognizeTextRequest { req, _ in
                for o in (req.results as? [VNRecognizedTextObservation]) ?? [] {
                    guard let top = o.topCandidates(1).first else { continue }
                    let b = o.boundingBox, box = CGRect(x: part.minX + b.minX * part.width, y: part.minY + (1 - b.maxY) * part.height, width: b.width * part.width, height: b.height * part.height)
                    let key = top.string.lowercased().filter { $0.isLetter || $0.isNumber }
                    // the same words in the same place, or a piece of a line that was already read whole
                    if taken.contains(where: { $0.0.insetBy(dx: -0.01, dy: -0.008).contains(CGPoint(x: box.midX, y: box.midY)) && $0.1.contains(key) }) { continue }
                    taken.append((box, key))
                    lines.append(["text": top.string, "conf": Double(top.confidence), "x": Double(box.minX), "y": Double(box.minY * sy), "w": Double(box.width), "h": Double(box.height * sy)])
                }
            }
            r.recognitionLevel = fast ? .fast : .accurate
            r.usesLanguageCorrection = correct
            r.minimumTextHeight = fast ? 0.01 : 0   // 0: also the small print, where the catalogue number lives
            if #available(iOS 16.0, *) { r.revision = VNRecognizeTextRequestRevision3; r.automaticallyDetectsLanguage = correct }
            if let supported = try? r.supportedRecognitionLanguages() {
                let langs = wanted.filter { supported.contains($0) }
                if !langs.isEmpty { r.recognitionLanguages = correct ? langs : [langs[0]] }
            }
            return r
        }
        let whole = CGRect(x: 0, y: 0, width: 1, height: 1)
        var requests: [VNRequest] = []
        if text {
            requests.append(textRequest(correct: false, part: whole))
            if !fast { requests.append(textRequest(correct: true, part: whole)) }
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
        // a big photo without a barcode: four closer looks, for the small print
        if text, !fast, codes.isEmpty, min(W, H) >= 1500 {
            for (x, y) in [(0.45, 0.45), (0.45, 0.0), (0.0, 0.45), (0.0, 0.0)] {
                let part = CGRect(x: x, y: y, width: 0.55, height: 0.55)
                guard let c = cg.cropping(to: CGRect(x: part.minX * W, y: part.minY * H, width: part.width * W, height: part.height * H)) else { continue }
                try? VNImageRequestHandler(cgImage: c, orientation: .up, options: [:]).perform([textRequest(correct: false, part: part)])
            }
        }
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

    // MARK: the camera

    @objc func camStart(_ call: CAPPluginCall) {
        let aim = Self.rect(call), frames = call.getBool("frames") ?? false
        DispatchQueue.main.async {
            self.closeCam()
            guard let web = self.bridge?.webView, let host = web.superview else { call.reject("no window"); return }
            #if targetEnvironment(simulator)
            if let f = SimCamera.picture { self.sim = SimCamera(f, under: web, in: host, aim: aim); self.clear(web, true); call.resolve(["torch": false, "lens": "simulator", "zoom": 1]); return }
            #endif
            AVCaptureDevice.requestAccess(for: .video) { ok in DispatchQueue.main.async {
                guard ok else { call.reject("denied"); return }
                let c = PolarisCamera(); self.cam = c
                c.onEvent = { [weak self] n, d in self?.notifyListeners(n, data: d) }
                c.view.frame = host.bounds; c.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
                host.insertSubview(c.view, belowSubview: web)
                c.aim(aim, frames: frames)
                c.start { info in
                    guard self.cam === c else { call.reject("closed"); return }
                    guard let info = info else { self.closeCam(); call.reject("unavailable"); return }
                    self.clear(web, true); UIApplication.shared.isIdleTimerDisabled = true; call.resolve(info)
                }
            } }
        }
    }
    @objc func camAim(_ call: CAPPluginCall) { let r = Self.rect(call), f = call.getBool("frames") ?? false; DispatchQueue.main.async { self.cam?.aim(r, frames: f); call.resolve() } }
    @objc func camTorch(_ call: CAPPluginCall) { cam?.torch(call.getBool("on") ?? false); call.resolve() }
    @objc func camZoom(_ call: CAPPluginCall) { cam?.zoom(call.getDouble("k") ?? 1); call.resolve() }
    @objc func camFocus(_ call: CAPPluginCall) { let p = CGPoint(x: call.getDouble("x") ?? 0, y: call.getDouble("y") ?? 0); DispatchQueue.main.async { self.cam?.focus(p); call.resolve() } }
    @objc func camStop(_ call: CAPPluginCall) { DispatchQueue.main.async { self.closeCam(); call.resolve() } }

    /// the shutter: a real photo of what is in the guide, read at full size; the picture comes back smaller, for the screen
    @objc func camShoot(_ call: CAPPluginCall) {
        let finish: (CGImage?) -> Void = { cg in
            guard let cg = cg else { call.reject("no photo"); return }
            self.queue.async {
                var quick = false
                #if targetEnvironment(simulator)
                quick = true   // the accurate reader needs a real phone
                #endif
                var r = (try? Self.read(cg, text: true, codes: !quick, fast: quick, byWidth: true)) ?? ["lines": [], "codes": []]
                let small = Self.upright(UIImage(cgImage: cg), max: 1200) ?? cg
                r["image"] = UIImage(cgImage: small).jpegData(compressionQuality: 0.86)?.base64EncodedString() ?? ""
                r["sharp"] = Double(PolarisCamera.crisp(cg)); call.resolve(r)
            }
        }
        DispatchQueue.main.async {
            #if targetEnvironment(simulator)
            if let s = self.sim { finish(s.cut()); return }
            #endif
            guard let c = self.cam else { call.reject("not open"); return }
            c.shoot(done: finish)
        }
    }

    static func rect(_ c: CAPPluginCall) -> CGRect { CGRect(x: c.getDouble("x") ?? 0, y: c.getDouble("y") ?? 0, width: c.getDouble("w") ?? 0, height: c.getDouble("h") ?? 0) }
    /// while the camera is open the page has no background of its own
    @MainActor private func clear(_ web: UIView, _ on: Bool) {
        let paper = UIColor(red: 0xf2 / 255, green: 0xef / 255, blue: 0xe6 / 255, alpha: 1)
        web.isOpaque = !on; web.backgroundColor = on ? .clear : paper
        if let w = web as? WKWebView { w.scrollView.backgroundColor = on ? .clear : paper }
    }
    @MainActor private func closeCam() {
        #if targetEnvironment(simulator)
        sim?.view.removeFromSuperview(); sim = nil
        #endif
        cam?.stop(); cam?.view.removeFromSuperview(); cam = nil
        UIApplication.shared.isIdleTimerDisabled = false
        if let w = bridge?.webView { clear(w, false) }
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

// MARK: - The camera

/// The iPhone's own camera, drawn behind the web view (which turns transparent while it is open), so the app keeps its one screen.
///  · the multi-lens device: iOS moves to the macro lens by itself when a label is too close for the main one
///  · barcodes are read by the camera hardware; the shutter waits for focus and stillness, takes a full photo and keeps the sharper of two
final class PolarisCamera: NSObject, AVCaptureMetadataOutputObjectsDelegate, AVCaptureVideoDataOutputSampleBufferDelegate, AVCapturePhotoCaptureDelegate {
    final class Preview: UIView {
        override class var layerClass: AnyClass { AVCaptureVideoPreviewLayer.self }
        var video: AVCaptureVideoPreviewLayer { layer as! AVCaptureVideoPreviewLayer }
    }
    /// black, the size of the screen; the picture sits in it whole, as wide as the screen, centred on the guide (like the Camera app)
    final class Box: UIView {
        var onLayout: (() -> Void)?
        override func layoutSubviews() { super.layoutSubviews(); onLayout?() }
    }
    static func fit(_ b: CGRect, _ guide: CGRect) -> CGRect {
        guard b.height > b.width else { return b }
        let h = min(b.height, b.width * 4 / 3), y = guide.isEmpty ? (b.height - h) / 2 : guide.midY - h / 2
        return CGRect(x: 0, y: max(0, min(b.height - h, y)), width: b.width, height: h)
    }
    let view = Box(), pre = Preview()
    var onEvent: ((String, [String: Any]) -> Void)?
    private let session = AVCaptureSession(), work = DispatchQueue(label: "mx.polarissoundlab.selector.camera", qos: .userInitiated)
    private let photo = AVCapturePhotoOutput(), video = AVCaptureVideoDataOutput(), codes = AVCaptureMetadataOutput()
    private var device: AVCaptureDevice?
    private var guide = CGRect.zero                         // the guide on screen, in points
    private let lock = NSLock()
    private var normGuide = CGRect(x: 0, y: 0, width: 1, height: 1), turn = CGImagePropertyOrientation.right, wantFrames = false
    private var base: CGFloat = 1, top: CGFloat = 4         // zoom that means "1x", and the most we allow
    private var lastFrame = CFAbsoluteTimeGetCurrent(), lastState = "", stateSince = CFAbsoluteTimeGetCurrent(), thumb: [UInt8] = [], motion: Float = 1, sharp: Float = 0, best: Float = 0
    private let ci = CIContext(options: [.cacheIntermediates: false])
    private var shots: [Int64: (CGImage?, CGImagePropertyOrientation) -> Void] = [:]
    private var observers: [NSObjectProtocol] = []

    /// triple, dual wide (both have the macro lens on the phones that need it), then the single lens of the simpler phones
    static func lens() -> AVCaptureDevice? {
        for t in [AVCaptureDevice.DeviceType.builtInTripleCamera, .builtInDualWideCamera, .builtInWideAngleCamera] {
            if let d = AVCaptureDevice.default(t, for: .video, position: .back) { return d }
        }
        return AVCaptureDevice.default(for: .video)
    }

    func start(done: @escaping ([String: Any]?) -> Void) {
        pre.video.session = session; pre.video.videoGravity = .resizeAspectFill; view.backgroundColor = .black; view.addSubview(pre)
        view.onLayout = { [weak self] in self?.place() }
        work.async { [self] in
            guard let d = Self.lens(), let input = try? AVCaptureDeviceInput(device: d) else { DispatchQueue.main.async { done(nil) }; return }
            session.beginConfiguration(); session.sessionPreset = .photo
            guard session.canAddInput(input), session.canAddOutput(photo) else { session.commitConfiguration(); DispatchQueue.main.async { done(nil) }; return }
            session.addInput(input); session.addOutput(photo); device = d
            photo.maxPhotoQualityPrioritization = .balanced
            if session.canAddOutput(video) {
                video.alwaysDiscardsLateVideoFrames = true
                video.videoSettings = [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarFullRange]
                video.setSampleBufferDelegate(self, queue: work); session.addOutput(video)
            }
            if session.canAddOutput(codes) {
                session.addOutput(codes); codes.setMetadataObjectsDelegate(self, queue: work)
                codes.metadataObjectTypes = [.ean13, .ean8, .upce].filter { codes.availableMetadataObjectTypes.contains($0) }
            }
            session.commitConfiguration()
            // on a multi-lens camera zoom 1 is the ultra wide: start where the main lens begins
            let sw = d.virtualDeviceSwitchOverVideoZoomFactors.map { CGFloat(truncating: $0) }
            let wide = d.constituentDevices.contains { $0.deviceType == .builtInUltraWideCamera }
            base = wide ? (sw.first ?? 1) : 1; top = min(d.maxAvailableVideoZoomFactor, base * 5)
            configure { $0.videoZoomFactor = self.base; self.relax($0) }
            session.startRunning()
            DispatchQueue.main.async {
                self.place()
                let n = NotificationCenter.default
                self.observers.append(n.addObserver(forName: .AVCaptureSessionRuntimeError, object: self.session, queue: nil) { [weak self] _ in self?.work.async { self?.session.startRunning() } })
                self.observers.append(n.addObserver(forName: .AVCaptureDeviceSubjectAreaDidChange, object: d, queue: nil) { [weak self] _ in self?.work.async { self?.configure { self?.relax($0) } } })
                done(["torch": d.hasTorch, "lens": d.localizedName, "zoom": Double(self.top / self.base)])
            }
        }
    }

    func stop() {
        observers.forEach { NotificationCenter.default.removeObserver($0) }; observers = []
        onEvent = nil
        work.async { [self] in configure { if $0.hasTorch { $0.torchMode = .off } }; if session.isRunning { session.stopRunning() } }
    }

    private func configure(_ f: (AVCaptureDevice) -> Void) { guard let d = device, (try? d.lockForConfiguration()) != nil else { return }; f(d); d.unlockForConfiguration() }
    /// focus and light follow the middle of the picture
    private func relax(_ d: AVCaptureDevice) {
        let mid = CGPoint(x: 0.5, y: 0.5)
        if d.isFocusPointOfInterestSupported { d.focusPointOfInterest = mid }
        if d.isFocusModeSupported(.continuousAutoFocus) { d.focusMode = .continuousAutoFocus }
        if d.isExposurePointOfInterestSupported { d.exposurePointOfInterest = mid }
        if d.isExposureModeSupported(.continuousAutoExposure) { d.exposureMode = .continuousAutoExposure }
        d.isSubjectAreaChangeMonitoringEnabled = false
    }

    func torch(_ on: Bool) { work.async { self.configure { if $0.hasTorch { $0.torchMode = on ? .on : .off } } } }
    func zoom(_ k: Double) { work.async { self.configure { let z = min(self.top, max(self.base, self.base * CGFloat(k))); $0.ramp(toVideoZoomFactor: z, withRate: 12) } } }
    func focus(_ p: CGPoint) {
        let q = pre.video.captureDevicePointConverted(fromLayerPoint: CGPoint(x: p.x - pre.frame.minX, y: p.y - pre.frame.minY))
        work.async { self.configure { d in
            if d.isFocusPointOfInterestSupported, d.isFocusModeSupported(.autoFocus) { d.focusPointOfInterest = q; d.focusMode = .autoFocus }
            if d.isExposurePointOfInterestSupported, d.isExposureModeSupported(.continuousAutoExposure) { d.exposurePointOfInterest = q; d.exposureMode = .continuousAutoExposure }
            d.isSubjectAreaChangeMonitoringEnabled = true; self.best = 0
        } }
    }
    func aim(_ r: CGRect, frames: Bool) { guide = r; lock.lock(); wantFrames = frames; lock.unlock(); place() }

    /// where the guide falls on the sensor; asked again whenever the screen turns or changes size
    private func place() {
        guard view.bounds.width > 10 else { return }
        CATransaction.begin(); CATransaction.setDisableActions(true); pre.frame = Self.fit(view.bounds, guide); CATransaction.commit()
        let o = view.window?.windowScene?.interfaceOrientation ?? .portrait
        let vo: AVCaptureVideoOrientation = o == .landscapeLeft ? .landscapeLeft : o == .landscapeRight ? .landscapeRight : o == .portraitUpsideDown ? .portraitUpsideDown : .portrait
        if let c = pre.video.connection, c.isVideoOrientationSupported { c.videoOrientation = vo }
        let g = guide.isEmpty ? pre.bounds : guide.insetBy(dx: -guide.width * 0.08, dy: -guide.height * 0.08).offsetBy(dx: -pre.frame.minX, dy: -pre.frame.minY).intersection(pre.bounds)
        let n = pre.video.metadataOutputRectConverted(fromLayerRect: g).intersection(CGRect(x: 0, y: 0, width: 1, height: 1))
        lock.lock(); normGuide = n.isEmpty || n.isNull ? CGRect(x: 0, y: 0, width: 1, height: 1) : n
        turn = vo == .landscapeRight ? .up : vo == .landscapeLeft ? .down : vo == .portraitUpsideDown ? .left : .right; lock.unlock()
    }
    private func aimNow() -> (CGRect, CGImagePropertyOrientation, Bool) { lock.lock(); defer { lock.unlock() }; return (normGuide, turn, wantFrames) }

    // MARK: barcodes

    func metadataOutput(_ output: AVCaptureMetadataOutput, didOutput objects: [AVMetadataObject], from connection: AVCaptureConnection) {
        for case let o as AVMetadataMachineReadableCodeObject in objects {
            guard let v = o.stringValue else { continue }
            onEvent?("camCode", ["value": v, "format": o.type == .ean8 ? "ean_8" : o.type == .upce ? "upc_e" : "ean_13"]); return
        }
    }

    // MARK: how steady and how sharp, and small pictures for the covers you own

    func captureOutput(_ output: AVCaptureOutput, didOutput sample: CMSampleBuffer, from connection: AVCaptureConnection) {
        let now = CFAbsoluteTimeGetCurrent(); guard now - lastFrame > 0.12, let buf = CMSampleBufferGetImageBuffer(sample) else { return }
        let (g, turn, frames) = aimNow()
        lastFrame = now; measure(buf, g)
        let dark = (device.map { $0.iso > $0.activeFormat.maxISO * 0.55 && $0.exposureDuration.seconds > 0.03 } ?? false) && device?.torchMode != .on
        let s = dark ? "dark" : motion > 9 ? "move" : (device?.isAdjustingFocus ?? false) || sharp < best * 0.55 ? "focus" : "ok"
        if s != lastState { lastState = s; stateSince = now } else if stateSince > 0, now - stateSince > 0.5 { stateSince = 0; onEvent?("camState", ["s": s]) }
        guard frames, motion < 14 else { return }
        let im = CIImage(cvPixelBuffer: buf), W = im.extent.width, H = im.extent.height
        let r = CGRect(x: g.minX * W, y: (1 - g.maxY) * H, width: g.width * W, height: g.height * H), k = 420 / max(r.width, r.height)
        let cut = im.cropped(to: r).transformed(by: CGAffineTransform(translationX: -r.minX, y: -r.minY).concatenating(CGAffineTransform(scaleX: k, y: k))).oriented(turn)
        guard let cg = ci.createCGImage(cut, from: cut.extent.integral), let j = UIImage(cgImage: cg).jpegData(compressionQuality: 0.7) else { return }
        onEvent?("camFrame", ["image": j.base64EncodedString()])
    }
    private func measure(_ buf: CVPixelBuffer, _ g: CGRect) {
        CVPixelBufferLockBaseAddress(buf, .readOnly); defer { CVPixelBufferUnlockBaseAddress(buf, .readOnly) }
        guard let p = CVPixelBufferGetBaseAddressOfPlane(buf, 0)?.assumingMemoryBound(to: UInt8.self) else { return }
        let W = CVPixelBufferGetWidthOfPlane(buf, 0), H = CVPixelBufferGetHeightOfPlane(buf, 0), row = CVPixelBufferGetBytesPerRowOfPlane(buf, 0)
        let x0 = max(2, Int(g.minX * CGFloat(W))), x1 = min(W - 3, Int(g.maxX * CGFloat(W))), y0 = max(2, Int(g.minY * CGFloat(H))), y1 = min(H - 3, Int(g.maxY * CGFloat(H)))
        guard x1 - x0 > 60, y1 - y0 > 60 else { return }
        sharp = Self.edge(p, row, x0, x1, y0, y1); best = max(sharp, best * 0.985)
        var t = [UInt8](); t.reserveCapacity(576)
        for j in 0..<24 { for i in 0..<24 { t.append(p[(y0 + (y1 - y0) * j / 24) * row + x0 + (x1 - x0) * i / 24]) } }
        if t.count == thumb.count { var s = 0; for i in 0..<t.count { s += abs(Int(t[i]) - Int(thumb[i])) }; motion = Float(s) / Float(t.count) }
        thumb = t
    }
    /// how crisp the strongest edges are: the mean of the top second differences, so an empty wall and a busy sleeve can be compared
    static func edge(_ p: UnsafePointer<UInt8>, _ row: Int, _ x0: Int, _ x1: Int, _ y0: Int, _ y1: Int) -> Float {
        var hist = [Int](repeating: 0, count: 1024), n = 0
        let step = max(1, (x1 - x0) / 260)
        for y in stride(from: y0, to: y1, by: step) { for x in stride(from: x0, to: x1, by: step) {
            let i = y * row + x, c = 4 * Int(p[i]) - Int(p[i - 1]) - Int(p[i + 1]) - Int(p[i - row]) - Int(p[i + row])
            hist[min(1023, abs(c))] += 1; n += 1
        } }
        var left = max(1, n / 50), s = 0, m = 0; let want = left
        for v in stride(from: 1023, through: 0, by: -1) where left > 0 { let k = min(left, hist[v]); s += k * v; m += k; left -= k }
        return Float(s) / Float(max(1, min(want, m)))
    }

    // MARK: the photo

    func shoot(done: @escaping (CGImage?) -> Void) {
        work.async { [self] in waitStill(until: CFAbsoluteTimeGetCurrent() + 1.1) {
            self.take { a in
                guard let a = a else { DispatchQueue.main.async { done(nil) }; return }
                let sa = Self.crisp(a)
                // the live picture was clearly sharper than this photo: it moved, take another and keep the better one
                guard sa < 60 || self.motion > 6 else { DispatchQueue.main.async { done(a) }; return }
                self.take { b in let r = b.map { Self.crisp($0) > sa ? $0 : a } ?? a; DispatchQueue.main.async { done(r) } }
            }
        } }
    }
    private func waitStill(until end: CFAbsoluteTime, then go: @escaping () -> Void) {
        let ready = motion < 6 && !(device?.isAdjustingFocus ?? false) && sharp >= best * 0.7
        if ready || CFAbsoluteTimeGetCurrent() > end { go(); return }
        work.asyncAfter(deadline: .now() + 0.05) { self.waitStill(until: end, then: go) }
    }
    private func take(_ got: @escaping (CGImage?) -> Void) {
        guard session.isRunning, photo.connection(with: .video)?.isActive == true else { got(nil); return }
        let s = AVCapturePhotoSettings(); s.photoQualityPrioritization = .balanced; s.flashMode = .off
        let (g, turn, _) = aimNow()
        shots[s.uniqueID] = { [weak self] cg, _ in
            guard let cg = cg else { self?.work.async { got(nil) }; return }
            let W = CGFloat(cg.width), H = CGFloat(cg.height)
            let r = CGRect(x: g.minX * W, y: g.minY * H, width: g.width * W, height: g.height * H).integral
            let out = cg.cropping(to: r).flatMap { Self.upright($0, turn, max: 3000) }
            self?.work.async { got(out) }
        }
        photo.capturePhoto(with: s, delegate: self)
    }
    func photoOutput(_ output: AVCapturePhotoOutput, didFinishProcessingPhoto p: AVCapturePhoto, error: Error?) {
        let id = p.resolvedSettings.uniqueID, cg = error == nil ? p.cgImageRepresentation() : nil
        work.async { self.shots.removeValue(forKey: id)?(cg, .right) }
    }
    static func upright(_ cg: CGImage, _ o: CGImagePropertyOrientation, max m: CGFloat) -> CGImage? {
        let ui: UIImage.Orientation = o == .right ? .right : o == .left ? .left : o == .down ? .down : .up
        return PolarisVisionPlugin.upright(UIImage(cgImage: cg, scale: 1, orientation: ui), max: m)
    }
    /// the same measure as the live picture, on a photo
    static func crisp(_ cg: CGImage) -> Float {
        let w = 900, h = max(60, cg.height * 900 / max(1, cg.width)); var px = [UInt8](repeating: 0, count: w * h)
        return px.withUnsafeMutableBytes { b -> Float in
            guard let c = CGContext(data: b.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue) else { return 0 }
            c.interpolationQuality = .medium; c.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))
            return edge(b.bindMemory(to: UInt8.self).baseAddress!, w, 2, w - 3, 2, h - 3)
        }
    }
}

#if targetEnvironment(simulator)
/// The simulator has no camera: tests give it a picture (camera.jpg) and a script (test.js); never part of the real app; the files live in its Documents folder
final class SimCamera {
    static let folder = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    static var picture: UIImage? { UIImage(contentsOfFile: folder.appendingPathComponent("camera.jpg").path) }
    let view = UIView(), pic = UIImageView(); let image: UIImage; let aim: CGRect
    init(_ im: UIImage, under web: UIView, in host: UIView, aim: CGRect) {
        image = im; self.aim = aim; pic.image = im; pic.contentMode = .scaleAspectFill; pic.clipsToBounds = true; view.backgroundColor = .black
        view.frame = host.bounds; pic.frame = PolarisCamera.fit(host.bounds, aim); view.addSubview(pic); host.insertSubview(view, belowSubview: web)
    }
    func cut() -> CGImage? {
        guard let cg = image.cgImage else { return nil }
        let W = CGFloat(cg.width), H = CGFloat(cg.height), b = pic.bounds, k = max(b.width / W, b.height / H), g = aim.insetBy(dx: -aim.width * 0.08, dy: -aim.height * 0.08).offsetBy(dx: 0, dy: -pic.frame.minY)
        let r = CGRect(x: (g.minX - (b.width - W * k) / 2) / k, y: (g.minY - (b.height - H * k) / 2) / k, width: g.width / k, height: g.height / k).intersection(CGRect(x: 0, y: 0, width: W, height: H))
        return cg.cropping(to: r)
    }
    static func script(_ w: WKWebView) {
        guard let js = try? String(contentsOf: folder.appendingPathComponent("test.js"), encoding: .utf8) else { return }
        let out = folder.appendingPathComponent("out.txt"), say = { (t: String) in try? t.write(to: out, atomically: true, encoding: .utf8) }
        _ = say("app abierta")
        func go() { DispatchQueue.main.asyncAfter(deadline: .now() + 3) { w.evaluateJavaScript("!!(window.Capacitor&&window.Reader)") { v, _ in
            if v as? Bool == true { w.evaluateJavaScript(js) { _, err in if let err = err { _ = say("js: \(err)") } } } else { _ = say("cargando"); go() } } } }
        go()
        Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { _ in w.evaluateJavaScript("window.__out||''") { v, _ in if let s = v as? String, !s.isEmpty { _ = say(s) } } }
    }
}
#endif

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

// MARK: - Discogs, inside the app

/// Discogs' own site, whole and untouched, with one bar of ours under it. The only thing read is the address: when it is a record, the button lights up.
/// Nothing is taken from the page, no word is typed for the person, and whatever Discogs asks (cookies, a check, a sign-in) is between them and Discogs.
final class PolarisWeb: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private let start: URL, image: String?, words: [String: String], web: WKWebView, add = UIButton(type: .system), note = UILabel(), name = UILabel()
    private var done: ((String?) -> Void)?, eyes: [NSKeyValueObservation] = [], failed = false

    init(_ url: URL, image: String? = nil, words: [String: String], done: @escaping (String?) -> Void) {
        start = url; self.image = (image ?? "").isEmpty ? nil : image; self.words = words; self.done = done; web = WKWebView(frame: .zero, configuration: WKWebViewConfiguration()); super.init(nibName: nil, bundle: nil)
    }
    required init?(coder: NSCoder) { fatalError() }
    private func w(_ k: String) -> String { words[k] ?? k }

    /// ("release" | "master", address) when the page is a record of discogs.com
    static func record(_ u: URL?) -> (String, String)? {
        guard let u = u, u.scheme == "https", let h = u.host?.lowercased(), h == "discogs.com" || h.hasSuffix(".discogs.com") else { return nil }
        let p = u.path.split(separator: "/").map(String.init)
        for (i, x) in p.enumerated() where (x == "release" || x == "master") && i + 1 < p.count && i <= 2 {
            let id = p[i + 1].prefix(while: { $0.isASCII && $0.isNumber }); if id.isEmpty || id.count > 9 { return nil }
            return (x, "https://www.discogs.com/\(x)/\(p[i + 1])")
        }
        return nil
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.95, green: 0.937, blue: 0.902, alpha: 1); overrideUserInterfaceStyle = .light
        let ink = UIColor(red: 0.11, green: 0.11, blue: 0.12, alpha: 1)
        func small(_ icon: String, _ say: String, _ act: Selector) -> UIButton {
            let b = UIButton(type: .system); b.setImage(UIImage(systemName: icon, withConfiguration: UIImage.SymbolConfiguration(pointSize: 18, weight: .semibold)), for: .normal); b.tintColor = ink
            b.accessibilityLabel = say; b.addTarget(self, action: act, for: .touchUpInside); b.widthAnchor.constraint(equalToConstant: 48).isActive = true; b.heightAnchor.constraint(equalToConstant: 48).isActive = true; return b
        }
        let close = small("xmark", w("close"), #selector(shut)), again = small("arrow.clockwise", w("reload"), #selector(reload))
        name.text = image == nil ? "discogs.com" : "google.com"; name.lineBreakMode = .byTruncatingMiddle; name.font = .systemFont(ofSize: 15, weight: .semibold); name.textColor = ink; name.textAlignment = .center
        let old = small("chevron.left", w("back"), #selector(prev))
        let top = UIStackView(arrangedSubviews: [close, old, name, again]); top.alignment = .center
        note.font = .preferredFont(forTextStyle: .subheadline); note.adjustsFontForContentSizeCategory = true; note.textColor = ink; note.numberOfLines = 0; note.textAlignment = .center
        add.titleLabel?.font = .systemFont(ofSize: 18, weight: .bold); add.titleLabel?.numberOfLines = 2; add.titleLabel?.textAlignment = .center; add.layer.cornerRadius = 12; add.heightAnchor.constraint(greaterThanOrEqualToConstant: 56).isActive = true
        add.addTarget(self, action: #selector(take), for: .touchUpInside); add.accessibilityIdentifier = "polaris-add"
        let foot = UIStackView(arrangedSubviews: [note, add]); foot.axis = .vertical; foot.spacing = 8; foot.isLayoutMarginsRelativeArrangement = true; foot.directionalLayoutMargins = .init(top: 10, leading: 16, bottom: 10, trailing: 16)
        for v in [top, web, foot] { v.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(v) }
        let g = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([top.topAnchor.constraint(equalTo: g.topAnchor), top.leadingAnchor.constraint(equalTo: g.leadingAnchor), top.trailingAnchor.constraint(equalTo: g.trailingAnchor),
            web.topAnchor.constraint(equalTo: top.bottomAnchor), web.leadingAnchor.constraint(equalTo: view.leadingAnchor), web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            foot.topAnchor.constraint(equalTo: web.bottomAnchor), foot.leadingAnchor.constraint(equalTo: g.leadingAnchor), foot.trailingAnchor.constraint(equalTo: g.trailingAnchor), foot.bottomAnchor.constraint(equalTo: g.bottomAnchor)])
        web.navigationDelegate = self; web.uiDelegate = self; web.allowsBackForwardNavigationGestures = true
        eyes = [web.observe(\.url) { [weak self] _, _ in DispatchQueue.main.async { self?.look() } }]
        look(); begin()
    }
    /// the search on Discogs or, with a photo, Google's own picture search: the page sends the photo the person chose, the way a browser's "search this image" does
    private func begin() {
        guard let i = image else { web.load(URLRequest(url: start)); return }
        web.loadHTMLString(Self.picture(i), baseURL: nil)
    }
    static func picture(_ b64: String) -> String {
        let clean = b64.filter { $0.isASCII && ($0.isLetter || $0.isNumber || "+/=".contains($0)) }, lang = Locale.current.languageCode == "es" ? "es" : "en"
        return """
        <!doctype html><meta name="viewport" content="width=device-width"><form id="f" method="post" enctype="multipart/form-data" action="https://lens.google.com/v3/upload?ep=ccm&s=&st=\(Int(Date().timeIntervalSince1970 * 1000))&hl=\(lang)"><input id="i" type="file" name="encoded_image" hidden></form>
        <script>const s=atob("\(clean)"),u=new Uint8Array(s.length);for(let k=0;k<s.length;k++)u[k]=s.charCodeAt(k);const t=new DataTransfer();t.items.add(new File([u],"record.jpg",{type:"image/jpeg"}));document.getElementById("i").files=t.files;document.getElementById("f").submit()</script>
        """
    }
    private func look() {
        let r = Self.record(web.url), on = r?.0 == "release"
        if let h = web.url?.host { name.text = h.hasPrefix("www.") ? String(h.dropFirst(4)) : h } // always the real place
        note.text = failed ? w("fail") : on ? w("ready") : r != nil ? w("pick") : w("idle")
        add.setTitle(w("add"), for: .normal); add.isEnabled = on && !failed
        add.backgroundColor = on ? UIColor(red: 1, green: 0.302, blue: 0.102, alpha: 1) : UIColor(white: 0, alpha: 0.08)
        add.setTitleColor(UIColor(red: 0.106, green: 0.051, blue: 0.024, alpha: 1), for: .normal); add.setTitleColor(UIColor(white: 0, alpha: 0.5), for: .disabled)
    }
    private func end(_ link: String?) { guard let d = done else { return }; done = nil; eyes = []; web.stopLoading(); dismiss(animated: true) { d(link) } }
    @objc private func take() { if let r = Self.record(web.url), r.0 == "release" { UINotificationFeedbackGenerator().notificationOccurred(.success); end(r.1) } }
    @objc private func shut() { end(nil) }
    @objc private func prev() { if web.canGoBack { web.goBack() } }
    @objc private func reload() { failed = false; look(); if web.url?.host == nil { begin() } else { web.reload() } }
    func webView(_ v: WKWebView, didCommit n: WKNavigation!) { failed = false; look() }
    func webView(_ v: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { if (e as NSError).code != NSURLErrorCancelled && (e as NSError).code != 102 { failed = true; look() } }
    func webViewWebContentProcessDidTerminate(_ v: WKWebView) { v.reload() }
    func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        // a touched link to another site opens here, never in that site's own app: there the button would be lost
        if a.navigationType == .linkActivated, a.targetFrame?.isMainFrame == true, a.request.httpMethod == "GET", let h = a.request.url?.host, h != v.url?.host, a.request.url?.scheme == "https" { decisionHandler(.cancel); v.load(a.request); return }
        let k = a.request.url?.scheme?.lowercased() ?? ""; decisionHandler(["https", "http", "about", "blob", "data"].contains(k) ? .allow : .cancel) }
    /// a link that wants another window opens in this one
    func webView(_ v: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? { if a.targetFrame == nil { v.load(a.request) }; return nil }
}
