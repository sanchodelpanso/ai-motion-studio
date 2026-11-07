// The subject of a picture cut from its ground (macOS 14+ Vision, the "lift subject" mask), for vector_trace.py: a
// greyscale PNG the picture's size, white where the subject is.
//   subject_mask <in.png> <out.png>   (exit 3: no subject found)
import AppKit
import CoreImage
import Vision

let args = CommandLine.arguments
guard args.count == 3, let image = NSImage(contentsOfFile: args[1]), let cg = image.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
  FileHandle.standardError.write("usage: subject_mask <in.png> <out.png>\n".data(using: .utf8)!)
  exit(2)
}
let request = VNGenerateForegroundInstanceMaskRequest()
let handler = VNImageRequestHandler(cgImage: cg, options: [:])
do { try handler.perform([request]) } catch {
  FileHandle.standardError.write("vision: \(error)\n".data(using: .utf8)!)
  exit(2)
}
guard let result = request.results?.first, !result.allInstances.isEmpty else { exit(3) }
let mask = try result.generateScaledMaskForImage(forInstances: result.allInstances, from: handler)
let ci = CIImage(cvPixelBuffer: mask)
let context = CIContext()
guard let out = context.createCGImage(ci, from: ci.extent) else { exit(2) }
let rep = NSBitmapImageRep(cgImage: out)
try rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: args[2]))
