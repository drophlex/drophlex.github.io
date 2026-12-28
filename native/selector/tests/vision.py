"""Takes the app's own read() out of PolarisVision.swift and makes a small Mac program of it: reads every picture given, writes .json beside it"""
import sys, re
s = open(sys.argv[1]).read(); a = s.index("    /// Vision on one image."); b = s.index("    // MARK: the camera")
w = re.search(r"static let wanted = .*", s)[0]
print("import Foundation\nimport Vision\nimport ImageIO\nenum P {\n" + w + "\n" + s[a:b] + """}
for f in CommandLine.arguments.dropFirst() {
  guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: f) as CFURL, nil), let cg = CGImageSourceCreateImageAtIndex(src, 0, nil) else { print("no", f); continue }
  let t = Date(); do { var r = try P.read(cg, text: true, codes: true, fast: false, byWidth: true); r["ms"] = Int(Date().timeIntervalSince(t) * 1000)
    try JSONSerialization.data(withJSONObject: r).write(to: URL(fileURLWithPath: f.replacingOccurrences(of: ".jpg", with: ".json"))) } catch { print(f, error) }
}""")
