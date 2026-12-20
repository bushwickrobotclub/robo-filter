// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Bushwick Robot Club contributors. See LICENSE.
// slide: render a plain dark text slide (clean input for moire). Usage: slide "Line one|Line two" out.png [size] [align left|center]
import Foundation
import CoreGraphics
import CoreText
import ImageIO
import UniformTypeIdentifiers
let a = CommandLine.arguments
if a.count < 3 { print("usage: slide \"a|b|c\" out.png [fontsize] [left|center]"); exit(1) }
let lines = a[1].components(separatedBy: "|"); let fs = a.count > 3 ? Double(a[3]) ?? 110 : 110
let center = !(a.count > 4 && a[4] == "left")
let W = 1179, H = 1571
let ctx = CGContext(data: nil, width: W, height: H, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
ctx.setFillColor(CGColor(red: 0.105, green: 0.115, blue: 0.13, alpha: 1)); ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))
let font = CTFontCreateWithName("Courier New Bold" as CFString, fs, nil)
let lh = fs * 1.25; var y = Double(H) / 2 + lh * Double(lines.count) / 2 - lh * 0.8
for l in lines {
    let s = NSAttributedString(string: l, attributes: [NSAttributedString.Key(kCTFontAttributeName as String): font, NSAttributedString.Key(kCTForegroundColorAttributeName as String): CGColor(red: 0.96, green: 0.96, blue: 0.96, alpha: 1)])
    let line = CTLineCreateWithAttributedString(s); let w = CTLineGetTypographicBounds(line, nil, nil, nil)
    ctx.textPosition = CGPoint(x: center ? (Double(W) - w) / 2 : 90, y: y); CTLineDraw(line, ctx); y -= lh
}
let d = CGImageDestinationCreateWithURL(URL(fileURLWithPath: a[2]) as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(d, ctx.makeImage()!, nil); CGImageDestinationFinalize(d)
