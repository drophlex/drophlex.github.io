import AVFoundation
import StoreKit
import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ app: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // plays even when the ringer switch is on silent
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
        let w = UIWindow(frame: UIScreen.main.bounds)
        w.backgroundColor = UIColor(named: "Ink")
        w.overrideUserInterfaceStyle = .dark
        w.rootViewController = Studio()
        w.makeKeyAndVisible()
        window = w
        return true
    }
}

/// Serves the bundled page from a local address. Nothing is loaded from the network.
final class LocalPage: NSObject, WKURLSchemeHandler {
    func webView(_ v: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.path == "/" || url.path == "/index.html",
              let f = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "www") ?? Bundle.main.url(forResource: "index", withExtension: "html"),
              let d = try? Data(contentsOf: f) else {
            task.didFailWithError(URLError(.fileDoesNotExist)); return
        }
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1",
                                        headerFields: ["Content-Type": "text/html; charset=utf-8", "Content-Length": "\(d.count)"])!)
        task.didReceive(d)
        task.didFinish()
    }
    func webView(_ v: WKWebView, stop task: WKURLSchemeTask) {}
}

@MainActor
final class Studio: UIViewController, WKScriptMessageHandlerWithReply, WKNavigationDelegate, WKUIDelegate {
    static let product = "mx.polarissoundlab.natal.full"
    var web: WKWebView!
    var updates: Task<Void, Never>?
    let dir = FileManager.default.temporaryDirectory.appendingPathComponent("natal", isDirectory: true)
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "Ink")
        try? FileManager.default.removeItem(at: dir)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(LocalPage(), forURLScheme: "natal")
        c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "natal")
        c.mediaTypesRequiringUserActionForPlayback = []
        c.allowsInlineMediaPlayback = true
        web = WKWebView(frame: view.bounds, configuration: c)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.isOpaque = false
        web.backgroundColor = UIColor(named: "Ink")
        web.scrollView.backgroundColor = UIColor(named: "Ink")
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        web.navigationDelegate = self
        web.uiDelegate = self
        view.addSubview(web)
        web.load(URLRequest(url: URL(string: "natal://localhost/")!))
        #if DEBUG
        selfTest()
        #endif
        // purchases approved later, or made on another device
        updates = Task { [weak self] in
            for await r in Transaction.updates {
                guard case .verified(let t) = r else { continue }
                await t.finish()
                if t.productID == Studio.product, t.revocationDate == nil { _ = try? await self?.web.evaluateJavaScript("window.NatalOwned&&NatalOwned();0") }
            }
        }
        NotificationCenter.default.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] n in
            guard (n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt) == AVAudioSession.InterruptionType.began.rawValue else { return }
            MainActor.assumeIsolated { self?.web.evaluateJavaScript("window.NatalPause&&NatalPause()", completionHandler: nil) }
        }
    }

    func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        decisionHandler(a.request.url?.scheme == "natal" ? .allow : .cancel)
    }
    func webViewWebContentProcessDidTerminate(_ v: WKWebView) { v.reload() }
    #if DEBUG
    func webView(_ v: WKWebView, didFinish n: WKNavigation!) { print("NATAL|page loaded"); fflush(stdout) }
    func webView(_ v: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { print("NATAL|page failed \(e)"); fflush(stdout) }
    #endif

    // MARK: messages from the page
    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage, replyHandler reply: @escaping @MainActor (Any?, String?) -> Void) {
        guard let b = m.body as? [String: Any], let op = b["op"] as? String else { reply(nil, "bad message"); return }
        let name = (b["name"] as? String ?? "").filter { $0.isLetter || $0.isNumber || "-.".contains($0) }
        Task {
            do {
                switch op {
                case "store": reply(await store(), nil)
                case "buy": reply(try await buy(), nil)
                case "restore": try? await AppStore.sync(); reply(["owned": await owned()], nil)
                case "tap": UIImpactFeedbackGenerator(style: .soft).impactOccurred(); reply([:] as [String: Any], nil)
                case "open":
                    if let s = b["url"] as? String, let url = URL(string: s), url.scheme == "https" { await UIApplication.shared.open(url) }
                    reply([:] as [String: Any], nil)
                case "begin":
                    try? FileManager.default.removeItem(at: file(name))
                    guard !name.isEmpty, FileManager.default.createFile(atPath: file(name).path, contents: nil) else { throw URLError(.cannotCreateFile) }
                    reply([:] as [String: Any], nil)
                case "chunk":
                    guard let s = b["data"] as? String, let d = Data(base64Encoded: s) else { throw URLError(.cannotDecodeContentData) }
                    let h = try FileHandle(forWritingTo: file(name)); defer { try? h.close() }
                    try h.seekToEnd(); try h.write(contentsOf: d)
                    reply([:] as [String: Any], nil)
                case "mux": try await mux(video: file(name), audio: file("audio.wav")); reply([:] as [String: Any], nil)
                case "share": reply(["done": await share([file(name)])], nil)
                case "sharetext":
                    var items: [Any] = [b["text"] as? String ?? ""]
                    if let s = b["url"] as? String, let url = URL(string: s) { items.append(url) }
                    reply(["done": await share(items)], nil)
                default: reply(nil, "unknown")
                }
            } catch { reply(nil, error.localizedDescription) }
        }
    }
    func file(_ n: String) -> URL { dir.appendingPathComponent(n) }

    func share(_ items: [Any]) async -> Bool {
        await withCheckedContinuation { k in
            let s = UIActivityViewController(activityItems: items, applicationActivities: nil)
            s.completionWithItemsHandler = { _, done, _, _ in k.resume(returning: done) }
            s.popoverPresentationController?.sourceView = view
            s.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 60, width: 1, height: 1)
            present(s, animated: true)
        }
    }

    /// Adds the sound to the silent video the page has drawn.
    func mux(video: URL, audio: URL) async throws {
        let m4a = file("audio.m4a"), out = file("mix.mp4")
        for f in [m4a, out] { try? FileManager.default.removeItem(at: f) }
        try await export(AVURLAsset(url: audio), AVAssetExportPresetAppleM4A, m4a, .m4a)
        let v = AVURLAsset(url: video), a = AVURLAsset(url: m4a), mix = AVMutableComposition()
        guard let vt = try await v.loadTracks(withMediaType: .video).first, let at = try await a.loadTracks(withMediaType: .audio).first,
              let vo = mix.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid),
              let ao = mix.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid) else { throw URLError(.cannotDecodeContentData) }
        let length = try await v.load(.duration), sound = try await a.load(.duration)
        try vo.insertTimeRange(CMTimeRange(start: .zero, duration: length), of: vt, at: .zero)
        try ao.insertTimeRange(CMTimeRange(start: .zero, duration: min(length, sound)), of: at, at: .zero)
        try await export(mix, AVAssetExportPresetPassthrough, out, .mp4)
        _ = try FileManager.default.replaceItemAt(video, withItemAt: out)
    }
    func export(_ asset: AVAsset, _ preset: String, _ url: URL, _ type: AVFileType) async throws {
        guard let s = AVAssetExportSession(asset: asset, presetName: preset) else { throw URLError(.cannotCreateFile) }
        s.outputURL = url; s.outputFileType = type; s.shouldOptimizeForNetworkUse = true
        await s.export()
        if s.status != .completed { throw s.error ?? URLError(.cannotWriteToFile) }
    }

    // MARK: the one-time purchase
    func owned() async -> Bool {
        for await r in Transaction.currentEntitlements {
            if case .verified(let t) = r, t.productID == Studio.product, t.revocationDate == nil { return true }
        }
        return false
    }
    func store() async -> [String: Any] {
        let p = try? await Product.products(for: [Studio.product]).first
        return ["owned": await owned(), "price": p?.displayPrice ?? ""]
    }
    func buy() async throws -> [String: Any] {
        guard let p = try await Product.products(for: [Studio.product]).first else { return ["error": "unavailable"] }
        switch try await p.purchase() {
        case .success(let r):
            guard case .verified(let t) = r else { return ["error": "unverified"] }
            await t.finish()
            return ["owned": true]
        case .userCancelled: return ["cancelled": true]
        case .pending: return ["pending": true]
        @unknown default: return ["error": "unknown"]
        }
    }
}
