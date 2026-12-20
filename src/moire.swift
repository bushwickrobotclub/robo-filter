// brc-moire: local line-screen / halftone / interference ("moiré") filter.
// No dependencies: Swift + ImageIO/CoreGraphics only. Build: ./build.sh
import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

struct Params {
    var period = 6.0        // line-screen period in px at 1000px width (scales with image)
    var angle = 15.0        // primary screen angle, degrees
    var period2 = 6.4       // second screen period (beat with first = moiré)
    var angle2 = 20.0       // second screen angle
    var halftone = 0.8      // 0 = flat lines, 1 = line thickness follows image darkness
    var duty = 0.5          // base line duty (0..1)
    var contrast = 1.0
    var color = "mono"      // mono | duotone | rgb (per-channel screens) | keep
    var ink = [0.05, 0.05, 0.1]
    var paper = [0.97, 0.96, 0.92]
    var warp = 0.0          // sinusoidal line warp amplitude (px at 1000w): organic wobble
    var warpFreq = 0.01
    var blend = 0.0         // mix original back in (0..1)
    var maxWidth = 1600
}

let presets: [String: (inout Params) -> Void] = [
    "fine-lines":  { $0.period = 3.5; $0.period2 = 3.7; $0.angle = 0; $0.angle2 = 4; $0.halftone = 0.6 },
    "classic":     { $0.period = 6; $0.period2 = 6.4; $0.angle = 15; $0.angle2 = 20; $0.halftone = 0.8 },
    "bold-beat":   { $0.period = 9; $0.period2 = 9.5; $0.angle = 0; $0.angle2 = 7; $0.halftone = 0.5; $0.contrast = 1.2 },
    "rgb-screens": { $0.color = "rgb"; $0.period = 5; $0.period2 = 5; $0.angle = 15; $0.angle2 = 75; $0.halftone = 0.9 },
    "wavy":        { $0.warp = 6; $0.warpFreq = 0.012; $0.period = 6; $0.period2 = 6.3; $0.angle = 10; $0.angle2 = 14 },
    "duotone":     { $0.color = "duotone"; $0.ink = [0.15, 0.1, 0.45]; $0.paper = [0.98, 0.93, 0.85] },
]

func load(_ path: String) -> (w: Int, h: Int, px: [UInt8])? {
    guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil),
          let img = CGImageSourceCreateImageAtIndex(src, 0, [kCGImageSourceShouldCache: true] as CFDictionary) else { return nil }
    return render(img)
}
func render(_ img: CGImage, maxW: Int = 0) -> (w: Int, h: Int, px: [UInt8])? {
    var w = img.width, h = img.height
    if maxW > 0 && w > maxW { h = h * maxW / w; w = maxW }
    var px = [UInt8](repeating: 0, count: w * h * 4)
    let cs = CGColorSpace(name: CGColorSpace.sRGB)!
    guard let ctx = CGContext(data: &px, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: cs,
                              bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
    ctx.interpolationQuality = .high
    ctx.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h))
    return (w, h, px)
}
func save(_ w: Int, _ h: Int, _ px: [UInt8], _ path: String) {
    var p = px
    let cs = CGColorSpace(name: CGColorSpace.sRGB)!
    let ctx = CGContext(data: &p, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: cs,
                        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    let img = ctx.makeImage()!
    let isPNG = path.lowercased().hasSuffix(".png")
    let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: path) as CFURL,
                                               (isPNG ? UTType.png : UTType.jpeg).identifier as CFString, 1, nil)!
    CGImageDestinationAddImage(dest, img, [kCGImageDestinationLossyCompressionQuality: 0.92] as CFDictionary)
    CGImageDestinationFinalize(dest)
}

// Line-screen coverage at (x,y) for a given tone (0 dark..1 light): 1 = ink.
@inline(__always) func screen(_ x: Double, _ y: Double, period: Double, angleDeg: Double, tone: Double,
                              p: Params, scale: Double) -> Double {
    let a = angleDeg * .pi / 180
    var u = x * cos(a) + y * sin(a)
    let v = -x * sin(a) + y * cos(a)
    if p.warp != 0 { u += p.warp * scale * sin(v * p.warpFreq / scale) }
    let per = period * scale
    var f = u / per; f -= floor(f)                 // 0..1 across one line period
    let d = abs(f - 0.5) * 2                        // 0 at line centre, 1 at gap centre
    // line half-width: base duty modulated by darkness
    let dark = 1 - tone
    let width = (1 - p.halftone) * p.duty + p.halftone * dark
    let edge = 1.0 / max(per, 1) * 2                // ~1px antialias in d units
    return min(max((width - d) / edge + 0.5, 0), 1)
}

func process(_ im: (w: Int, h: Int, px: [UInt8]), _ p: Params) -> [UInt8] {
    var out = [UInt8](repeating: 255, count: im.w * im.h * 4)
    let scale = Double(im.w) / 1000
    for y in 0..<im.h { for x in 0..<im.w {
        let i = (y * im.w + x) * 4
        var c = [Double](repeating: 0, count: 3)
        for k in 0..<3 {
            var t = Double(im.px[i + k]) / 255
            t = min(max((t - 0.5) * p.contrast + 0.5, 0), 1)
            c[k] = t
        }
        let lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
        var rgb = [Double](repeating: 0, count: 3)
        let fx = Double(x), fy = Double(y)
        switch p.color {
        case "rgb":
            // each channel gets its own screen (angle spread) -> colored rosettes/moiré
            for k in 0..<3 {
                let ang = p.angle + Double(k) * (p.angle2 - p.angle) / 2
                let ink = screen(fx, fy, period: p.period, angleDeg: ang, tone: c[k], p: p, scale: scale)
                rgb[k] = 1 - ink
            }
        default:
            let a = screen(fx, fy, period: p.period, angleDeg: p.angle, tone: lum, p: p, scale: scale)
            let b = screen(fx, fy, period: p.period2, angleDeg: p.angle2, tone: lum, p: p, scale: scale)
            let cov = 1 - (1 - a) * (1 - b)        // union of two ink screens: beat pattern = moiré
            if p.color == "keep" {
                for k in 0..<3 { rgb[k] = c[k] * (1 - cov * 0.9) + 0 * cov }
            } else {
                for k in 0..<3 { rgb[k] = p.paper[k] * (1 - cov) + p.ink[k] * cov }
            }
        }
        for k in 0..<3 {
            let v = rgb[k] * (1 - p.blend) + c[k] * p.blend
            out[i + k] = UInt8(min(max(v, 0), 1) * 255)
        }
        out[i + 3] = 255
    } }
    return out
}

func usage() -> Never {
    print("""
    moire <in.jpg|dir> <out.png|dir> [--preset NAME] [--period N] [--angle D] [--period2 N] [--angle2 D]
          [--halftone 0..1] [--duty 0..1] [--contrast N] [--color mono|duotone|rgb|keep] [--warp N]
          [--blend 0..1] [--width PX]
    presets: \(presets.keys.sorted().joined(separator: ", "))
    batch: pass a directory as input and output.
    """); exit(1)
}

var args = Array(CommandLine.arguments.dropFirst())
if args.count < 2 { usage() }
let inPath = args.removeFirst(), outPath = args.removeFirst()
var p = Params()
var i = 0
// presets first so explicit knobs override
while i < args.count { if args[i] == "--preset", i + 1 < args.count { guard let f = presets[args[i+1]] else { usage() }; f(&p) }; i += 1 }
i = 0
while i < args.count {
    let a = args[i]; let v = i + 1 < args.count ? args[i+1] : ""
    switch a {
    case "--preset": break
    case "--period": p.period = Double(v) ?? p.period
    case "--angle": p.angle = Double(v) ?? p.angle
    case "--period2": p.period2 = Double(v) ?? p.period2
    case "--angle2": p.angle2 = Double(v) ?? p.angle2
    case "--halftone": p.halftone = Double(v) ?? p.halftone
    case "--duty": p.duty = Double(v) ?? p.duty
    case "--contrast": p.contrast = Double(v) ?? p.contrast
    case "--color": p.color = v
    case "--warp": p.warp = Double(v) ?? p.warp
    case "--blend": p.blend = Double(v) ?? p.blend
    case "--width": p.maxWidth = Int(v) ?? p.maxWidth
    default: usage()
    }
    i += 2
}
var isDir: ObjCBool = false
FileManager.default.fileExists(atPath: inPath, isDirectory: &isDir)
let files: [(String, String)]
if isDir.boolValue {
    try? FileManager.default.createDirectory(atPath: outPath, withIntermediateDirectories: true)
    let names = ((try? FileManager.default.contentsOfDirectory(atPath: inPath)) ?? []).filter {
        ["jpg", "jpeg", "png", "heic"].contains(($0 as NSString).pathExtension.lowercased()) }.sorted()
    files = names.map { (inPath + "/" + $0, outPath + "/" + (($0 as NSString).deletingPathExtension) + ".png") }
} else { files = [(inPath, outPath)] }
for (src, dst) in files {
    guard let s = CGImageSourceCreateWithURL(URL(fileURLWithPath: src) as CFURL, nil),
          let cg = CGImageSourceCreateImageAtIndex(s, 0, nil), let im = render(cg, maxW: p.maxWidth) else { print("skip \(src)"); continue }
    save(im.w, im.h, process(im, p), dst)
    print("ok \(dst)")
}
