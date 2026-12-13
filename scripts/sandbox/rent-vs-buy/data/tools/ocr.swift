import Foundation
import PDFKit
import Vision
import AppKit
let url = URL(fileURLWithPath: CommandLine.arguments[1])
guard let doc = PDFDocument(url: url) else { exit(1) }
for i in 0..<doc.pageCount {
  guard let page = doc.page(at: i) else { continue }
  let box = page.bounds(for: .mediaBox); let scale: CGFloat = CGFloat(Double(CommandLine.arguments.count > 2 ? CommandLine.arguments[2] : "3") ?? 3)
  let img = page.thumbnail(of: CGSize(width: box.width*scale, height: box.height*scale), for: .mediaBox)
  guard let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { continue }
  let req = VNRecognizeTextRequest(); req.recognitionLevel = .accurate; req.usesLanguageCorrection = false
  try? VNImageRequestHandler(cgImage: cg).perform([req])
  for o in req.results ?? [] { if let t = o.topCandidates(1).first { print(t.string) } }
}
