// Each subject of a picture apart (macOS 14+ Vision, the "lift subject" instances), for photo_planes.py: one greyscale
// PNG the picture's size per instance, white where it is, soft at its edge.
//   subject_instances <in.png> <out-dir>   prints {"instances": n}, writing <out-dir>/instance-<k>.png, k from 1
//   (exit 3: no subject found)
import AppKit
import CoreImage
import Vision

let args = CommandLine.arguments
guard args.count == 3, let image = NSImage(contentsOfFile: args[1]), let cg = image.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
  FileHandle.standardError.write("usage: subject_instances <in.png> <out-dir>\n".data(using: .utf8)!)
  exit(2)
}
let request = VNGenerateForegroundInstanceMaskRequest()
let handler = VNImageRequestHandler(cgImage: cg, options: [:])
do { try handler.perform([request]) } catch {
  FileHandle.standardError.write("vision: \(error)\n".data(using: .utf8)!)
  exit(2)
}
guard let result = request.results?.first, !result.allInstances.isEmpty else { exit(3) }
let context = CIContext()
var n = 0
for k in result.allInstances {
  let mask = try result.generateScaledMaskForImage(forInstances: IndexSet(integer: k), from: handler)
  let ci = CIImage(cvPixelBuffer: mask)
  guard let out = context.createCGImage(ci, from: ci.extent) else { exit(2) }
  n += 1
  let rep = NSBitmapImageRep(cgImage: out)
  try rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "\(args[2])/instance-\(n).png"))
}
print("{\"instances\": \(n)}")
