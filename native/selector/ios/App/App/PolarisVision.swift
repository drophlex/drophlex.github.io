import Foundation
import UIKit
import Vision
import Capacitor

/// The app's own window: same as Capacitor's, plus Polaris' native reader.
class SelectorViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(PolarisVisionPlugin())
    }
}

/// Reads a camera frame with Apple's own Vision: the words on a sleeve or a centre label, and retail barcodes.
/// Everything stays on the phone. Coordinates come back from 0 to 1, top-left origin.
@objc(PolarisVisionPlugin)
public class PolarisVisionPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PolarisVisionPlugin"
    public let jsName = "PolarisVision"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "analyze", returnType: CAPPluginReturnPromise)
    ]
    private let queue = DispatchQueue(label: "mx.polarissoundlab.selector.vision", qos: .userInitiated)
    private let wanted = ["en-US", "es-ES", "fr-FR", "de-DE", "it-IT", "pt-BR"]

    @objc func available(_ call: CAPPluginCall) {
        call.resolve(["text": true, "codes": true, "engine": "apple-vision"])
    }

    @objc func analyze(_ call: CAPPluginCall) {
        guard var b64 = call.getString("image"), !b64.isEmpty else { call.reject("no image"); return }
        if b64.hasPrefix("data:"), let comma = b64.firstIndex(of: ",") { b64 = String(b64[b64.index(after: comma)...]) }
        let wantText = call.getBool("text") ?? true
        let wantCodes = call.getBool("codes") ?? true
        let fast = call.getBool("fast") ?? false
        queue.async { [wanted] in
            guard let data = Data(base64Encoded: b64, options: .ignoreUnknownCharacters),
                  let image = UIImage(data: data), let cg = image.cgImage else { call.reject("bad image"); return }
            var lines: [[String: Any]] = []
            var codes: [[String: Any]] = []
            var requests: [VNRequest] = []
            if wantText {
                let r = VNRecognizeTextRequest { req, _ in
                    for o in (req.results as? [VNRecognizedTextObservation]) ?? [] {
                        guard let top = o.topCandidates(1).first else { continue }
                        let b = o.boundingBox
                        lines.append([
                            "text": top.string,
                            "conf": Double(top.confidence),
                            "x": Double(b.minX), "y": Double(1 - b.maxY),
                            "w": Double(b.width), "h": Double(b.height)
                        ])
                    }
                }
                r.recognitionLevel = fast ? .fast : .accurate
                r.usesLanguageCorrection = false
                r.minimumTextHeight = 0.012
                if let supported = try? r.supportedRecognitionLanguages() {
                    let langs = wanted.filter { supported.contains($0) }
                    if !langs.isEmpty { r.recognitionLanguages = langs }
                }
                requests.append(r)
            }
            if wantCodes {
                let r = VNDetectBarcodesRequest { req, _ in
                    for o in (req.results as? [VNBarcodeObservation]) ?? [] {
                        guard let v = o.payloadStringValue else { continue }
                        let f: String
                        switch o.symbology {
                        case .ean13: f = "ean_13"
                        case .ean8: f = "ean_8"
                        case .upce: f = "upc_e"
                        default: f = "other"
                        }
                        codes.append(["value": v, "format": f])
                    }
                }
                r.symbologies = [.ean13, .ean8, .upce]
                requests.append(r)
            }
            do {
                try VNImageRequestHandler(cgImage: cg, orientation: .up, options: [:]).perform(requests)
            } catch {
                call.reject("vision failed: \(error.localizedDescription)")
                return
            }
            call.resolve(["lines": lines, "codes": codes, "width": cg.width, "height": cg.height])
        }
    }
}
