// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Bushwick Robot Club contributors. See LICENSE.
// robo-filter: local line-screen / halftone / interference ("moiré") filter.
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
    var mode = "crt"        // crt (RGB stripes + row wobble + fringe; matches the IG posts) | screen (halftone line screens)
    // crt-mode knobs (px measured at 1179px width, scaled with image)
    var stripe = 5.75       // RGB stripe triplet period
    var stripeAngle = 0.0   // degrees off vertical-lines
    var stripeAmt = 0.3    // stripe strength 0..1
    var stripeSharp = 1.0   // >1 = narrower bright stripes per channel
    var beatPeriod = 11.5   // 2nd faint grating -> slow beat (moiré). 0 = off
    var beatAmt = 0.14
    var beatAngle = 3.0
    var split = 3.0         // red/cyan fringe: R shifts left, B right (px)
    var wobble = 0.6        // per-row horizontal wave amplitude (px)
    var wobbleLen = 30.0    // wave length in rows
    var stripeWave = 4.0    // px: stripes (not the picture) ripple with rows
    var tear = 0.0          // occasional rows displaced further (VHS tear), px
    var grain = 0.03
    var seed = 7.0
    var blur = 1            // soft focus passes (3x3 box) before the effect (app default 1)
    var brightness = 0.0    // -100..100: exposure curve on the picture before the filter (app: Brightness dial)
    var intensity = 75.0    // dry/wet 0..100: mix of filtered over the (mirrored) original; app default 75
    // infinite mirror (recursion), same knobs as the app. recursion 0 = off, inf = until sub-pixel
    var recursion = 0.0
    var mScale = 0.7
    var mAngle = 8.0
    var mCurve = 0.08
    var mCurveDir = 45.0
    var mFade = 0.12
    var mFrame = 0.35
}

let presets: [String: (inout Params) -> Void] = [
    "fine-lines":  { $0.mode = "screen"; $0.period = 3.5; $0.period2 = 3.7; $0.angle = 0; $0.angle2 = 4; $0.halftone = 0.6 },
    "classic":     { $0.mode = "screen"; $0.period = 6; $0.period2 = 6.4; $0.angle = 15; $0.angle2 = 20; $0.halftone = 0.8 },
    "bold-beat":   { $0.mode = "screen"; $0.period = 9; $0.period2 = 9.5; $0.angle = 0; $0.angle2 = 7; $0.halftone = 0.5; $0.contrast = 1.2 },
    "rgb-screens": { $0.mode = "screen"; $0.color = "rgb"; $0.period = 5; $0.period2 = 5; $0.angle = 15; $0.angle2 = 75; $0.halftone = 0.9 },
    "wavy":        { $0.mode = "screen"; $0.warp = 6; $0.warpFreq = 0.012; $0.period = 6; $0.period2 = 6.3; $0.angle = 10; $0.angle2 = 14 },
    "ig-moire":    { $0.mode = "crt"; $0.blur = 1 },
    "ig-strong":   { $0.mode = "crt"; $0.stripeAmt = 0.75; $0.wobble = 2; $0.stripeWave = 6; $0.tear = 5; $0.split = 3 },
    "ig-subtle":   { $0.mode = "crt"; $0.stripeAmt = 0.35; $0.wobble = 0.8; $0.beatAmt = 0.1; $0.split = 1.2 },
    "ig-diag":     { $0.mode = "crt"; $0.stripeAngle = 25; $0.beatAngle = 29; $0.beatAmt = 0.3 },
    "logo-max":    { $0.mode = "crt"; $0.stripeAmt = 0.85; $0.stripeSharp = 1.6; $0.stripeWave = 10; $0.beatAmt = 0.4; $0.split = 7; $0.wobble = 3; $0.tear = 8; $0.blur = 2; $0.grain = 0.08 },
    "duotone":     { $0.mode = "screen"; $0.color = "duotone"; $0.ink = [0.15, 0.1, 0.45]; $0.paper = [0.98, 0.93, 0.85] },
]

func load(_ path: String) -> (w: Int, h: Int, px: [UInt8])? {
    guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil),
          let img = CGImageSourceCreateImageAtIndex(src, 0, [kCGImageSourceShouldCache: true] as CFDictionary) else { return nil }
    return render(img)
}
func render(_ img: CGImage, maxW: Int = 0) -> (w: Int, h: Int, px: [UInt8])? {
    var w = img.width, h = img.height
    if maxW > 0 && w > maxW { h = Int((Double(h) * Double(maxW) / Double(w)).rounded()); w = maxW }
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

@inline(__always) func hash(_ n: Double) -> Double { let v = sin(n * 12.9898) * 43758.5453; return v - floor(v) }

func boxBlur(_ im: (w: Int, h: Int, px: [UInt8])) -> (w: Int, h: Int, px: [UInt8]) {
    var o = im.px
    for y in 0..<im.h { for x in 0..<im.w { for k in 0..<3 {
        var s = 0, n = 0
        for dy in -1...1 { for dx in -1...1 { let xx = x + dx, yy = y + dy
            if xx >= 0 && xx < im.w && yy >= 0 && yy < im.h { s += Int(im.px[(yy * im.w + xx) * 4 + k]); n += 1 } } }
        o[(y * im.w + x) * 4 + k] = UInt8(s / n)
    } } }
    return (im.w, im.h, o)
}

func processCRT(_ src: (w: Int, h: Int, px: [UInt8]), _ p: Params) -> [UInt8] {
    var im = src
    for _ in 0..<p.blur { im = boxBlur(im) }
    var out = [UInt8](repeating: 255, count: im.w * im.h * 4)
    let sc = Double(im.w) / 1179
    func sample(_ x: Double, _ y: Int, _ k: Int) -> Double {
        let xc = min(max(x, 0), Double(im.w - 1)); let x0 = Int(xc); let x1 = min(x0 + 1, im.w - 1); let f = xc - Double(x0)
        let a = Double(im.px[(y * im.w + x0) * 4 + k]), b = Double(im.px[(y * im.w + x1) * 4 + k])
        return (a * (1 - f) + b * f) / 255
    }
    let ca = cos(p.stripeAngle * .pi / 180), sa = sin(p.stripeAngle * .pi / 180)
    let cb = cos(p.beatAngle * .pi / 180), sb = sin(p.beatAngle * .pi / 180)
    for y in 0..<im.h {
        let fy = Double(y)
        var shift = p.wobble * sc * (sin(2 * .pi * fy / (p.wobbleLen * sc) + p.seed) + 0.5 * sin(2 * .pi * fy / (p.wobbleLen * sc * 0.37) + 2 * p.seed))
        if p.tear > 0 && hash(Double(y / 3) + p.seed) > 0.97 { shift += (hash(Double(y) + 1) - 0.5) * 2 * p.tear * sc }
        for x in 0..<im.w {
            let fx = Double(x)
            let u = fx * ca + fy * sa + p.stripeWave * sc * pow(0.5 + 0.5 * sin(fx / (330 * sc) - fy / (700 * sc) + p.seed), 2) * (sin(fy / (3.1 * sc) + p.seed + fx / (500 * sc)) + 0.7 * sin(fy / (7.3 * sc)))            // slightly wavy stripes
            let ub = fx * cb + fy * sb
            let i = (y * im.w + x) * 4
            for k in 0..<3 {
                let sx = fx + shift + (1 - Double(k)) * p.split * sc            // R (k0) +split, B (k2) -split
                var v = sample(sx, y, k)
                let ph = u / (p.stripe * sc) - Double(k) / 3
                let pulse = pow(0.5 + 0.5 * cos(2 * .pi * ph), p.stripeSharp)
                v *= (1 - p.stripeAmt) + p.stripeAmt * pulse * 1.6
                if p.beatPeriod > 0 {
                    let pb = ub / (p.beatPeriod * sc) - Double(k) / 3
                    v *= (1 - p.beatAmt) + p.beatAmt * (0.5 + 0.5 * cos(2 * .pi * pb)) * 1.6
                }
                v += (hash(fx * 7.1 + fy * 13.3 + Double(k)) - 0.5) * p.grain
                out[i + k] = UInt8(min(max(v, 0), 1) * 255)
            }
            out[i + 3] = 255
        }
    }
    return out
}

func process(_ im: (w: Int, h: Int, px: [UInt8]), _ p: Params) -> [UInt8] {
    if p.mode == "crt" { return processCRT(im, p) }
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

// Brightness: a gamma curve on R, G, B (alpha untouched): blacks and whites stay put, midtones move. Same table as the app.
func brighten(_ px: inout [UInt8], _ b: Double) {
    if b == 0 { return }
    let g = pow(2.0, -b / 60.0)
    var lut = [UInt8](repeating: 0, count: 256)
    for i in 0..<256 { lut[i] = UInt8(min(255.0, max(0.0, (255.0 * pow(Double(i) / 255.0, g)).rounded()))) }
    var i = 0
    while i < px.count { px[i] = lut[Int(px[i])]; px[i + 1] = lut[Int(px[i + 1])]; px[i + 2] = lut[Int(px[i + 2])]; i += 4 }
}

// Infinite mirror: the picture nested in itself, each copy scaled/rotated/drifted from the last (same maths as the app).
func mirror(_ im: (w: Int, h: Int, px: [UInt8]), _ p: Params) -> [UInt8] {
    var n = p.recursion
    if n < 1 { return im.px }
    let W = Double(im.w), H = Double(im.h)
    n = min(n, (log(1 / max(W, H)) / log(p.mScale)).rounded(.up) + 1)
    let cs = CGColorSpace(name: CGColorSpace.sRGB)!
    func ctxFrom(_ px: inout [UInt8]) -> CGContext { CGContext(data: &px, width: im.w, height: im.h, bitsPerComponent: 8, bytesPerRow: im.w * 4, space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)! }
    var basePx = im.px
    let base = ctxFrom(&basePx).makeImage()!
    var cur = base
    var outPx = [UInt8](repeating: 0, count: im.w * im.h * 4)
    let ang = p.mAngle * .pi / 180, dir = p.mCurveDir * .pi / 180
    let dx = p.mCurve * W * cos(dir), dy = p.mCurve * H * sin(dir), s = p.mScale, k = 1 / s
    for _ in 0..<Int(n) {
        outPx = [UInt8](repeating: 0, count: im.w * im.h * 4)
        let c = ctxFrom(&outPx)
        c.draw(base, in: CGRect(x: 0, y: 0, width: W, height: H))
        c.saveGState()
        c.translateBy(x: W / 2 + dx, y: H / 2 - dy)   // app is y-down, CoreGraphics y-up
        c.rotate(by: -ang); c.scaleBy(x: s, y: s)
        c.setAlpha(1 - p.mFade)
        c.draw(cur, in: CGRect(x: -W / 2, y: -H / 2, width: W, height: H))
        if p.mFrame > 0 {
            c.setAlpha(p.mFrame); c.setLineWidth(max(2, W * 0.012) * k); c.setStrokeColor(CGColor(red: 5/255, green: 6/255, blue: 10/255, alpha: 1))
            c.stroke(CGRect(x: -W / 2, y: -H / 2, width: W, height: H))
            c.setAlpha(p.mFrame * 0.55); c.setLineWidth(max(1, W * 0.003) * k); c.setStrokeColor(CGColor(red: 201/255, green: 191/255, blue: 255/255, alpha: 1))
            c.stroke(CGRect(x: -W / 2 + W * 0.006 * k, y: -H / 2 + W * 0.006 * k, width: W - W * 0.012 * k, height: H - W * 0.012 * k))
        }
        c.restoreGState()
        cur = c.makeImage()!
    }
    return outPx
}

func usage() -> Never {
    print("""
    moire <in.jpg|dir> <out.png|dir> [--preset NAME] [--period N] [--angle D] [--period2 N] [--angle2 D]
          [--halftone 0..1] [--duty 0..1] [--contrast N] [--color mono|duotone|rgb|keep] [--warp N]
          [--blend 0..1] [--width PX] [--mode crt|screen]
          [--intensity 0..100]  dry/wet mix of the filter over the original (default 75)
          [--brightness -100..100]  brighten or darken the picture before the filter (default 0)
          mirror: [--recursion N|inf] [--mirror-scale 0.3..0.95] [--mirror-angle D] [--mirror-curve 0..0.4] [--mirror-curve-dir D] [--mirror-fade 0..0.9] [--mirror-frame 0..1]
          crt: [--stripe PX] [--stripe-angle D] [--stripe-amt 0..1] [--sharp N] [--beat-period PX] [--beat-amt 0..1]
               [--beat-angle D] [--split PX] [--wobble PX] [--wobble-len ROWS] [--tear PX] [--grain N] [--seed N]
          (default mode is crt = the look of the club's IG posts; screen = halftone line screens)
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
// Flag values are checked: a typo or a missing value stops with a message instead of being silently ignored.
func bad(_ msg: String) -> Never { FileHandle.standardError.write(("moire: " + msg + "\n").data(using: .utf8)!); exit(2) }
func num(_ v: String, _ flag: String) -> Double { guard let d = Double(v), d.isFinite else { bad("\(flag) needs a number, got \"\(v)\"") }; return d }
func int(_ v: String, _ flag: String) -> Int { guard let n = Int(v), n >= 0 else { bad("\(flag) needs a whole number >= 0, got \"\(v)\"") }; return n }
func oneOf(_ v: String, _ flag: String, _ ok: [String]) -> String { guard ok.contains(v) else { bad("\(flag) must be one of \(ok.joined(separator: ", ")), got \"\(v)\"") }; return v }
while i < args.count {
    let a = args[i]
    guard a.hasPrefix("--") else { bad("unexpected argument \"\(a)\" (flags come in --name value pairs)") }
    guard i + 1 < args.count else { bad("\(a) needs a value") }
    let v = args[i+1]
    switch a {
    case "--preset": break
    case "--period": p.period = num(v, a)
    case "--angle": p.angle = num(v, a)
    case "--period2": p.period2 = num(v, a)
    case "--angle2": p.angle2 = num(v, a)
    case "--halftone": p.halftone = num(v, a)
    case "--duty": p.duty = num(v, a)
    case "--contrast": p.contrast = num(v, a)
    case "--color": p.color = oneOf(v, a, ["mono", "duotone", "rgb", "keep"])
    case "--warp": p.warp = num(v, a)
    case "--blend": p.blend = num(v, a)
    case "--mode": p.mode = oneOf(v, a, ["crt", "screen"])
    case "--stripe": p.stripe = num(v, a)
    case "--stripe-angle": p.stripeAngle = num(v, a)
    case "--stripe-amt": p.stripeAmt = num(v, a)
    case "--sharp": p.stripeSharp = num(v, a)
    case "--beat-period": p.beatPeriod = num(v, a)
    case "--beat-amt": p.beatAmt = num(v, a)
    case "--beat-angle": p.beatAngle = num(v, a)
    case "--split": p.split = num(v, a)
    case "--wobble": p.wobble = num(v, a)
    case "--wobble-len": p.wobbleLen = num(v, a)
    case "--stripe-wave": p.stripeWave = num(v, a)
    case "--tear": p.tear = num(v, a)
    case "--grain": p.grain = num(v, a)
    case "--blur": p.blur = int(v, a)
    case "--intensity": p.intensity = num(v, a)
    case "--brightness": p.brightness = max(-100, min(100, num(v, a)))
    case "--recursion": p.recursion = v == "inf" ? .infinity : (num(v, a))
    case "--mirror-scale": p.mScale = num(v, a)
    case "--mirror-angle": p.mAngle = num(v, a)
    case "--mirror-curve": p.mCurve = num(v, a)
    case "--mirror-curve-dir": p.mCurveDir = num(v, a)
    case "--mirror-fade": p.mFade = num(v, a)
    case "--mirror-frame": p.mFrame = num(v, a)
    case "--seed": p.seed = num(v, a)
    case "--width": p.maxWidth = int(v, a)
    default: usage()
    }
    i += 2
}
if p.stripe <= 0 || p.period <= 0 { bad("--stripe and --period must be > 0") }
if p.recursion > 0 && !(p.mScale > 0 && p.mScale < 1) { bad("--mirror-scale must be between 0 and 1 (exclusive)") }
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
    var dry = mirror(im, p)
    brighten(&dry, p.brightness)
    let src2 = (w: im.w, h: im.h, px: dry)
    let wet = process(src2, p), m = max(0, min(1, p.intensity / 100))
    var outPx = wet
    if m < 1 { for i in 0..<outPx.count where i % 4 != 3 { outPx[i] = UInt8((Double(wet[i]) * m + Double(dry[i]) * (1 - m)).rounded()) } }
    save(im.w, im.h, outPx, dst)
    print("ok \(dst)")
}
