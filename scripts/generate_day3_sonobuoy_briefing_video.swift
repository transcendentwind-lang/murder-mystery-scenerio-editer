import Foundation
import CoreGraphics
import CoreText
import ImageIO
import AVFoundation
import CoreMedia
import AudioToolbox
import UniformTypeIdentifiers

// MARK: - Constants & Math Helpers

let W: Double = 1920.0
let H: Double = 1080.0
let FPS: Int32 = 30
let DURATION: Double = 70.0
let TOTAL_FRAMES: Int = Int(DURATION * Double(FPS))
let SAMPLE_RATE: Double = 48_000.0
let TOTAL_AUDIO_FRAMES: Int = Int(DURATION * SAMPLE_RATE)

func clamp(_ x: Double, _ a: Double = 0.0, _ b: Double = 1.0) -> Double {
    return min(max(x, a), b)
}

func progress(_ t: Double, _ t0: Double, _ t1: Double) -> Double {
    guard t1 > t0 else { return t >= t1 ? 1.0 : 0.0 }
    return clamp((t - t0) / (t1 - t0))
}

func easeInOutCubic(_ x: Double) -> Double {
    let t = clamp(x)
    return t < 0.5 ? 4 * t * t * t : 1 - pow(-2 * t + 2, 3) / 2
}

func easeOutCubic(_ x: Double) -> Double {
    let t = clamp(x)
    return 1 - pow(1 - t, 3)
}

func easeOutBack(_ x: Double) -> Double {
    let t = clamp(x)
    let c1 = 1.70158
    let c3 = c1 + 1.0
    return 1 + c3 * pow(t - 1, 3) + c1 * pow(t - 1, 2)
}

func lerp(_ a: Double, _ b: Double, _ t: Double) -> Double {
    return a + (b - a) * t
}

func rgba(_ r: Int, _ g: Int, _ b: Int, _ a: Double = 1.0) -> CGColor {
    return CGColor(
        colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!,
        components: [CGFloat(r) / 255.0, CGFloat(g) / 255.0, CGFloat(b) / 255.0, CGFloat(a)]
    )!
}

func fadeWindow(_ t: Double, inStart: Double, inEnd: Double, outStart: Double, outEnd: Double) -> Double {
    let fin = easeOutCubic(progress(t, inStart, inEnd))
    let fout = 1.0 - easeInOutCubic(progress(t, outStart, outEnd))
    return clamp(fin * fout)
}

// MARK: - Typography & Drawing Primitives

func makeFont(size: Double, bold: Bool) -> CTFont {
    let name = bold ? "HiraginoSans-W6" : "HiraginoSans-W3"
    return CTFontCreateWithName(name as CFString, CGFloat(size), nil)
}

func makeHeavyFont(size: Double) -> CTFont {
    return CTFontCreateWithName("HiraginoSans-W7" as CFString, CGFloat(size), nil)
}

func makeMonoFont(size: Double, bold: Bool = false) -> CTFont {
    let name = bold ? "Menlo-Bold" : "Menlo-Regular"
    return CTFontCreateWithName(name as CFString, CGFloat(size), nil)
}

func measureText(_ text: String, font: CTFont, tracking: Double = 0.0) -> CGSize {
    let attrs: [NSAttributedString.Key: Any] = [
        NSAttributedString.Key(kCTFontAttributeName as String): font,
        NSAttributedString.Key(kCTKernAttributeName as String): NSNumber(value: tracking)
    ]
    let attrStr = NSAttributedString(string: text, attributes: attrs)
    let line = CTLineCreateWithAttributedString(attrStr)
    var ascent: CGFloat = 0
    var descent: CGFloat = 0
    var leading: CGFloat = 0
    let width = CTLineGetTypographicBounds(line, &ascent, &descent, &leading)
    return CGSize(width: width, height: ascent + descent)
}

enum TextAlign {
    case left, center, right
}

func drawText(
    _ ctx: CGContext,
    _ text: String,
    x: Double,
    y: Double,
    font: CTFont,
    color: CGColor,
    align: TextAlign = .left,
    tracking: Double = 0.0,
    strokeColor: CGColor? = nil,
    strokeWidth: Double = 0.0
) {
    let attrs: [NSAttributedString.Key: Any] = [
        NSAttributedString.Key(kCTFontAttributeName as String): font,
        NSAttributedString.Key(kCTForegroundColorAttributeName as String): color,
        NSAttributedString.Key(kCTKernAttributeName as String): NSNumber(value: tracking)
    ]
    let attrStr = NSAttributedString(string: text, attributes: attrs)
    let line = CTLineCreateWithAttributedString(attrStr)
    var ascent: CGFloat = 0
    var descent: CGFloat = 0
    var leading: CGFloat = 0
    let width = Double(CTLineGetTypographicBounds(line, &ascent, &descent, &leading))

    var drawX = x
    if align == .center { drawX = x - width * 0.5 }
    else if align == .right { drawX = x - width }

    let baselineY = y + Double(ascent - descent) * 0.5

    if let sCol = strokeColor, strokeWidth > 0 {
        ctx.saveGState()
        var strokeAttrs = attrs
        strokeAttrs[NSAttributedString.Key(kCTStrokeColorAttributeName as String)] = sCol
        strokeAttrs[NSAttributedString.Key(kCTStrokeWidthAttributeName as String)] = NSNumber(value: strokeWidth)
        let strokeLine = CTLineCreateWithAttributedString(NSAttributedString(string: text, attributes: strokeAttrs))
        ctx.textMatrix = CGAffineTransform(scaleX: 1.0, y: -1.0)
        ctx.textPosition = CGPoint(x: drawX, y: baselineY)
        CTLineDraw(strokeLine, ctx)
        ctx.restoreGState()
    }

    ctx.saveGState()
    ctx.textMatrix = CGAffineTransform(scaleX: 1.0, y: -1.0)
    ctx.textPosition = CGPoint(x: drawX, y: baselineY)
    CTLineDraw(line, ctx)
    ctx.restoreGState()
}

func fillRoundedRect(
    _ ctx: CGContext,
    rect: CGRect,
    radius: Double,
    fill: CGColor,
    stroke: CGColor? = nil,
    lineWidth: Double = 1.5,
    shadowColor: CGColor? = nil,
    shadowBlur: Double = 16.0
) {
    let path = CGPath(roundedRect: rect, cornerWidth: CGFloat(radius), cornerHeight: CGFloat(radius), transform: nil)
    ctx.saveGState()
    if let sh = shadowColor {
        ctx.setShadow(offset: CGSize(width: 0, height: -4), blur: CGFloat(shadowBlur), color: sh)
    }
    ctx.setFillColor(fill)
    ctx.addPath(path)
    ctx.fillPath()
    ctx.restoreGState()

    if let st = stroke {
        ctx.saveGState()
        ctx.setStrokeColor(st)
        ctx.setLineWidth(CGFloat(lineWidth))
        ctx.addPath(path)
        ctx.strokePath()
        ctx.restoreGState()
    }
}

func drawRadialGlow(_ ctx: CGContext, cx: Double, cy: Double, radius: Double, inner: CGColor, outer: CGColor) {
    let space = CGColorSpace(name: CGColorSpace.sRGB)!
    guard let grad = CGGradient(colorsSpace: space, colors: [inner, outer] as CFArray, locations: [0.0, 1.0]) else { return }
    ctx.saveGState()
    ctx.drawRadialGradient(
        grad,
        startCenter: CGPoint(x: cx, y: cy),
        startRadius: 0,
        endCenter: CGPoint(x: cx, y: cy),
        endRadius: CGFloat(radius),
        options: []
    )
    ctx.restoreGState()
}

func drawLinearGradient(_ ctx: CGContext, rect: CGRect, colors: [CGColor], locations: [CGFloat], start: CGPoint, end: CGPoint) {
    let space = CGColorSpace(name: CGColorSpace.sRGB)!
    guard let grad = CGGradient(colorsSpace: space, colors: colors as CFArray, locations: locations) else { return }
    ctx.saveGState()
    ctx.clip(to: rect)
    ctx.drawLinearGradient(grad, start: start, end: end, options: [])
    ctx.restoreGState()
}

func drawDashedLine(_ ctx: CGContext, x1: Double, y1: Double, x2: Double, y2: Double, color: CGColor, width: Double = 2.0, dash: [CGFloat] = [8, 6]) {
    ctx.saveGState()
    ctx.setStrokeColor(color)
    ctx.setLineWidth(CGFloat(width))
    ctx.setLineDash(phase: 0, lengths: dash)
    ctx.move(to: CGPoint(x: x1, y: y1))
    ctx.addLine(to: CGPoint(x: x2, y: y2))
    ctx.strokePath()
    ctx.restoreGState()
}

// MARK: - Reusable Maritime & Tactical Icons

/// Draws an undefined, formless unknown target ("？") with pulsing ambient aura.
/// Intentionally reveals NO body shape, silhouette, or tentacles.
func drawUnknownTarget(_ ctx: CGContext, cx: Double, cy: Double, radius: Double, time: Double, alpha: Double = 1.0, highlightRed: Double = 0.0) {
    guard alpha > 0.005 else { return }
    ctx.saveGState()

    let pulse = 0.5 + 0.5 * sin(time * 3.4)
    let rColor = Int(lerp(90.0, 239.0, highlightRed))
    let gColor = Int(lerp(130.0, 68.0, highlightRed))
    let bColor = Int(lerp(195.0, 92.0, highlightRed))

    // Misty indefinite cloud layers (non-figurative)
    drawRadialGlow(
        ctx, cx: cx, cy: cy, radius: radius * (1.85 + 0.12 * pulse),
        inner: rgba(rColor, gColor, bColor, 0.34 * alpha),
        outer: rgba(rColor, gColor, bColor, 0.0)
    )
    drawRadialGlow(
        ctx, cx: cx - radius * 0.22, cy: cy + radius * 0.08, radius: radius * 1.15,
        inner: rgba(15, 23, 42, 0.72 * alpha),
        outer: rgba(15, 23, 42, 0.0)
    )
    drawRadialGlow(
        ctx, cx: cx + radius * 0.24, cy: cy - radius * 0.06, radius: radius * 1.05,
        inner: rgba(15, 23, 42, 0.65 * alpha),
        outer: rgba(15, 23, 42, 0.0)
    )

    // Soft dashed uncertainty ring
    ctx.setStrokeColor(rgba(rColor + 30 > 255 ? 255 : rColor + 30, min(255, gColor + 40), min(255, bColor + 40), (0.55 + 0.25 * pulse) * alpha))
    ctx.setLineWidth(2.4)
    ctx.setLineDash(phase: CGFloat(-time * 24.0), lengths: [10, 7])
    ctx.addEllipse(in: CGRect(x: cx - radius * 0.92, y: cy - radius * 0.92, width: radius * 1.84, height: radius * 1.84))
    ctx.strokePath()
    ctx.setLineDash(phase: 0, lengths: [])

    // Core hazy disk
    ctx.setFillColor(rgba(10, 20, 38, 0.85 * alpha))
    ctx.addEllipse(in: CGRect(x: cx - radius * 0.62, y: cy - radius * 0.62, width: radius * 1.24, height: radius * 1.24))
    ctx.fillPath()

    // Question mark ("？")
    let qFont = makeHeavyFont(size: radius * 1.02)
    drawText(
        ctx, "？",
        x: cx, y: cy + 2,
        font: qFont,
        color: rgba(255, 255, 255, 0.95 * alpha),
        align: .center,
        strokeColor: rgba(rColor, gColor, bColor, 0.85 * alpha),
        strokeWidth: -2.0
    )

    ctx.restoreGState()
}

/// Top-down Coast Guard large search helicopter with animated rotor blades.
func drawHelicopterTopDown(_ ctx: CGContext, x: Double, y: Double, headingRad: Double, scale: Double, time: Double, rotorSpeed: Double = 22.0, alpha: Double = 1.0) {
    guard alpha > 0.005 else { return }
    ctx.saveGState()
    ctx.translateBy(x: CGFloat(x), y: CGFloat(y))
    ctx.rotate(by: CGFloat(headingRad))
    ctx.scaleBy(x: CGFloat(scale), y: CGFloat(scale))

    // Subtle ground/sea shadow
    drawRadialGlow(ctx, cx: 4, cy: 6, radius: 42, inner: rgba(0, 0, 0, 0.35 * alpha), outer: rgba(0, 0, 0, 0.0))

    // Tail boom (pointing down = +Y, nose = -Y)
    ctx.setFillColor(rgba(226, 232, 240, 0.96 * alpha))
    let tailRect = CGRect(x: -3.5, y: 12, width: 7, height: 28)
    ctx.fill(tailRect)

    // Horizontal stabilizer
    ctx.setFillColor(rgba(249, 115, 22, 0.95 * alpha))
    ctx.fill(CGRect(x: -11, y: 31, width: 22, height: 4.5))

    // Tail rotor blur
    ctx.setStrokeColor(rgba(186, 230, 253, 0.75 * alpha))
    ctx.setLineWidth(2.0)
    ctx.move(to: CGPoint(x: 4, y: 34))
    ctx.addLine(to: CGPoint(x: 4, y: 44))
    ctx.strokePath()

    // Fuselage (white Coast Guard body)
    let bodyPath = CGMutablePath()
    bodyPath.move(to: CGPoint(x: 0, y: -24))
    bodyPath.addCurve(to: CGPoint(x: 11, y: -4), control1: CGPoint(x: 9, y: -22), control2: CGPoint(x: 11, y: -14))
    bodyPath.addLine(to: CGPoint(x: 9.5, y: 14))
    bodyPath.addCurve(to: CGPoint(x: 0, y: 20), control1: CGPoint(x: 8, y: 18), control2: CGPoint(x: 4, y: 20))
    bodyPath.addCurve(to: CGPoint(x: -9.5, y: 14), control1: CGPoint(x: -4, y: 20), control2: CGPoint(x: -8, y: 18))
    bodyPath.addLine(to: CGPoint(x: -11, y: -4))
    bodyPath.addCurve(to: CGPoint(x: 0, y: -24), control1: CGPoint(x: -11, y: -14), control2: CGPoint(x: -9, y: -22))
    bodyPath.closeSubpath()

    ctx.setFillColor(rgba(248, 250, 252, 0.98 * alpha))
    ctx.addPath(bodyPath)
    ctx.fillPath()

    ctx.setStrokeColor(rgba(56, 189, 248, 0.85 * alpha))
    ctx.setLineWidth(1.5)
    ctx.addPath(bodyPath)
    ctx.strokePath()

    // Coast Guard orange accent stripe
    ctx.setFillColor(rgba(234, 88, 12, 0.92 * alpha))
    ctx.fill(CGRect(x: -9.5, y: 2, width: 19, height: 5.5))

    // Cockpit windshield
    let glassPath = CGMutablePath()
    glassPath.move(to: CGPoint(x: 0, y: -20))
    glassPath.addCurve(to: CGPoint(x: 7.5, y: -9), control1: CGPoint(x: 6, y: -19), control2: CGPoint(x: 7.5, y: -14))
    glassPath.addLine(to: CGPoint(x: -7.5, y: -9))
    glassPath.addCurve(to: CGPoint(x: 0, y: -20), control1: CGPoint(x: -7.5, y: -14), control2: CGPoint(x: -6, y: -19))
    glassPath.closeSubpath()
    ctx.setFillColor(rgba(14, 165, 233, 0.85 * alpha))
    ctx.addPath(glassPath)
    ctx.fillPath()

    // Rotor wash disk
    ctx.setStrokeColor(rgba(186, 230, 253, 0.25 * alpha))
    ctx.setLineWidth(1.5)
    ctx.addEllipse(in: CGRect(x: -32, y: -34, width: 64, height: 64))
    ctx.strokePath()

    // 4-blade spinning main rotor
    let angle = time * rotorSpeed
    ctx.saveGState()
    ctx.translateBy(x: 0, y: -2)
    ctx.rotate(by: CGFloat(angle))
    ctx.setStrokeColor(rgba(224, 242, 254, 0.88 * alpha))
    ctx.setLineWidth(3.0)
    ctx.setLineCap(.round)
    for k in 0..<4 {
        let a = Double(k) * Double.pi * 0.5
        ctx.move(to: CGPoint(x: 0, y: 0))
        ctx.addLine(to: CGPoint(x: cos(a) * 32.0, y: sin(a) * 32.0))
    }
    ctx.strokePath()
    ctx.setFillColor(rgba(56, 189, 248, 1.0 * alpha))
    ctx.addEllipse(in: CGRect(x: -3.5, y: -3.5, width: 7, height: 7))
    ctx.fillPath()
    ctx.restoreGState()

    ctx.restoreGState()
}

/// Side-view Coast Guard helicopter for Act 3 cross-section.
func drawHelicopterSideView(_ ctx: CGContext, x: Double, y: Double, scale: Double, time: Double, alpha: Double = 1.0) {
    guard alpha > 0.005 else { return }
    ctx.saveGState()
    ctx.translateBy(x: CGFloat(x), y: CGFloat(y))
    ctx.scaleBy(x: CGFloat(scale), y: CGFloat(scale))

    // Tail boom (pointing left)
    let tailPath = CGMutablePath()
    tailPath.move(to: CGPoint(x: -24, y: -4))
    tailPath.addLine(to: CGPoint(x: -86, y: -12))
    tailPath.addLine(to: CGPoint(x: -94, y: -32))
    tailPath.addLine(to: CGPoint(x: -82, y: -32))
    tailPath.addLine(to: CGPoint(x: -74, y: -15))
    tailPath.addLine(to: CGPoint(x: -24, y: 10))
    tailPath.closeSubpath()
    ctx.setFillColor(rgba(241, 245, 249, 0.96 * alpha))
    ctx.addPath(tailPath)
    ctx.fillPath()

    // Tail orange tip
    ctx.setFillColor(rgba(234, 88, 12, 0.95 * alpha))
    ctx.fill(CGRect(x: -92, y: -31, width: 10, height: 10))

    // Tail rotor circle
    ctx.setStrokeColor(rgba(186, 230, 253, 0.7 * alpha))
    ctx.setLineWidth(2.0)
    ctx.addEllipse(in: CGRect(x: -97, y: -30, width: 16, height: 16))
    ctx.strokePath()

    // Landing skids / gear
    ctx.setStrokeColor(rgba(148, 163, 184, 0.9 * alpha))
    ctx.setLineWidth(3.0)
    ctx.move(to: CGPoint(x: -20, y: 18)); ctx.addLine(to: CGPoint(x: -24, y: 27))
    ctx.move(to: CGPoint(x: 20, y: 18)); ctx.addLine(to: CGPoint(x: 24, y: 27))
    ctx.move(to: CGPoint(x: -36, y: 27)); ctx.addLine(to: CGPoint(x: 38, y: 27))
    ctx.strokePath()

    // Main fuselage (facing right)
    let body = CGMutablePath()
    body.move(to: CGPoint(x: -32, y: -10))
    body.addLine(to: CGPoint(x: 24, y: -12))
    body.addCurve(to: CGPoint(x: 56, y: 6), control1: CGPoint(x: 42, y: -10), control2: CGPoint(x: 56, y: -2))
    body.addCurve(to: CGPoint(x: 32, y: 19), control1: CGPoint(x: 56, y: 16), control2: CGPoint(x: 44, y: 19))
    body.addLine(to: CGPoint(x: -26, y: 19))
    body.addCurve(to: CGPoint(x: -36, y: 4), control1: CGPoint(x: -34, y: 18), control2: CGPoint(x: -36, y: 12))
    body.closeSubpath()
    ctx.setFillColor(rgba(248, 250, 252, 0.98 * alpha))
    ctx.addPath(body)
    ctx.fillPath()
    ctx.setStrokeColor(rgba(56, 189, 248, 0.75 * alpha))
    ctx.setLineWidth(1.5)
    ctx.addPath(body)
    ctx.strokePath()

    // Coast Guard blue/orange stripe along side
    ctx.setFillColor(rgba(2, 132, 199, 0.9 * alpha))
    ctx.fill(CGRect(x: -28, y: 7, width: 66, height: 5))
    ctx.setFillColor(rgba(234, 88, 12, 0.95 * alpha))
    ctx.fill(CGRect(x: -18, y: 3, width: 14, height: 9))

    // Cockpit window
    let win = CGMutablePath()
    win.move(to: CGPoint(x: 22, y: -8))
    win.addCurve(to: CGPoint(x: 48, y: 4), control1: CGPoint(x: 36, y: -7), control2: CGPoint(x: 46, y: -2))
    win.addLine(to: CGPoint(x: 22, y: 4))
    win.closeSubpath()
    ctx.setFillColor(rgba(14, 165, 233, 0.88 * alpha))
    ctx.addPath(win)
    ctx.fillPath()

    // Cabin windows
    ctx.setFillColor(rgba(125, 211, 252, 0.8 * alpha))
    ctx.fill(CGRect(x: 4, y: -5, width: 12, height: 8))
    ctx.fill(CGRect(x: -12, y: -5, width: 12, height: 8))

    // Rotor mast & spinning blades (animated width oscillation for 3D spin illusion)
    ctx.setFillColor(rgba(100, 116, 139, 0.95 * alpha))
    ctx.fill(CGRect(x: -5, y: -24, width: 10, height: 13))

    let bladeSpan = 76.0 + 18.0 * sin(time * 38.0)
    let bladeSpan2 = 76.0 + 18.0 * cos(time * 38.0)
    ctx.setStrokeColor(rgba(224, 242, 254, 0.9 * alpha))
    ctx.setLineWidth(3.5)
    ctx.setLineCap(.round)
    ctx.move(to: CGPoint(x: -bladeSpan, y: -24))
    ctx.addLine(to: CGPoint(x: bladeSpan, y: -24))
    ctx.strokePath()

    ctx.setStrokeColor(rgba(125, 211, 252, 0.45 * alpha))
    ctx.setLineWidth(2.0)
    ctx.move(to: CGPoint(x: -bladeSpan2 * 0.85, y: -26))
    ctx.addLine(to: CGPoint(x: bladeSpan2 * 0.85, y: -22))
    ctx.strokePath()

    ctx.restoreGState()
}

/// Top-down patrol vessel PLH-31 "Akitsushima" with helideck "H" and gentle wake.
func drawAkitsushimaVessel(_ ctx: CGContext, x: Double, y: Double, scale: Double, time: Double, alpha: Double = 1.0, highlightDeck: Double = 0.0) {
    guard alpha > 0.005 else { return }
    ctx.saveGState()
    ctx.translateBy(x: CGFloat(x), y: CGFloat(y))
    ctx.scaleBy(x: CGFloat(scale), y: CGFloat(scale))

    // Gentle ocean wake ripples around hull
    let wakePulse = (time * 0.7).truncatingRemainder(dividingBy: 1.0)
    ctx.setStrokeColor(rgba(56, 189, 248, (1.0 - wakePulse) * 0.35 * alpha))
    ctx.setLineWidth(2.0)
    ctx.addEllipse(in: CGRect(x: -110 - wakePulse * 24, y: -38 - wakePulse * 14, width: 220 + wakePulse * 48, height: 76 + wakePulse * 28))
    ctx.strokePath()

    // Hull shape (bow pointing right +X, stern helideck on left -X)
    let hull = CGMutablePath()
    hull.move(to: CGPoint(x: 92, y: 0))
    hull.addCurve(to: CGPoint(x: 35, y: -23), control1: CGPoint(x: 78, y: -15), control2: CGPoint(x: 58, y: -23))
    hull.addLine(to: CGPoint(x: -82, y: -22))
    hull.addLine(to: CGPoint(x: -90, y: -16))
    hull.addLine(to: CGPoint(x: -90, y: 16))
    hull.addLine(to: CGPoint(x: -82, y: 22))
    hull.addLine(to: CGPoint(x: 35, y: 23))
    hull.addCurve(to: CGPoint(x: 92, y: 0), control1: CGPoint(x: 58, y: 23), control2: CGPoint(x: 78, y: 15))
    hull.closeSubpath()

    // Outer white hull (Japan Coast Guard white vessel)
    ctx.setFillColor(rgba(226, 232, 240, 0.95 * alpha))
    ctx.addPath(hull)
    ctx.fillPath()
    ctx.setStrokeColor(rgba(56, 189, 248, 0.9 * alpha))
    ctx.setLineWidth(2.2)
    ctx.addPath(hull)
    ctx.strokePath()

    // Inner deck dark slate
    ctx.setFillColor(rgba(30, 41, 59, 0.92 * alpha))
    ctx.fill(CGRect(x: -84, y: -18, width: 122, height: 36))

    // Superstructure & bridge (forward-midship)
    fillRoundedRect(ctx, rect: CGRect(x: -14, y: -15, width: 52, height: 30), radius: 5, fill: rgba(248, 250, 252, 0.96 * alpha), stroke: rgba(14, 165, 233, 0.8 * alpha), lineWidth: 1.5)
    // Bridge glass
    ctx.setFillColor(rgba(14, 165, 233, 0.85 * alpha))
    ctx.fill(CGRect(x: 24, y: -11, width: 8, height: 22))
    // JCG Blue S-mark stripe on bow deck
    ctx.setFillColor(rgba(2, 132, 199, 0.95 * alpha))
    ctx.fill(CGRect(x: 44, y: -10, width: 14, height: 20))

    // Stern Helideck ("H" pad centered at x = -52, y = 0)
    let deckGlow = 0.25 + 0.55 * highlightDeck
    drawRadialGlow(ctx, cx: -52, cy: 0, radius: 28, inner: rgba(52, 211, 153, deckGlow * alpha), outer: rgba(52, 211, 153, 0.0))

    ctx.setFillColor(rgba(15, 23, 42, 0.95 * alpha))
    ctx.fill(CGRect(x: -82, y: -17, width: 60, height: 34))

    ctx.setStrokeColor(highlightDeck > 0.1 ? rgba(52, 211, 153, 0.95 * alpha) : rgba(250, 204, 21, 0.9 * alpha))
    ctx.setLineWidth(2.2)
    ctx.addEllipse(in: CGRect(x: -66, y: -14, width: 28, height: 28))
    ctx.strokePath()

    drawText(ctx, "H", x: -52, y: 0.5, font: makeHeavyFont(size: 17), color: rgba(255, 255, 255, 0.95 * alpha), align: .center)

    ctx.restoreGState()
}

/// Cylindrical sonobuoy floating on surface + deployed underwater acoustic sensor.
func drawSonobuoyCrossSection(_ ctx: CGContext, x: Double, surfaceY: Double, deployProgress: Double, time: Double, alpha: Double = 1.0, transmitPulse: Double = 0.0) {
    guard alpha > 0.005 else { return }
    let bob = sin(time * 3.8) * 3.0
    let buoyY = surfaceY + bob
    let cableDepth = lerp(0.0, 145.0, easeOutCubic(deployProgress))
    let sensorY = buoyY + 24.0 + cableDepth

    ctx.saveGState()

    // Radio transmit rings from top antenna
    if transmitPulse > 0.01 {
        let antY = buoyY - 46.0
        for k in 0..<3 {
            let phase = (time * 1.9 + Double(k) * 0.33).truncatingRemainder(dividingBy: 1.0)
            let r = 12.0 + phase * 82.0
            let a = (1.0 - phase) * 0.85 * transmitPulse * alpha
            ctx.setStrokeColor(rgba(56, 189, 248, a))
            ctx.setLineWidth(2.8)
            ctx.addArc(center: CGPoint(x: x, y: antY), radius: CGFloat(r), startAngle: CGFloat(-Double.pi * 0.88), endAngle: CGFloat(-Double.pi * 0.12), clockwise: false)
            ctx.strokePath()
        }
    }

    // Antenna mast
    ctx.setStrokeColor(rgba(226, 232, 240, 0.95 * alpha))
    ctx.setLineWidth(3.0)
    ctx.move(to: CGPoint(x: x, y: buoyY - 22))
    ctx.addLine(to: CGPoint(x: x, y: buoyY - 48))
    ctx.strokePath()

    // Blinking beacon tip
    let blink = 0.55 + 0.45 * sin(time * 8.0)
    drawRadialGlow(ctx, cx: x, cy: buoyY - 49, radius: 14, inner: rgba(248, 113, 113, blink * alpha), outer: rgba(248, 113, 113, 0.0))
    ctx.setFillColor(rgba(254, 202, 202, alpha))
    ctx.addEllipse(in: CGRect(x: x - 4, y: buoyY - 53, width: 8, height: 8))
    ctx.fillPath()

    // Surface float collar
    fillRoundedRect(ctx, rect: CGRect(x: x - 20, y: buoyY - 8, width: 40, height: 15), radius: 6, fill: rgba(249, 115, 22, 0.96 * alpha), stroke: rgba(254, 215, 170, 0.9 * alpha), lineWidth: 1.5)

    // Main cylindrical body
    fillRoundedRect(ctx, rect: CGRect(x: x - 11, y: buoyY - 24, width: 22, height: 48), radius: 5, fill: rgba(250, 204, 21, 0.96 * alpha), stroke: rgba(255, 255, 255, 0.85 * alpha), lineWidth: 1.5)
    ctx.setFillColor(rgba(15, 23, 42, 0.85 * alpha))
    ctx.fill(CGRect(x: x - 10, y: buoyY - 4, width: 20, height: 8))

    // Underwater tether cable & transducer pod
    if cableDepth > 1.0 {
        ctx.setStrokeColor(rgba(148, 163, 184, 0.88 * alpha))
        ctx.setLineWidth(2.6)
        ctx.move(to: CGPoint(x: x, y: buoyY + 24))
        ctx.addLine(to: CGPoint(x: x, y: sensorY))
        ctx.strokePath()

        // Acoustic transducer pod
        drawRadialGlow(ctx, cx: x, cy: sensorY, radius: 24, inner: rgba(56, 189, 248, 0.5 * alpha), outer: rgba(56, 189, 248, 0.0))
        fillRoundedRect(ctx, rect: CGRect(x: x - 12, y: sensorY - 12, width: 24, height: 24), radius: 6, fill: rgba(14, 165, 233, 0.96 * alpha), stroke: rgba(224, 242, 254, 0.95 * alpha), lineWidth: 1.8)
        ctx.setFillColor(rgba(255, 255, 255, 0.95 * alpha))
        ctx.addEllipse(in: CGRect(x: x - 4, y: sensorY - 4, width: 8, height: 8))
        ctx.fillPath()
    }

    ctx.restoreGState()
}

// MARK: - Shared Background & HUD Chrome

func drawTacticalBackdrop(_ ctx: CGContext, time: Double, gridAlpha: Double = 0.25) {
    drawLinearGradient(
        ctx,
        rect: CGRect(x: 0, y: 0, width: W, height: H),
        colors: [rgba(4, 12, 26, 1.0), rgba(7, 22, 42, 1.0), rgba(3, 10, 22, 1.0)],
        locations: [0.0, 0.5, 1.0],
        start: CGPoint(x: 0, y: 0),
        end: CGPoint(x: 0, y: H)
    )

    if gridAlpha > 0.005 {
        ctx.saveGState()
        ctx.setStrokeColor(rgba(56, 189, 248, 0.14 * gridAlpha))
        ctx.setLineWidth(1.0)
        var gx = 80.0
        while gx < W {
            ctx.move(to: CGPoint(x: gx, y: 0))
            ctx.addLine(to: CGPoint(x: gx, y: H))
            gx += 80.0
        }
        var gy = 80.0
        while gy < H {
            ctx.move(to: CGPoint(x: 0, y: gy))
            ctx.addLine(to: CGPoint(x: W, y: gy))
            gy += 80.0
        }
        ctx.strokePath()
        ctx.restoreGState()
    }

    // Soft vignette
    drawRadialGlow(ctx, cx: W * 0.5, cy: H * 0.5, radius: 1180, inner: rgba(14, 165, 233, 0.05), outer: rgba(2, 6, 16, 0.55))
}

func drawTopStatusHeader(_ ctx: CGContext, sectionTag: String, sectionTitle: String, alpha: Double) {
    guard alpha > 0.005 else { return }
    ctx.saveGState()
    // Subtle dark header strip
    ctx.setFillColor(rgba(5, 13, 27, 0.88 * alpha))
    ctx.fill(CGRect(x: 0, y: 0, width: W, height: 74))
    ctx.setStrokeColor(rgba(14, 165, 233, 0.45 * alpha))
    ctx.setLineWidth(1.5)
    ctx.move(to: CGPoint(x: 0, y: 74))
    ctx.addLine(to: CGPoint(x: W, y: 74))
    ctx.strokePath()

    // Left badge (dynamically sized so longer Japanese tags never overflow)
    let tagFont = makeFont(size: 19, bold: true)
    let tagW = max(210.0, Double(measureText(sectionTag, font: tagFont, tracking: 1.0).width) + 42.0)
    fillRoundedRect(
        ctx,
        rect: CGRect(x: 42, y: 18, width: tagW, height: 38),
        radius: 8,
        fill: rgba(12, 74, 110, 0.85 * alpha),
        stroke: rgba(56, 189, 248, 0.8 * alpha),
        lineWidth: 1.5
    )
    drawText(ctx, sectionTag, x: 42 + tagW * 0.5, y: 37, font: tagFont, color: rgba(224, 242, 254, alpha), align: .center, tracking: 1.0)

    // Section title
    drawText(ctx, sectionTitle, x: 42 + tagW + 24, y: 37, font: makeFont(size: 25, bold: true), color: rgba(248, 250, 252, alpha), align: .left)

    // Right identifier
    drawText(ctx, "DAY 3 BRIEFING  |  海上保安庁・合同対策本部", x: W - 44, y: 37, font: makeFont(size: 17, bold: false), color: rgba(148, 163, 184, 0.9 * alpha), align: .right)
    ctx.restoreGState()
}

func drawBottomCaption(_ ctx: CGContext, text: String, alpha: Double, accentColor: CGColor = rgba(56, 189, 248, 0.85)) {
    guard alpha > 0.005, !text.isEmpty else { return }
    ctx.saveGState()
    let font = makeFont(size: 33, bold: true)
    let sz = measureText(text, font: font, tracking: 0.6)
    let boxW = min(W - 96, max(720, Double(sz.width) + 96))
    let boxH = 74.0
    let boxX = (W - boxW) * 0.5
    let boxY = H - 104.0

    fillRoundedRect(
        ctx,
        rect: CGRect(x: boxX, y: boxY, width: boxW, height: boxH),
        radius: 16,
        fill: rgba(4, 11, 24, 0.90 * alpha),
        stroke: accentColor.copy(alpha: CGFloat(0.75 * alpha)),
        lineWidth: 2.0,
        shadowColor: rgba(0, 0, 0, 0.55 * alpha),
        shadowBlur: 18
    )

    // Small glowing left accent bar inside caption box
    fillRoundedRect(
        ctx,
        rect: CGRect(x: boxX + 16, y: boxY + 18, width: 6, height: boxH - 36),
        radius: 3,
        fill: accentColor.copy(alpha: CGFloat(alpha)) ?? rgba(56, 189, 248, alpha)
    )

    drawText(
        ctx, text,
        x: W * 0.5 + 4, y: boxY + boxH * 0.5,
        font: font,
        color: rgba(248, 250, 252, alpha),
        align: .center,
        tracking: 0.6
    )
    ctx.restoreGState()
}

// MARK: - ACT 1 (0.0s – 8.0s): Intro & Large Mission Overview (No Regional Map)

func drawAct1(_ ctx: CGContext, time: Double, alpha: Double) {
    guard alpha > 0.005 else { return }
    ctx.saveGState()

    // Subtle deep-sea radar rings behind left title column for maritime atmosphere
    let radarCX = 385.0
    let radarCY = 460.0
    for r in [150.0, 270.0, 390.0] {
        ctx.setStrokeColor(rgba(56, 189, 248, 0.11 * alpha))
        ctx.setLineWidth(1.4)
        ctx.addEllipse(in: CGRect(x: radarCX - r, y: radarCY - r, width: r * 2, height: r * 2))
        ctx.strokePath()
    }
    let pulseP = (time * 0.42).truncatingRemainder(dividingBy: 1.0)
    let pulseR = 60.0 + pulseP * 360.0
    ctx.setStrokeColor(rgba(56, 189, 248, (1.0 - pulseP) * 0.25 * alpha))
    ctx.setLineWidth(2.4)
    ctx.addEllipse(in: CGRect(x: radarCX - pulseR, y: radarCY - pulseR, width: pulseR * 2, height: pulseR * 2))
    ctx.strokePath()

    // Left Hero Title Column (x: 72..780) — Bigger & bolder!
    let titleP = easeOutCubic(progress(time, 0.2, 1.2))
    let slideX = lerp(-36.0, 0.0, titleP)

    fillRoundedRect(
        ctx,
        rect: CGRect(x: 72 + slideX, y: 210, width: 410, height: 58),
        radius: 12,
        fill: rgba(12, 74, 110, 0.88 * alpha * titleP),
        stroke: rgba(56, 189, 248, 0.95 * alpha * titleP),
        lineWidth: 2.2
    )
    drawText(ctx, "DAY 3  作戦ブリーフィング", x: 277 + slideX, y: 239, font: makeFont(size: 27, bold: true), color: rgba(224, 242, 254, alpha * titleP), align: .center, tracking: 1.4)

    drawText(ctx, "鳥島沖", x: 74 + slideX, y: 360, font: makeHeavyFont(size: 96), color: rgba(255, 255, 255, alpha * titleP), tracking: 3.0)
    drawText(ctx, "洋上ソナー", x: 74 + slideX, y: 472, font: makeHeavyFont(size: 82), color: rgba(56, 189, 248, alpha * titleP), tracking: 2.0)
    drawText(ctx, "索敵作戦", x: 74 + slideX, y: 568, font: makeHeavyFont(size: 82), color: rgba(125, 211, 252, alpha * titleP), tracking: 2.0)

    // Accent bar
    ctx.setFillColor(rgba(14, 165, 233, 0.92 * alpha * titleP))
    ctx.fill(CGRect(x: 76 + slideX, y: 636, width: 320, height: 6))

    drawText(ctx, "海上保安庁・関係機関 合同対策本部", x: 76 + slideX, y: 682, font: makeFont(size: 26, bold: true), color: rgba(186, 230, 253, 0.9 * alpha * titleP))

    // Unknown target subtle indicator below agency name
    let unkP = easeOutCubic(progress(time, 0.8, 1.8))
    fillRoundedRect(
        ctx,
        rect: CGRect(x: 74 + slideX, y: 734, width: 570, height: 74),
        radius: 14,
        fill: rgba(15, 23, 42, 0.86 * alpha * unkP),
        stroke: rgba(148, 163, 184, 0.55 * alpha * unkP),
        lineWidth: 1.6
    )
    drawUnknownTarget(ctx, cx: 118 + slideX, cy: 771, radius: 24, time: time, alpha: alpha * unkP, highlightRed: 0.35)
    drawText(ctx, "捜索対象：未確認巨大生物（姿・形状は不明）", x: 158 + slideX, y: 771, font: makeFont(size: 22, bold: true), color: rgba(241, 245, 249, alpha * unkP))

    // Right Side: LARGE Prominent "本日の索敵ミッション概要" Card (x: 808..1852, y: 114..884)
    let cardP = easeOutCubic(progress(time, 0.7, 1.7))
    fillRoundedRect(
        ctx,
        rect: CGRect(x: 808, y: 114, width: 1044, height: 770),
        radius: 22,
        fill: rgba(7, 21, 42, 0.95 * alpha * cardP),
        stroke: rgba(56, 189, 248, 0.65 * alpha * cardP),
        lineWidth: 2.4,
        shadowColor: rgba(0, 0, 0, 0.45 * alpha * cardP),
        shadowBlur: 24
    )

    // Header strip inside right card
    fillRoundedRect(
        ctx,
        rect: CGRect(x: 848, y: 152, width: 964, height: 70),
        radius: 14,
        fill: rgba(12, 74, 110, 0.62 * alpha * cardP),
        stroke: rgba(56, 189, 248, 0.6 * alpha * cardP),
        lineWidth: 1.6
    )
    drawText(ctx, "本日の索敵ミッション概要", x: 1330, y: 187, font: makeHeavyFont(size: 38), color: rgba(224, 242, 254, alpha * cardP), align: .center, tracking: 2.0)

    let items: [(String, String, String, Double)] = [
        ("01", "大型巡視船「あきつしま」で洋上給油", "給油を受けたヘリコプターで鳥島沖の上空へ展開する", 1.2),
        ("02", "ソノブイ計3基を「1基ずつ順番に」投下", "一括ではなく、結果を見ながら次の投下地点を決める", 2.2),
        ("03", "アクティブソナーの反響で位置を特定", "正体不明の巨大生物が潜む場所を海図上で突き止める", 3.2)
    ]
    for (idx, item) in items.enumerated() {
        let ip = easeOutCubic(progress(time, item.3, item.3 + 0.75))
        let rowY = 256.0 + Double(idx) * 200.0
        fillRoundedRect(
            ctx,
            rect: CGRect(x: 848, y: rowY, width: 964, height: 174),
            radius: 16,
            fill: rgba(12, 30, 56, 0.90 * alpha * ip),
            stroke: rgba(56, 189, 248, 0.42 * alpha * ip),
            lineWidth: 1.8
        )
        // Large numbered badge
        fillRoundedRect(
            ctx,
            rect: CGRect(x: 878, y: rowY + 47, width: 82, height: 80),
            radius: 14,
            fill: rgba(2, 132, 199, 0.45 * alpha * ip),
            stroke: rgba(56, 189, 248, 0.92 * alpha * ip),
            lineWidth: 2.2
        )
        drawText(ctx, item.0, x: 919, y: rowY + 87, font: makeMonoFont(size: 34, bold: true), color: rgba(255, 255, 255, alpha * ip), align: .center)

        // Large readable 2-line mission text
        drawText(ctx, item.1, x: 990, y: rowY + 62, font: makeHeavyFont(size: 35), color: rgba(255, 255, 255, alpha * ip))
        drawText(ctx, item.2, x: 990, y: rowY + 118, font: makeFont(size: 25, bold: false), color: rgba(186, 230, 253, alpha * ip))
    }

    drawBottomCaption(ctx, text: "深海に潜む「正体不明の巨大生物」の現在位置を特定せよ", alpha: alpha * easeOutCubic(progress(time, 0.6, 1.4)))
    ctx.restoreGState()
}

// MARK: - ACT 2 (8.0s – 19.0s): At-Sea Refueling on "Akitsushima" & Helicopter Patrol

func drawAct2(_ ctx: CGContext, time: Double, alpha: Double) {
    guard alpha > 0.005 else { return }
    let t = time - 8.0 // 0.0 .. 11.0
    ctx.saveGState()

    drawTopStatusHeader(ctx, sectionTag: "STEP 1  展開と給油", sectionTitle: "大型巡視船「あきつしま」での洋上給油とヘリ展開", alpha: alpha)

    // Left Sea Chart Area (x: 56..1265, y: 102..940)
    let mapRect = CGRect(x: 56, y: 102, width: 1210, height: 838)
    fillRoundedRect(ctx, rect: mapRect, radius: 18, fill: rgba(6, 18, 36, 0.95 * alpha), stroke: rgba(14, 165, 233, 0.55 * alpha), lineWidth: 2.0)

    ctx.saveGState()
    ctx.clip(to: mapRect)

    // Faint sea grid
    ctx.setStrokeColor(rgba(56, 189, 248, 0.14 * alpha))
    ctx.setLineWidth(1.0)
    for i in 1..<12 {
        let gx = 56.0 + Double(i) * (1210.0 / 12.0)
        ctx.move(to: CGPoint(x: gx, y: 102)); ctx.addLine(to: CGPoint(x: gx, y: 940))
    }
    for j in 1..<8 {
        let gy = 102.0 + Double(j) * (838.0 / 8.0)
        ctx.move(to: CGPoint(x: 56, y: gy)); ctx.addLine(to: CGPoint(x: 1266, y: gy))
    }
    ctx.strokePath()

    // Key map coordinates inside Act 2 viewport:
    // Chichijima (South-East bottom): (980, 845)
    // Akitsushima (South-West refueling relay): (375, 650)
    // Torishima Offshore Operational Zone (North): rect (420..1120, 155..470)
    let chichiPos = CGPoint(x: 1005, y: 848)
    let akitPos = CGPoint(x: 385, y: 645)
    let deckPos = CGPoint(x: Double(akitPos.x) - 52.0 * 1.15, y: Double(akitPos.y)) // Matches Akitsushima stern helideck

    // Torishima Offshore operational zone highlight
    let opBox = CGRect(x: 470, y: 145, width: 720, height: 340)
    let opGlow = 0.12 + 0.16 * easeOutCubic(progress(t, 6.8, 8.2))
    fillRoundedRect(ctx, rect: opBox, radius: 14, fill: rgba(14, 165, 233, opGlow * alpha), stroke: rgba(56, 189, 248, 0.72 * alpha), lineWidth: 2.2)

    // Faint 6x6 sector sub-lines inside operational zone (appearing as heli deploys)
    let subGridAlpha = easeOutCubic(progress(t, 6.6, 8.0)) * 0.45 * alpha
    if subGridAlpha > 0.01 {
        ctx.setStrokeColor(rgba(56, 189, 248, subGridAlpha))
        ctx.setLineWidth(1.0)
        ctx.setLineDash(phase: 0, lengths: [5, 5])
        for c in 1..<6 {
            let sx = Double(opBox.minX) + Double(c) * (Double(opBox.width) / 6.0)
            ctx.move(to: CGPoint(x: sx, y: Double(opBox.minY))); ctx.addLine(to: CGPoint(x: sx, y: Double(opBox.maxY)))
        }
        for r in 1..<6 {
            let sy = Double(opBox.minY) + Double(r) * (Double(opBox.height) / 6.0)
            ctx.move(to: CGPoint(x: Double(opBox.minX), y: sy)); ctx.addLine(to: CGPoint(x: Double(opBox.maxX), y: sy))
        }
        ctx.strokePath()
        ctx.setLineDash(phase: 0, lengths: [])
    }

    drawText(ctx, "鳥島沖 作戦海域（36セクター）", x: 500, y: 178, font: makeFont(size: 24, bold: true), color: rgba(186, 230, 253, alpha))

    // Torishima volcano & unknown area pulse inside operational zone
    drawRadialGlow(ctx, cx: 1015, cy: 385, radius: 75, inner: rgba(239, 68, 68, 0.45 * alpha), outer: rgba(239, 68, 68, 0.0))
    ctx.setFillColor(rgba(244, 63, 94, 0.95 * alpha))
    ctx.addEllipse(in: CGRect(x: 1007, y: 377, width: 16, height: 16))
    ctx.fillPath()
    drawText(ctx, "鳥島沖 海底カルデラ", x: 1015, y: 416, font: makeFont(size: 18, bold: true), color: rgba(254, 202, 202, alpha), align: .center)

    // Unknown presence indicator somewhere in the wide sea
    drawUnknownTarget(ctx, cx: 785, cy: 295, radius: 42, time: time, alpha: alpha * 0.72, highlightRed: 0.1)

    // Direct route from Chichijima -> Torishima showing range limit (t = 0.0 .. 3.5)
    let limitVis = fadeWindow(t, inStart: 0.2, inEnd: 0.9, outStart: 3.1, outEnd: 3.9)
    if limitVis > 0.01 {
        drawDashedLine(ctx, x1: Double(chichiPos.x), y1: Double(chichiPos.y), x2: 880, y2: 390, color: rgba(248, 113, 113, 0.75 * limitVis * alpha), width: 3.0, dash: [10, 8])
        // Red X midway showing cannot reach directly
        let rx = 928.0
        let ry = 556.0
        fillRoundedRect(ctx, rect: CGRect(x: rx - 150, y: ry - 26, width: 300, height: 52), radius: 10, fill: rgba(69, 10, 10, 0.92 * limitVis * alpha), stroke: rgba(248, 113, 113, 0.9 * limitVis * alpha), lineWidth: 1.8)
        drawText(ctx, "× 直行すると航続距離が不足", x: rx, y: ry, font: makeFont(size: 20, bold: true), color: rgba(254, 202, 202, limitVis * alpha), align: .center)
    }

    // Leg 1 path: Chichijima -> Akitsushima
    let leg1P = easeInOutCubic(progress(t, 0.5, 3.4))
    if leg1P > 0.01 {
        let lx = lerp(Double(chichiPos.x), Double(deckPos.x), leg1P)
        let ly = lerp(Double(chichiPos.y), Double(deckPos.y), leg1P)
        drawDashedLine(ctx, x1: Double(chichiPos.x), y1: Double(chichiPos.y), x2: lx, y2: ly, color: rgba(56, 189, 248, 0.85 * alpha), width: 3.5, dash: [10, 7])
    }

    // Chichijima base marker
    ctx.setFillColor(rgba(34, 197, 94, 0.95 * alpha))
    ctx.addEllipse(in: CGRect(x: Double(chichiPos.x) - 10, y: Double(chichiPos.y) - 10, width: 20, height: 20))
    ctx.fillPath()
    drawText(ctx, "小笠原・父島基地", x: Double(chichiPos.x) - 18, y: Double(chichiPos.y) + 4, font: makeFont(size: 22, bold: true), color: rgba(241, 245, 249, alpha), align: .right)
    drawText(ctx, "現地メンバー4名 離陸", x: Double(chichiPos.x) - 18, y: Double(chichiPos.y) + 30, font: makeFont(size: 16, bold: false), color: rgba(134, 239, 172, alpha), align: .right)

    // Patrol vessel PLH-31 "Akitsushima"
    let refuelActive = fadeWindow(t, inStart: 3.4, inEnd: 3.9, outStart: 6.3, outEnd: 6.9)
    drawAkitsushimaVessel(ctx, x: Double(akitPos.x), y: Double(akitPos.y), scale: 1.15, time: time, alpha: alpha, highlightDeck: refuelActive)

    fillRoundedRect(ctx, rect: CGRect(x: 130, y: 705, width: 470, height: 82), radius: 12, fill: rgba(8, 36, 62, 0.92 * alpha), stroke: rgba(56, 189, 248, 0.8 * alpha), lineWidth: 1.8)
    drawText(ctx, "海上保安庁 大型巡視船「あきつしま」", x: 152, y: 733, font: makeFont(size: 22, bold: true), color: rgba(125, 211, 252, alpha))
    drawText(ctx, "ヘリコプター洋上給油 中継拠点（PLH-31）", x: 152, y: 763, font: makeFont(size: 17, bold: false), color: rgba(224, 242, 254, alpha))

    // Refueling visual ring on deck (t = 3.6 .. 6.6)
    if refuelActive > 0.01 {
        let rp = easeInOutCubic(progress(t, 3.6, 6.2))
        let ringR = 54.0
        ctx.setStrokeColor(rgba(16, 185, 129, 0.35 * refuelActive * alpha))
        ctx.setLineWidth(6.0)
        ctx.addEllipse(in: CGRect(x: Double(deckPos.x) - ringR, y: Double(deckPos.y) - ringR, width: ringR * 2, height: ringR * 2))
        ctx.strokePath()

        ctx.setStrokeColor(rgba(52, 211, 153, 0.98 * refuelActive * alpha))
        ctx.setLineWidth(6.5)
        ctx.addArc(
            center: deckPos,
            radius: CGFloat(ringR),
            startAngle: CGFloat(-Double.pi * 0.5),
            endAngle: CGFloat(-Double.pi * 0.5 + rp * Double.pi * 2.0),
            clockwise: false
        )
        ctx.strokePath()

        let badgeText = rp < 0.98 ? "洋上給油中..." : "給油完了 100%"
        fillRoundedRect(ctx, rect: CGRect(x: Double(deckPos.x) - 105, y: Double(deckPos.y) - 104, width: 210, height: 42), radius: 10, fill: rgba(6, 78, 59, 0.94 * refuelActive * alpha), stroke: rgba(52, 211, 153, 0.95 * refuelActive * alpha), lineWidth: 1.8)
        drawText(ctx, badgeText, x: Double(deckPos.x), y: Double(deckPos.y) - 83, font: makeFont(size: 21, bold: true), color: rgba(236, 253, 245, refuelActive * alpha), align: .center)
    }

    // Leg 2 patrol path after refueling (t = 6.6 .. 11.0)
    let patrolWaypoints: [CGPoint] = [
        deckPos,
        CGPoint(x: 520, y: 410),
        CGPoint(x: 685, y: 230),
        CGPoint(x: 945, y: 245),
        CGPoint(x: 825, y: 380),
        CGPoint(x: 610, y: 325)
    ]

    var heliX = Double(chichiPos.x)
    var heliY = Double(chichiPos.y)
    var heliHeading = atan2(Double(deckPos.y - chichiPos.y), Double(deckPos.x - chichiPos.x)) + Double.pi * 0.5
    var heliScale = 1.1
    var rotorSpd = 22.0

    if t < 3.4 {
        heliX = lerp(Double(chichiPos.x), Double(deckPos.x), leg1P)
        heliY = lerp(Double(chichiPos.y), Double(deckPos.y), leg1P)
        heliHeading = atan2(Double(deckPos.y - chichiPos.y), Double(deckPos.x - chichiPos.x)) + Double.pi * 0.5
    } else if t < 6.6 {
        // Seated on Akitsushima helideck
        heliX = Double(deckPos.x)
        heliY = Double(deckPos.y)
        heliHeading = 0.0
        heliScale = 0.85
        rotorSpd = lerp(18.0, 5.0, easeOutCubic(progress(t, 3.4, 4.1)))
        if t > 5.9 {
            rotorSpd = lerp(5.0, 24.0, easeInOutCubic(progress(t, 5.9, 6.6)))
        }
    } else {
        // Sweeping flight across operational sea
        let pAll = clamp((t - 6.6) / 4.2)
        let segTotal = Double(patrolWaypoints.count - 1)
        let fIdx = pAll * segTotal
        let idx = min(Int(fIdx), patrolWaypoints.count - 2)
        let localT = easeInOutCubic(fIdx - Double(idx))

        // Draw traversed trail
        ctx.setStrokeColor(rgba(52, 211, 153, 0.85 * alpha))
        ctx.setLineWidth(3.5)
        ctx.setLineDash(phase: 0, lengths: [8, 6])
        ctx.move(to: patrolWaypoints[0])
        if idx >= 1 {
            for k in 1...idx {
                ctx.addLine(to: patrolWaypoints[k])
            }
        }
        let a = patrolWaypoints[idx]
        let b = patrolWaypoints[idx + 1]
        heliX = lerp(Double(a.x), Double(b.x), localT)
        heliY = lerp(Double(a.y), Double(b.y), localT)
        ctx.addLine(to: CGPoint(x: heliX, y: heliY))
        ctx.strokePath()
        ctx.setLineDash(phase: 0, lengths: [])

        heliHeading = atan2(Double(b.y - a.y), Double(b.x - a.x)) + Double.pi * 0.5
        heliScale = lerp(0.85, 1.15, easeOutCubic(progress(t, 6.6, 7.3)))
        rotorSpd = 26.0
    }

    drawHelicopterTopDown(ctx, x: heliX, y: heliY, headingRad: heliHeading, scale: heliScale, time: time, rotorSpeed: rotorSpd, alpha: alpha)

    ctx.restoreGState() // end map clip

    // Right Telemetry & Fuel Panel (x: 1296..1864, y: 102..940)
    fillRoundedRect(ctx, rect: CGRect(x: 1296, y: 102, width: 568, height: 838), radius: 18, fill: rgba(8, 21, 40, 0.94 * alpha), stroke: rgba(56, 189, 248, 0.45 * alpha), lineWidth: 2.0)

    drawText(ctx, "大型捜索ヘリコプター 運行状況", x: 1332, y: 148, font: makeFont(size: 25, bold: true), color: rgba(125, 211, 252, alpha))

    // Fuel Gauge computation
    var fuelLevel = 1.0
    var phaseIdx = 0
    if t < 3.4 {
        fuelLevel = lerp(1.0, 0.24, easeInOutCubic(progress(t, 0.5, 3.4)))
        phaseIdx = 0
    } else if t < 6.6 {
        fuelLevel = lerp(0.24, 1.0, easeInOutCubic(progress(t, 3.6, 6.2)))
        phaseIdx = 1
    } else {
        fuelLevel = lerp(1.0, 0.84, progress(t, 6.6, 11.0))
        phaseIdx = 2
    }

    // Fuel card
    fillRoundedRect(ctx, rect: CGRect(x: 1332, y: 190, width: 496, height: 158), radius: 14, fill: rgba(15, 23, 42, 0.9 * alpha), stroke: rgba(51, 65, 85, 0.9 * alpha), lineWidth: 1.5)
    drawText(ctx, "残燃料（FUEL）", x: 1358, y: 226, font: makeFont(size: 21, bold: true), color: rgba(203, 213, 225, alpha))

    let fuelColor: CGColor
    if fuelLevel < 0.35 {
        fuelColor = rgba(239, 68, 68, 0.95 * alpha)
    } else if fuelLevel < 0.6 {
        fuelColor = rgba(245, 158, 11, 0.95 * alpha)
    } else {
        fuelColor = rgba(16, 185, 129, 0.95 * alpha)
    }
    drawText(ctx, "\(Int(round(fuelLevel * 100)))%", x: 1802, y: 226, font: makeMonoFont(size: 32, bold: true), color: fuelColor, align: .right)

    // Fuel bar background
    fillRoundedRect(ctx, rect: CGRect(x: 1358, y: 262, width: 444, height: 34), radius: 8, fill: rgba(30, 41, 59, 0.95 * alpha), stroke: rgba(71, 85, 105, 0.8 * alpha), lineWidth: 1.2)
    fillRoundedRect(ctx, rect: CGRect(x: 1362, y: 266, width: max(12.0, 436.0 * fuelLevel), height: 26), radius: 6, fill: fuelColor)

    let fuelNote: String
    if phaseIdx == 0 {
        fuelNote = "鳥島沖まで直行するには燃料不足"
    } else if phaseIdx == 1 {
        fuelNote = fuelLevel < 0.98 ? "「あきつしま」甲板にて洋上給油中" : "洋上給油完了 — 索敵海域へ発艦可能"
    } else {
        fuelNote = "十分な燃料を確保し、鳥島沖上空を巡回中"
    }
    drawText(ctx, fuelNote, x: 1358, y: 322, font: makeFont(size: 18, bold: true), color: rgba(226, 232, 240, alpha))

    // 3-step deployment checklist
    let steps: [(String, String, String)] = [
        ("1", "父島から出発", "小笠原現地メンバー4名がヘリに搭乗"),
        ("2", "「あきつしま」で洋上給油", "海上保安庁の大型巡視船の甲板で補給"),
        ("3", "鳥島沖の上空を飛び回る", "東京本部と無線連携しながら索敵開始")
    ]
    for (idx, st) in steps.enumerated() {
        let active = (idx == phaseIdx)
        let done = (idx < phaseIdx)
        let sy = 382.0 + Double(idx) * 140.0
        let bg = active ? rgba(12, 74, 110, 0.72 * alpha) : (done ? rgba(6, 78, 59, 0.35 * alpha) : rgba(15, 23, 42, 0.65 * alpha))
        let br = active ? rgba(56, 189, 248, 0.95 * alpha) : (done ? rgba(52, 211, 153, 0.7 * alpha) : rgba(51, 65, 85, 0.7 * alpha))
        fillRoundedRect(ctx, rect: CGRect(x: 1332, y: sy, width: 496, height: 118), radius: 14, fill: bg, stroke: br, lineWidth: active ? 2.4 : 1.4)

        fillRoundedRect(ctx, rect: CGRect(x: 1354, y: sy + 26, width: 46, height: 46), radius: 10, fill: done ? rgba(16, 185, 129, 0.9 * alpha) : (active ? rgba(14, 165, 233, 0.95 * alpha) : rgba(30, 41, 59, 0.9 * alpha)))
        drawText(ctx, done ? "✓" : st.0, x: 1377, y: sy + 49, font: makeHeavyFont(size: 24), color: rgba(255, 255, 255, alpha), align: .center)

        drawText(ctx, st.1, x: 1418, y: sy + 42, font: makeFont(size: 24, bold: true), color: rgba(248, 250, 252, alpha))
        drawText(ctx, st.2, x: 1418, y: sy + 80, font: makeFont(size: 18, bold: false), color: rgba(203, 213, 225, alpha))
    }

    // Tokyo HQ wireless link status pill at bottom of panel
    fillRoundedRect(ctx, rect: CGRect(x: 1332, y: 820, width: 496, height: 84), radius: 12, fill: rgba(15, 23, 42, 0.85 * alpha), stroke: rgba(56, 189, 248, 0.5 * alpha), lineWidth: 1.5)
    let blink = 0.55 + 0.45 * sin(time * 6.0)
    ctx.setFillColor(rgba(52, 211, 153, blink * alpha))
    ctx.addEllipse(in: CGRect(x: 1356, y: 854, width: 16, height: 16))
    ctx.fillPath()
    drawText(ctx, "無線通信リンク：接続良好", x: 1386, y: 848, font: makeFont(size: 20, bold: true), color: rgba(167, 243, 208, alpha))
    drawText(ctx, "ヘリ（小笠原チーム）⇄ 東京本部（霞が関）", x: 1386, y: 878, font: makeFont(size: 17, bold: false), color: rgba(203, 213, 225, alpha))

    // Dynamic captions per phase
    if t < 3.5 {
        drawBottomCaption(ctx, text: "父島から鳥島沖までは遠く、ヘリ単体では航続距離が足りない", alpha: alpha * fadeWindow(t, inStart: 0.1, inEnd: 0.55, outStart: 3.05, outEnd: 3.5), accentColor: rgba(248, 113, 113, 0.9))
    } else if t < 6.7 {
        drawBottomCaption(ctx, text: "途中の海域に待機する海上保安庁「あきつしま」で洋上給油", alpha: alpha * fadeWindow(t, inStart: 3.5, inEnd: 3.95, outStart: 6.25, outEnd: 6.7), accentColor: rgba(52, 211, 153, 0.9))
    } else {
        drawBottomCaption(ctx, text: "給油を受けたヘリが、鳥島沖の上空を飛び回って索敵を行う", alpha: alpha * fadeWindow(t, inStart: 6.7, inEnd: 7.15, outStart: 10.4, outEnd: 11.0), accentColor: rgba(56, 189, 248, 0.9))
    }

    ctx.restoreGState()
}

// MARK: - ACT 3 (19.0s – 50.0s / 31.0s): Cross-Section — Sonobuoy & Active Sonar (Expanded for First-Time Clarity!)

func drawCrossSectionStage(_ ctx: CGContext, rect: CGRect, surfaceY: Double, seabedY: Double, time: Double, alpha: Double) {
    ctx.saveGState()
    ctx.clip(to: rect)

    // Sky gradient
    drawLinearGradient(
        ctx,
        rect: CGRect(x: rect.minX, y: rect.minY, width: rect.width, height: CGFloat(surfaceY) - rect.minY),
        colors: [rgba(7, 17, 36, alpha), rgba(16, 40, 74, alpha)],
        locations: [0.0, 1.0],
        start: CGPoint(x: rect.minX, y: rect.minY),
        end: CGPoint(x: rect.minX, y: CGFloat(surfaceY))
    )

    // Ocean depth gradient
    drawLinearGradient(
        ctx,
        rect: CGRect(x: rect.minX, y: CGFloat(surfaceY), width: rect.width, height: rect.maxY - CGFloat(surfaceY)),
        colors: [rgba(8, 56, 94, alpha), rgba(6, 30, 58, alpha), rgba(3, 13, 28, alpha)],
        locations: [0.0, 0.45, 1.0],
        start: CGPoint(x: rect.minX, y: CGFloat(surfaceY)),
        end: CGPoint(x: rect.minX, y: rect.maxY)
    )

    // Subtle depth lines on left
    let depths: [(String, Double)] = [("-100m", surfaceY + 100), ("-250m", surfaceY + 230), ("-400m", surfaceY + 360), ("-600m", surfaceY + 490)]
    for (label, dy) in depths {
        drawDashedLine(ctx, x1: Double(rect.minX) + 84, y1: dy, x2: Double(rect.maxX) - 20, y2: dy, color: rgba(56, 189, 248, 0.14 * alpha), width: 1.0, dash: [6, 8])
        drawText(ctx, label, x: Double(rect.minX) + 74, y: dy, font: makeMonoFont(size: 14, bold: false), color: rgba(125, 211, 252, 0.55 * alpha), align: .right)
    }

    // Volcanic seabed silhouette at bottom
    let bed = CGMutablePath()
    bed.move(to: CGPoint(x: rect.minX, y: rect.maxY))
    bed.addLine(to: CGPoint(x: rect.minX, y: CGFloat(seabedY)))
    var bx = Double(rect.minX)
    while bx <= Double(rect.maxX) {
        let waveH = sin(bx * 0.012) * 14.0 + cos(bx * 0.027) * 8.0
        bed.addLine(to: CGPoint(x: bx, y: seabedY + waveH))
        bx += 24.0
    }
    bed.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY))
    bed.closeSubpath()
    ctx.setFillColor(rgba(15, 23, 42, 0.96 * alpha))
    ctx.addPath(bed)
    ctx.fillPath()
    ctx.setStrokeColor(rgba(71, 85, 105, 0.7 * alpha))
    ctx.setLineWidth(2.0)
    ctx.addPath(bed)
    ctx.strokePath()

    // Animated sea surface wave
    let wave = CGMutablePath()
    wave.move(to: CGPoint(x: rect.minX, y: CGFloat(surfaceY)))
    var wx = Double(rect.minX)
    while wx <= Double(rect.maxX) {
        let wy = surfaceY + sin(wx * 0.028 + time * 3.2) * 5.0 + cos(wx * 0.055 - time * 2.1) * 2.5
        wave.addLine(to: CGPoint(x: wx, y: wy))
        wx += 14.0
    }
    ctx.setStrokeColor(rgba(125, 211, 252, 0.9 * alpha))
    ctx.setLineWidth(3.5)
    ctx.addPath(wave)
    ctx.strokePath()

    ctx.restoreGState()
}

func drawSonarPulseRings(_ ctx: CGContext, cx: Double, cy: Double, age: Double, maxRadius: Double, color: (Int, Int, Int), alpha: Double, clipRect: CGRect) {
    guard age > 0 && age < 3.2 && alpha > 0.005 else { return }
    ctx.saveGState()
    ctx.clip(to: clipRect)
    for k in 0..<3 {
        let localAge = age - Double(k) * 0.22
        guard localAge > 0 else { continue }
        let p = clamp(localAge / 2.2)
        let r = p * maxRadius
        let a = (1.0 - p) * (1.0 - p * 0.35) * alpha * (k == 0 ? 0.95 : 0.65)
        ctx.setStrokeColor(rgba(color.0, color.1, color.2, a))
        ctx.setLineWidth(CGFloat(4.2 - Double(k) * 0.9))
        ctx.addEllipse(in: CGRect(x: cx - r, y: cy - r, width: r * 2, height: r * 2))
        ctx.strokePath()
    }
    ctx.restoreGState()
}

func drawAct3(_ ctx: CGContext, time: Double, alpha: Double) {
    guard alpha > 0.005 else { return }
    let t = time - 19.0 // 0.0 .. 31.0
    ctx.saveGState()

    drawTopStatusHeader(ctx, sectionTag: "STEP 2  探知の仕組み", sectionTitle: "ソノブイとアクティブソナー（音波の反射による探知）", alpha: alpha)

    if t < 7.0 {
        // MARK: Sub-Act 3A (19.0s – 26.0s / 7.0s): Drop, Deploy, Active Sonar Principle (2 clear pings!)
        let stageRect = CGRect(x: 56, y: 102, width: 1808, height: 838)
        let surfaceY = 320.0
        let seabedY = 868.0
        fillRoundedRect(ctx, rect: stageRect, radius: 18, fill: rgba(5, 16, 32, 1.0 * alpha), stroke: rgba(14, 165, 233, 0.55 * alpha), lineWidth: 2.0)
        drawCrossSectionStage(ctx, rect: stageRect, surfaceY: surfaceY, seabedY: seabedY, time: time, alpha: alpha)

        let buoyX = 1160.0
        let heliY = 192.0 + sin(time * 2.5) * 4.0
        drawHelicopterSideView(ctx, x: buoyX - 10, y: heliY, scale: 1.05, time: time, alpha: alpha)

        // Drop animation: t = 0.4 .. 1.5
        if t < 1.5 {
            let dp = easeInOutCubic(progress(t, 0.4, 1.5))
            let curY = lerp(heliY + 26.0, surfaceY, dp)
            ctx.saveGState()
            fillRoundedRect(ctx, rect: CGRect(x: buoyX - 11, y: curY - 22, width: 22, height: 44), radius: 5, fill: rgba(250, 204, 21, 0.96 * alpha), stroke: rgba(255, 255, 255, 0.85 * alpha), lineWidth: 1.5)
            ctx.restoreGState()
        } else {
            // Splash burst at t = 1.5 .. 2.4
            let sp = progress(t, 1.5, 2.4)
            if sp < 1.0 {
                let sa = (1.0 - sp) * alpha
                ctx.setStrokeColor(rgba(186, 230, 253, sa))
                ctx.setLineWidth(3.0)
                for dir in [-1.0, 1.0] {
                    let sx = buoyX + dir * (16.0 + sp * 58.0)
                    let sy = surfaceY - sin(sp * Double.pi) * 46.0
                    ctx.addEllipse(in: CGRect(x: sx - 5, y: sy - 5, width: 10, height: 10))
                }
                ctx.strokePath()
            }

            let deployP = progress(t, 1.8, 3.3)
            let sonarAge1 = t - 3.5
            let sonarAge2 = t - 5.2
            let sensorY = surfaceY + 24.0 + lerp(0.0, 145.0, easeOutCubic(deployP))

            // Two clear outgoing cyan active sonar pings
            let waterClip = CGRect(x: stageRect.minX, y: CGFloat(surfaceY), width: stageRect.width, height: stageRect.maxY - CGFloat(surfaceY))
            if sonarAge1 > 0 {
                drawSonarPulseRings(ctx, cx: buoyX, cy: sensorY, age: sonarAge1, maxRadius: 580, color: (56, 189, 248), alpha: alpha, clipRect: waterClip)
            }
            if sonarAge2 > 0 {
                drawSonarPulseRings(ctx, cx: buoyX, cy: sensorY, age: sonarAge2, maxRadius: 580, color: (56, 189, 248), alpha: alpha, clipRect: waterClip)
            }

            drawSonobuoyCrossSection(ctx, x: buoyX, surfaceY: surfaceY, deployProgress: deployP, time: time, alpha: alpha, transmitPulse: progress(t, 3.8, 4.4))

            // Callout annotations on right of buoy
            let noteP = easeOutCubic(progress(t, 2.5, 3.3))
            if noteP > 0.01 {
                drawDashedLine(ctx, x1: buoyX + 28, y1: surfaceY - 26, x2: buoyX + 165, y2: surfaceY - 56, color: rgba(250, 204, 21, 0.85 * noteP * alpha), width: 2.0, dash: [5, 4])
                fillRoundedRect(ctx, rect: CGRect(x: buoyX + 165, y: surfaceY - 82, width: 325, height: 52), radius: 10, fill: rgba(15, 23, 42, 0.92 * noteP * alpha), stroke: rgba(250, 204, 21, 0.8 * noteP * alpha), lineWidth: 1.5)
                drawText(ctx, "海面浮体・無線アンテナ", x: buoyX + 185, y: surfaceY - 56, font: makeFont(size: 21, bold: true), color: rgba(254, 240, 138, noteP * alpha))

                drawDashedLine(ctx, x1: buoyX + 24, y1: sensorY, x2: buoyX + 165, y2: sensorY, color: rgba(56, 189, 248, 0.85 * noteP * alpha), width: 2.0, dash: [5, 4])
                fillRoundedRect(ctx, rect: CGRect(x: buoyX + 165, y: sensorY - 34, width: 390, height: 68), radius: 10, fill: rgba(15, 23, 42, 0.92 * noteP * alpha), stroke: rgba(56, 189, 248, 0.85 * noteP * alpha), lineWidth: 1.5)
                drawText(ctx, "水中アクティブソナー", x: buoyX + 185, y: sensorY - 12, font: makeFont(size: 21, bold: true), color: rgba(186, 230, 253, noteP * alpha))
                drawText(ctx, "自ら音波を出し、反響（跳ね返り）を受信", x: buoyX + 185, y: sensorY + 15, font: makeFont(size: 16, bold: false), color: rgba(224, 242, 254, noteP * alpha))
            }
        }

        // Left Glossary Card (NO "使い捨て"!, shifted clear of left depth axis)
        let cardP = easeOutCubic(progress(t, 0.3, 1.1))
        fillRoundedRect(ctx, rect: CGRect(x: 138, y: 146, width: 690, height: 298), radius: 16, fill: rgba(7, 19, 38, 0.96 * alpha * cardP), stroke: rgba(56, 189, 248, 0.65 * alpha * cardP), lineWidth: 2.0)

        drawText(ctx, "ソノブイとは？", x: 174, y: 192, font: makeFont(size: 27, bold: true), color: rgba(250, 204, 21, alpha * cardP))
        drawText(ctx, "ヘリコプターから海へ落とす音波探知機。", x: 174, y: 234, font: makeFont(size: 22, bold: true), color: rgba(248, 250, 252, alpha * cardP))
        drawText(ctx, "海中にセンサーを垂らし、探知結果を無線でヘリへ送る。", x: 174, y: 266, font: makeFont(size: 19, bold: false), color: rgba(203, 213, 225, alpha * cardP))

        ctx.setStrokeColor(rgba(51, 65, 85, 0.85 * alpha * cardP))
        ctx.setLineWidth(1.5)
        ctx.move(to: CGPoint(x: 174, y: 298)); ctx.addLine(to: CGPoint(x: 792, y: 298)); ctx.strokePath()

        drawText(ctx, "アクティブソナーとは？", x: 174, y: 334, font: makeFont(size: 27, bold: true), color: rgba(56, 189, 248, alpha * cardP))
        drawText(ctx, "自ら海中へ「音波」を発信し、", x: 174, y: 376, font: makeFont(size: 22, bold: true), color: rgba(248, 250, 252, alpha * cardP))
        drawText(ctx, "何かに当たって跳ね返る音（反響）で位置を探る仕組み。", x: 174, y: 410, font: makeFont(size: 21, bold: true), color: rgba(186, 230, 253, alpha * cardP))

        drawBottomCaption(ctx, text: "ヘリから「ソノブイ」を海へ落とし、アクティブソナーで音波を発信する", alpha: alpha)

    } else {
        // MARK: Sub-Act 3B (26.0s – 50.0s / 24.0s): 4 Detection Patterns — Generous 6.0s EACH!
        // Pattern 0 (Direct Hit):             t = 7.0 .. 13.0  (6.0s)
        // Pattern 1 (Adjacent Return):        t = 13.0 .. 19.0 (6.0s)
        // Pattern 2 (No Return):              t = 19.0 .. 25.0 (6.0s)
        // Pattern 3 (Thermal/Volcanic Noise): t = 25.0 .. 31.0 (6.0s)

        let patIdx: Int
        let pt: Double
        let patDur: Double = 6.0
        if t < 13.0 { patIdx = 0; pt = t - 7.0 }
        else if t < 19.0 { patIdx = 1; pt = t - 13.0 }
        else if t < 25.0 { patIdx = 2; pt = t - 19.0 }
        else { patIdx = 3; pt = t - 25.0 }

        let pFade = fadeWindow(pt, inStart: 0.0, inEnd: 0.35, outStart: patDur - 0.35, outEnd: patDur)

        // 4-Pattern Top Progress Pill Bar (y: 90..146)
        let labels = ["① 直下にいる場合", "② 周囲にいる場合", "③ 近くにいない場合", "④ 噴火・熱水の気泡"]
        let barW = 436.0
        for i in 0..<4 {
            let bx = 56.0 + Double(i) * (barW + 18.0)
            let isCur = (i == patIdx)
            let accent: CGColor
            switch i {
            case 0: accent = rgba(244, 63, 94, 0.95)
            case 1: accent = rgba(245, 158, 11, 0.95)
            case 2: accent = rgba(56, 189, 248, 0.95)
            default: accent = rgba(249, 115, 22, 0.95)
            }
            fillRoundedRect(
                ctx,
                rect: CGRect(x: bx, y: 92, width: barW, height: 50),
                radius: 10,
                fill: isCur ? (accent.copy(alpha: CGFloat(0.24 * alpha)) ?? rgba(14, 165, 233, 0.24 * alpha)) : rgba(15, 23, 42, 0.8 * alpha),
                stroke: isCur ? (accent.copy(alpha: CGFloat(alpha)) ?? rgba(56, 189, 248, alpha)) : rgba(51, 65, 85, 0.7 * alpha),
                lineWidth: isCur ? 2.4 : 1.2
            )
            drawText(ctx, labels[i], x: bx + barW * 0.5, y: 117, font: makeFont(size: 21, bold: true), color: isCur ? rgba(255, 255, 255, alpha) : rgba(148, 163, 184, 0.85 * alpha), align: .center)
        }

        // Cross-section stage on left (x: 56..1296, y: 160..940)
        let stageRect = CGRect(x: 56, y: 160, width: 1240, height: 780)
        let surfaceY = 340.0
        let seabedY = 865.0
        fillRoundedRect(ctx, rect: stageRect, radius: 18, fill: rgba(5, 16, 32, 1.0 * alpha), stroke: rgba(14, 165, 233, 0.55 * alpha), lineWidth: 2.0)
        drawCrossSectionStage(ctx, rect: stageRect, surfaceY: surfaceY, seabedY: seabedY, time: time, alpha: alpha)

        let waterClip = CGRect(x: stageRect.minX, y: CGFloat(surfaceY), width: stageRect.width, height: stageRect.maxY - CGFloat(surfaceY))
        let buoyX = (patIdx == 1) ? 450.0 : 665.0
        let sensorY = surfaceY + 169.0

        // Sector column divider guide inside cross-section (placed cleanly at top of sky band — zero buoy overlap!)
        drawDashedLine(ctx, x1: buoyX - 210, y1: 172, x2: buoyX - 210, y2: seabedY - 8, color: rgba(56, 189, 248, 0.24 * alpha * pFade), width: 1.5, dash: [7, 7])
        drawDashedLine(ctx, x1: buoyX + 210, y1: 172, x2: buoyX + 210, y2: seabedY - 8, color: rgba(56, 189, 248, 0.24 * alpha * pFade), width: 1.5, dash: [7, 7])
        fillRoundedRect(ctx, rect: CGRect(x: buoyX - 108, y: 170, width: 216, height: 30), radius: 7, fill: rgba(8, 24, 46, 0.85 * alpha * pFade), stroke: rgba(56, 189, 248, 0.55 * alpha * pFade), lineWidth: 1.2)
        drawText(ctx, "投下セクター（直下）", x: buoyX, y: 185, font: makeFont(size: 16, bold: true), color: rgba(186, 230, 253, 0.95 * alpha * pFade), align: .center)
        if patIdx == 1 {
            fillRoundedRect(ctx, rect: CGRect(x: buoyX + 314, y: 170, width: 252, height: 30), radius: 7, fill: rgba(45, 28, 6, 0.85 * alpha * pFade), stroke: rgba(251, 191, 36, 0.65 * alpha * pFade), lineWidth: 1.2)
            drawText(ctx, "隣接セクター（約20km先）", x: buoyX + 440, y: 185, font: makeFont(size: 16, bold: true), color: rgba(254, 240, 138, 0.96 * alpha * pFade), align: .center)
        }

        // Hovering helicopter above buoy
        drawHelicopterSideView(ctx, x: buoyX - 14, y: 242 + sin(time * 2.5) * 3.5, scale: 0.90, time: time, alpha: alpha * pFade)

        // Outgoing sonar ping fires twice during each 6.0s pattern so first-time viewers see the cycle clearly!
        let pingAge = pt - 0.35
        let pingAge2 = pt - 3.15
        var txPulse = 0.0

        if patIdx == 0 {
            // PATTERN 1: DIRECT HIT directly below buoy (2 full ping->echo cycles)
            let targetX = buoyX
            let targetY = 710.0
            let hitAge = pt - 1.25
            let hitAge2 = pt - 4.05
            let hitIntensity = clamp(progress(pt, 1.25, 1.75))

            drawSonarPulseRings(ctx, cx: buoyX, cy: sensorY, age: pingAge, maxRadius: 430, color: (56, 189, 248), alpha: alpha * pFade, clipRect: waterClip)
            if pingAge2 > 0 {
                drawSonarPulseRings(ctx, cx: buoyX, cy: sensorY, age: pingAge2, maxRadius: 430, color: (56, 189, 248), alpha: alpha * pFade, clipRect: waterClip)
            }
            drawUnknownTarget(ctx, cx: targetX, cy: targetY, radius: 56, time: time, alpha: alpha * pFade, highlightRed: 0.3 + 0.7 * hitIntensity)

            // Strong RED returning reflection waves shooting back UP to sensor
            if hitAge > 0 {
                drawSonarPulseRings(ctx, cx: targetX, cy: targetY, age: hitAge, maxRadius: 340, color: (244, 63, 94), alpha: alpha * pFade, clipRect: waterClip)
                if hitAge2 > 0 {
                    drawSonarPulseRings(ctx, cx: targetX, cy: targetY, age: hitAge2, maxRadius: 340, color: (244, 63, 94), alpha: alpha * pFade, clipRect: waterClip)
                }
                // Upward return arrow cue with crisp arrowhead
                let arrowP = easeOutCubic(progress(pt, 1.45, 2.3))
                let ay = lerp(targetY - 64, sensorY + 34, arrowP)
                ctx.saveGState()
                ctx.setStrokeColor(rgba(251, 113, 133, 0.95 * alpha * pFade))
                ctx.setLineWidth(4.0)
                ctx.move(to: CGPoint(x: targetX + 46, y: targetY - 64))
                ctx.addLine(to: CGPoint(x: targetX + 46, y: ay + 8))
                ctx.strokePath()
                ctx.setFillColor(rgba(251, 113, 133, 0.98 * alpha * pFade))
                ctx.move(to: CGPoint(x: targetX + 46, y: ay - 6))
                ctx.addLine(to: CGPoint(x: targetX + 36, y: ay + 12))
                ctx.addLine(to: CGPoint(x: targetX + 56, y: ay + 12))
                ctx.closePath()
                ctx.fillPath()
                fillRoundedRect(ctx, rect: CGRect(x: targetX + 66, y: (targetY - 64 + ay) * 0.5 - 20, width: 162, height: 40), radius: 8, fill: rgba(69, 10, 10, 0.88 * alpha * pFade), stroke: rgba(251, 113, 133, 0.85 * alpha * pFade), lineWidth: 1.5)
                drawText(ctx, "強い反響波！", x: targetX + 147, y: (targetY - 64 + ay) * 0.5, font: makeFont(size: 20, bold: true), color: rgba(254, 202, 202, alpha * pFade), align: .center)
                ctx.restoreGState()
            }
            txPulse = progress(pt, 2.0, 2.5)

        } else if patIdx == 1 {
            // PATTERN 2: ADJACENT SECTOR RETURN (~20km away to the right, 2 cycles)
            let targetX = buoyX + 440.0
            let targetY = 675.0
            let hitAge = pt - 1.75
            let hitAge2 = pt - 4.55
            let hitIntensity = clamp(progress(pt, 1.75, 2.25))

            drawSonarPulseRings(ctx, cx: buoyX, cy: sensorY, age: pingAge, maxRadius: 680, color: (56, 189, 248), alpha: alpha * pFade, clipRect: waterClip)
            if pingAge2 > 0 {
                drawSonarPulseRings(ctx, cx: buoyX, cy: sensorY, age: pingAge2, maxRadius: 680, color: (56, 189, 248), alpha: alpha * pFade, clipRect: waterClip)
            }
            drawUnknownTarget(ctx, cx: targetX, cy: targetY, radius: 52, time: time, alpha: alpha * pFade, highlightRed: 0.15 + 0.45 * hitIntensity)

            // AMBER delayed reflection returning diagonally toward buoy
            if hitAge > 0 {
                drawSonarPulseRings(ctx, cx: targetX, cy: targetY, age: hitAge, maxRadius: 560, color: (245, 158, 11), alpha: alpha * pFade, clipRect: waterClip)
                if hitAge2 > 0 {
                    drawSonarPulseRings(ctx, cx: targetX, cy: targetY, age: hitAge2, maxRadius: 560, color: (245, 158, 11), alpha: alpha * pFade, clipRect: waterClip)
                }
                let retP = easeOutCubic(progress(pt, 1.9, 3.0))
                let sx0 = targetX - 50
                let sy0 = targetY - 24
                let ex = buoyX + 28
                let ey = sensorY + 14
                let rx = lerp(sx0, ex, retP)
                let ry = lerp(sy0, ey, retP)
                ctx.saveGState()
                ctx.setStrokeColor(rgba(251, 191, 36, 0.92 * alpha * pFade))
                ctx.setLineWidth(3.5)
                ctx.setLineDash(phase: 0, lengths: [10, 6])
                ctx.move(to: CGPoint(x: sx0, y: sy0))
                ctx.addLine(to: CGPoint(x: rx, y: ry))
                ctx.strokePath()
                ctx.setLineDash(phase: 0, lengths: [])
                // Diagonal arrowhead pointing toward buoy sensor
                let ang = atan2(ey - sy0, ex - sx0)
                ctx.setFillColor(rgba(251, 191, 36, 0.98 * alpha * pFade))
                ctx.move(to: CGPoint(x: rx, y: ry))
                ctx.addLine(to: CGPoint(x: rx - cos(ang - 0.45) * 16, y: ry - sin(ang - 0.45) * 16))
                ctx.addLine(to: CGPoint(x: rx - cos(ang + 0.45) * 16, y: ry - sin(ang + 0.45) * 16))
                ctx.closePath()
                ctx.fillPath()

                let labelCX = (targetX + buoyX) * 0.5 + 14
                let labelCY = 516.0
                fillRoundedRect(ctx, rect: CGRect(x: labelCX - 142, y: labelCY - 20, width: 284, height: 40), radius: 8, fill: rgba(45, 26, 6, 0.90 * alpha * pFade), stroke: rgba(251, 191, 36, 0.85 * alpha * pFade), lineWidth: 1.5)
                drawText(ctx, "少し遅れて周囲から反響！", x: labelCX, y: labelCY, font: makeFont(size: 20, bold: true), color: rgba(254, 240, 138, alpha * pFade), align: .center)
                ctx.restoreGState()
            }
            txPulse = progress(pt, 2.6, 3.1)

        } else if patIdx == 2 {
            // PATTERN 3: NO RETURN (empty ocean, 2 pings fading into silence)
            drawSonarPulseRings(ctx, cx: buoyX, cy: sensorY, age: pingAge, maxRadius: 620, color: (56, 189, 248), alpha: alpha * pFade, clipRect: waterClip)
            if pingAge2 > 0 {
                drawSonarPulseRings(ctx, cx: buoyX, cy: sensorY, age: pingAge2, maxRadius: 620, color: (56, 189, 248), alpha: alpha * pFade, clipRect: waterClip)
            }
            if pt > 1.8 {
                let mp = easeOutCubic(progress(pt, 1.8, 2.5))
                drawText(ctx, "跳ね返りなし（範囲内に目標なし）", x: buoyX, y: 710, font: makeFont(size: 24, bold: true), color: rgba(148, 163, 184, 0.9 * mp * alpha * pFade), align: .center)
            }
            txPulse = progress(pt, 2.2, 2.7)

        } else {
            // PATTERN 4: VOLCANIC / HYDROTHERMAL BUBBLES -> NOISE INTERFERENCE (2 shattered pings)
            ctx.saveGState()
            ctx.clip(to: waterClip)

            // Glowing seafloor magma/hydrothermal vent cracks
            drawRadialGlow(ctx, cx: buoyX - 30, cy: seabedY + 5, radius: 170, inner: rgba(234, 88, 12, 0.72 * alpha * pFade), outer: rgba(234, 88, 12, 0.0))
            drawRadialGlow(ctx, cx: buoyX + 85, cy: seabedY + 8, radius: 135, inner: rgba(249, 115, 22, 0.62 * alpha * pFade), outer: rgba(249, 115, 22, 0.0))

            // Rising bubble curtain (deterministic smooth vertical streams!)
            for b in 0..<46 {
                let seed = Double(b) * 1.6180339
                let frac = (seed - floor(seed))
                let bxBase = buoyX - 185.0 + frac * 390.0
                let speed = 135.0 + Double(b % 5) * 28.0
                let ySpan = seabedY - surfaceY
                let yOffset = (time * speed + Double(b) * 39.0).truncatingRemainder(dividingBy: ySpan)
                let by = seabedY - yOffset
                let wobble = sin(time * 4.0 + Double(b)) * 9.0
                let br = 4.5 + Double(b % 4) * 2.8
                let bAlpha = (0.35 + 0.45 * (1.0 - yOffset / ySpan)) * alpha * pFade

                ctx.setFillColor(rgba(253, 186, 116, bAlpha * 0.55))
                ctx.addEllipse(in: CGRect(x: bxBase + wobble - br, y: by - br, width: br * 2, height: br * 2))
                ctx.fillPath()
                ctx.setStrokeColor(rgba(255, 237, 213, bAlpha))
                ctx.setLineWidth(1.5)
                ctx.addEllipse(in: CGRect(x: bxBase + wobble - br, y: by - br, width: br * 2, height: br * 2))
                ctx.strokePath()
            }

            // Outgoing sonar rings start cleanly, then shatter into scattered jagged static arcs!
            if pingAge > 0 && pingAge < 1.15 {
                drawSonarPulseRings(ctx, cx: buoyX, cy: sensorY, age: pingAge, maxRadius: 230, color: (56, 189, 248), alpha: alpha * pFade * (1.0 - progress(pingAge, 0.75, 1.15)), clipRect: waterClip)
            }
            if pingAge2 > 0 && pingAge2 < 1.15 {
                drawSonarPulseRings(ctx, cx: buoyX, cy: sensorY, age: pingAge2, maxRadius: 230, color: (56, 189, 248), alpha: alpha * pFade * (1.0 - progress(pingAge2, 0.75, 1.15)), clipRect: waterClip)
            }
            if pt > 1.0 {
                let np = easeOutCubic(progress(pt, 1.0, 1.5))
                // Scattered chaotic orange/amber noise arcs
                for s in 0..<18 {
                    let ang = Double(s) * 0.37 + time * 1.2
                    let dist = 95.0 + Double((s * 37) % 165) + sin(time * 9.0 + Double(s)) * 18.0
                    let sx = buoyX + cos(ang) * dist
                    let sy = sensorY + 90.0 + sin(ang) * dist * 0.65
                    ctx.setStrokeColor(rgba(251, 146, 60, 0.85 * np * alpha * pFade))
                    ctx.setLineWidth(2.6)
                    let jag = CGMutablePath()
                    jag.move(to: CGPoint(x: sx - 18, y: sy))
                    jag.addLine(to: CGPoint(x: sx - 6, y: sy - 10))
                    jag.addLine(to: CGPoint(x: sx + 6, y: sy + 9))
                    jag.addLine(to: CGPoint(x: sx + 18, y: sy - 4))
                    ctx.addPath(jag)
                    ctx.strokePath()
                }
                fillRoundedRect(ctx, rect: CGRect(x: buoyX - 205, y: 635, width: 410, height: 68), radius: 12, fill: rgba(67, 20, 7, 0.92 * np * alpha * pFade), stroke: rgba(249, 115, 22, 0.95 * np * alpha * pFade), lineWidth: 2.0)
                drawText(ctx, "気泡・噴火ノイズで音波が乱反射！", x: buoyX, y: 658, font: makeFont(size: 21, bold: true), color: rgba(255, 237, 213, np * alpha * pFade), align: .center)
                drawText(ctx, "音波が遮られ、探知不能になることがある", x: buoyX, y: 684, font: makeFont(size: 16, bold: false), color: rgba(253, 186, 116, np * alpha * pFade), align: .center)
            }

            fillRoundedRect(ctx, rect: CGRect(x: buoyX - 118, y: seabedY - 38, width: 280, height: 34), radius: 8, fill: rgba(35, 14, 6, 0.88 * alpha * pFade), stroke: rgba(249, 115, 22, 0.75 * alpha * pFade), lineWidth: 1.3)
            drawText(ctx, "海底噴火・熱水の気泡", x: buoyX + 22, y: seabedY - 21, font: makeFont(size: 19, bold: true), color: rgba(255, 237, 213, alpha * pFade), align: .center)
            ctx.restoreGState()
        }

        // Draw floating sonobuoy on top
        drawSonobuoyCrossSection(ctx, x: buoyX, surfaceY: surfaceY, deployProgress: 1.0, time: time, alpha: alpha * pFade, transmitPulse: txPulse)

        // Right-side Live Sonar Receiver & Pattern Explanation Panel (x: 1320..1864, y: 160..940)
        fillRoundedRect(ctx, rect: CGRect(x: 1320, y: 160, width: 544, height: 780), radius: 18, fill: rgba(8, 21, 40, 0.94 * alpha), stroke: rgba(56, 189, 248, 0.45 * alpha), lineWidth: 2.0)

        drawText(ctx, "ソナー受信モニター", x: 1354, y: 206, font: makeFont(size: 24, bold: true), color: rgba(125, 211, 252, alpha))

        // Oscilloscope box (y: 238..426)
        let waveBox = CGRect(x: 1354, y: 238, width: 476, height: 186)
        fillRoundedRect(ctx, rect: waveBox, radius: 12, fill: rgba(4, 12, 24, 0.96 * alpha), stroke: rgba(51, 65, 85, 0.9 * alpha), lineWidth: 1.5)

        // Midline
        drawDashedLine(ctx, x1: 1368, y1: 331, x2: 1816, y2: 331, color: rgba(56, 189, 248, 0.25 * alpha), width: 1.0, dash: [4, 4])

        // Animated waveform matching each pattern!
        ctx.saveGState()
        ctx.clip(to: waveBox)
        let wf = CGMutablePath()
        let waveColor: CGColor
        switch patIdx {
        case 0: waveColor = rgba(251, 113, 133, 0.95 * alpha * pFade)
        case 1: waveColor = rgba(251, 191, 36, 0.95 * alpha * pFade)
        case 2: waveColor = rgba(56, 189, 248, 0.8 * alpha * pFade)
        default: waveColor = rgba(249, 115, 22, 0.95 * alpha * pFade)
        }
        let samples = 110
        for s in 0...samples {
            let u = Double(s) / Double(samples)
            let wx = 1368.0 + u * 448.0
            var amp = 0.0
            // Initial outgoing ping spike near u = 0.14
            let dPing = abs(u - 0.14)
            if dPing < 0.06 {
                amp += exp(-pow(dPing / 0.022, 2)) * 46.0 * sin(u * 140.0 + time * 18.0)
            }
            if patIdx == 0 && pt > 1.35 {
                // Huge early return echo near u = 0.42
                let dHit = abs(u - 0.42)
                if dHit < 0.11 {
                    amp += exp(-pow(dHit / 0.038, 2)) * 72.0 * sin(u * 155.0 - time * 20.0)
                }
            } else if patIdx == 1 && pt > 1.85 {
                // Delayed medium return echo near u = 0.72
                let dHit = abs(u - 0.72)
                if dHit < 0.11 {
                    amp += exp(-pow(dHit / 0.04, 2)) * 48.0 * sin(u * 130.0 - time * 16.0)
                }
            } else if patIdx == 3 && pt > 0.95 {
                // Chaotic high-frequency bubble static across whole trace
                let n1 = sin(u * 290.0 + time * 42.0)
                let n2 = cos(u * 470.0 - time * 55.0)
                let n3 = sin(u * 130.0 + time * 29.0)
                amp += (n1 * 28.0 + n2 * 22.0 + n3 * 16.0) * progress(pt, 0.95, 1.35)
            } else {
                amp += sin(u * 60.0 + time * 4.0) * 2.5
            }
            let wy = 331.0 + amp
            if s == 0 { wf.move(to: CGPoint(x: wx, y: wy)) }
            else { wf.addLine(to: CGPoint(x: wx, y: wy)) }
        }
        ctx.setStrokeColor(waveColor)
        ctx.setLineWidth(3.0)
        ctx.addPath(wf)
        ctx.strokePath()
        drawText(ctx, "発信", x: 1430, y: 262, font: makeFont(size: 14, bold: true), color: rgba(125, 211, 252, 0.85 * alpha), align: .center)
        if patIdx == 0 && pt > 1.35 {
            drawText(ctx, "強い反響（直下）", x: 1558, y: 262, font: makeFont(size: 15, bold: true), color: rgba(254, 202, 202, alpha * pFade), align: .center)
        } else if patIdx == 1 && pt > 1.85 {
            drawText(ctx, "遅れた反響（周囲）", x: 1690, y: 262, font: makeFont(size: 15, bold: true), color: rgba(253, 230, 138, alpha * pFade), align: .center)
        } else if patIdx == 3 && pt > 1.0 {
            drawText(ctx, "激しいノイズ干渉", x: 1650, y: 262, font: makeFont(size: 15, bold: true), color: rgba(253, 186, 116, alpha * pFade), align: .center)
        }
        ctx.restoreGState()

        // Pattern Result Card (y: 454..902)
        let titleText: String
        let badgeText: String
        let line1: String
        let line2: String
        let line3: String
        let cardAccent: CGColor
        let captionText: String

        switch patIdx {
        case 0:
            badgeText = "直下捕捉（位置確定！）"
            titleText = "すぐ真下から強い反響"
            line1 = "・投下した区画の真下に目標がいる"
            line2 = "・音波が短時間で強く跳ね返る"
            line3 = "・この時点で現在位置を特定できる！"
            cardAccent = rgba(244, 63, 94, 0.95)
            captionText = "① 真下に目標がいると、強い音波がすぐ跳ね返ってくる（直下捕捉）"
        case 1:
            badgeText = "周囲から反響あり"
            titleText = "周囲1マス圏内（約20km先）"
            line1 = "・投下地点の真下にはいない"
            line2 = "・縦・横・斜めの隣1マスのどこかにいる"
            line3 = "・次のソノブイで位置を絞り込める！"
            cardAccent = rgba(245, 158, 11, 0.95)
            captionText = "② 隣や斜めの区画にいると、少し遅れて周囲から反響が返ってくる"
        case 2:
            badgeText = "反応なし"
            titleText = "探知範囲内に目標なし"
            line1 = "・真下にも周囲8マスにも目標はいない"
            line2 = "・音波は広がったまま返ってこない"
            line3 = "・計9マスを一気に候補から除外できる！"
            cardAccent = rgba(56, 189, 248, 0.95)
            captionText = "③ 近くに目標がいないと、音波は広がったまま何も跳ね返らない"
        default:
            badgeText = "探知妨害（ノイズ）"
            titleText = "気泡で音波が遮られる"
            line1 = "・海底噴火や熱水から激しい気泡が発生"
            line2 = "・ノイズで音波が乱れ、探知できない"
            line3 = "・噴火域や熱水の付近には要注意！"
            cardAccent = rgba(249, 115, 22, 0.95)
            captionText = "④ 海底噴火や熱水の気泡があると、ノイズで音波が遮られ探知できないことがある"
        }

        fillRoundedRect(
            ctx,
            rect: CGRect(x: 1354, y: 458, width: 476, height: 444),
            radius: 14,
            fill: rgba(15, 23, 42, 0.92 * alpha * pFade),
            stroke: cardAccent.copy(alpha: CGFloat(0.85 * alpha * pFade)),
            lineWidth: 2.2
        )

        fillRoundedRect(
            ctx,
            rect: CGRect(x: 1384, y: 492, width: 416, height: 54),
            radius: 10,
            fill: cardAccent.copy(alpha: CGFloat(0.24 * alpha * pFade)) ?? rgba(56, 189, 248, 0.24 * alpha),
            stroke: cardAccent.copy(alpha: CGFloat(0.9 * alpha * pFade)),
            lineWidth: 1.8
        )
        drawText(ctx, badgeText, x: 1592, y: 519, font: makeHeavyFont(size: 25), color: rgba(255, 255, 255, alpha * pFade), align: .center)

        drawText(ctx, titleText, x: 1386, y: 594, font: makeFont(size: 26, bold: true), color: rgba(248, 250, 252, alpha * pFade))
        drawText(ctx, line1, x: 1386, y: 662, font: makeFont(size: 21, bold: false), color: rgba(226, 232, 240, alpha * pFade))
        drawText(ctx, line2, x: 1386, y: 720, font: makeFont(size: 21, bold: false), color: rgba(226, 232, 240, alpha * pFade))
        drawText(ctx, line3, x: 1386, y: 778, font: makeFont(size: 21, bold: true), color: cardAccent.copy(alpha: CGFloat(alpha * pFade)) ?? rgba(125, 211, 252, alpha))

        drawBottomCaption(ctx, text: captionText, alpha: alpha * pFade, accentColor: cardAccent)
    }

    ctx.restoreGState()
}

// MARK: - ACT 4 (50.0s – 60.0s / 10.0s): Overhead 36-Sector Map & 3×3 Detection Range (Expanded!)

func drawAct4(_ ctx: CGContext, time: Double, alpha: Double) {
    guard alpha > 0.005 else { return }
    let t = time - 50.0 // 0.0 .. 10.0
    ctx.saveGState()

    drawTopStatusHeader(ctx, sectionTag: "STEP 3  作戦海図のルール", sectionTitle: "全36セクターと「3×3マス（計9区画）」の探知範囲", alpha: alpha)

    // Left/Center 6x6 Grid Panel (x: 74..1034, y: 104..936)
    let panelRect = CGRect(x: 74, y: 104, width: 960, height: 832)
    fillRoundedRect(ctx, rect: panelRect, radius: 18, fill: rgba(6, 17, 34, 0.95 * alpha), stroke: rgba(14, 165, 233, 0.55 * alpha), lineWidth: 2.0)

    drawText(ctx, "作戦海図 6×6 ＝ 全36セクター（※探知範囲の例）", x: 112, y: 146, font: makeFont(size: 23, bold: true), color: rgba(125, 211, 252, alpha))

    let gridX = 164.0
    let gridY = 198.0
    let cellW = 130.0
    let cellH = 112.0

    // Sample buoy dropped at (col=2, row=2) on clean abstract grid (no coordinate spoiler!)
    let dropCol = 2
    let dropRow = 2
    let dropCX = gridX + (Double(dropCol) + 0.5) * cellW
    let dropCY = gridY + (Double(dropRow) + 0.5) * cellH

    let dropP = easeOutCubic(progress(t, 1.5, 2.4))
    let rangeP = easeOutCubic(progress(t, 2.5, 3.9))

    // Draw 36 cells
    for r in 0..<6 {
        for c in 0..<6 {
            let cx = gridX + Double(c) * cellW
            let cy = gridY + Double(r) * cellH
            let rect = CGRect(x: cx, y: cy, width: cellW, height: cellH)

            let isCenter = (c == dropCol && r == dropRow)
            let isAdj = (!isCenter && abs(c - dropCol) <= 1 && abs(r - dropRow) <= 1)

            var fillC = rgba(10, 26, 48, 0.72 * alpha)
            var strokeC = rgba(14, 165, 233, 0.35 * alpha)
            var lw = 1.2

            if isCenter && dropP > 0.01 {
                fillC = rgba(2, 132, 199, 0.72 * dropP * alpha)
                strokeC = rgba(125, 211, 252, 0.95 * dropP * alpha)
                lw = 2.6
            } else if isAdj && rangeP > 0.01 {
                fillC = rgba(12, 74, 110, 0.75 * rangeP * alpha)
                strokeC = rgba(56, 189, 248, 0.85 * rangeP * alpha)
                lw = 2.0
            }

            ctx.setFillColor(fillC)
            ctx.fill(rect)
            ctx.setStrokeColor(strokeC)
            ctx.setLineWidth(CGFloat(lw))
            ctx.stroke(rect)

            if isCenter && dropP > 0.5 {
                drawText(ctx, "投下", x: cx + cellW * 0.5, y: cy + cellH * 0.5 - 10, font: makeHeavyFont(size: 23), color: rgba(255, 255, 255, alpha * dropP), align: .center)
                drawText(ctx, "（直下）", x: cx + cellW * 0.5, y: cy + cellH * 0.5 + 18, font: makeFont(size: 16, bold: true), color: rgba(224, 242, 254, alpha * dropP), align: .center)
            } else if isAdj && rangeP > 0.4 {
                drawText(ctx, "探知", x: cx + cellW * 0.5, y: cy + cellH * 0.5, font: makeFont(size: 20, bold: true), color: rgba(186, 230, 253, alpha * rangeP), align: .center)
            }
        }
    }

    // Outer 6x6 border
    ctx.setStrokeColor(rgba(56, 189, 248, 0.85 * alpha))
    ctx.setLineWidth(2.6)
    ctx.stroke(CGRect(x: gridX, y: gridY, width: cellW * 6, height: cellH * 6))

    // 3x3 highlight outer frame
    if rangeP > 0.01 {
        let box3 = CGRect(x: gridX + Double(dropCol - 1) * cellW, y: gridY + Double(dropRow - 1) * cellH, width: cellW * 3, height: cellH * 3)
        ctx.setStrokeColor(rgba(125, 211, 252, 0.98 * rangeP * alpha))
        ctx.setLineWidth(4.0)
        ctx.stroke(box3)
    }

    // Expanding sonar ring from dropped buoy
    if t > 1.8 {
        let rAge = (t - 1.8).truncatingRemainder(dividingBy: 2.6)
        let rp = clamp(rAge / 2.2)
        let rad = rp * 235.0
        ctx.setStrokeColor(rgba(125, 211, 252, (1.0 - rp) * 0.9 * alpha))
        ctx.setLineWidth(3.2)
        ctx.addEllipse(in: CGRect(x: dropCX - rad, y: dropCY - rad, width: rad * 2, height: rad * 2))
        ctx.strokePath()
    }

    // Dimension callout on cell (0, 5) bottom-left: "1区画 = 約20km四方"
    let dimX = gridX
    let dimY = gridY + 6.0 * cellH + 22.0
    ctx.setStrokeColor(rgba(56, 189, 248, 0.9 * alpha))
    ctx.setLineWidth(2.0)
    ctx.move(to: CGPoint(x: dimX, y: dimY)); ctx.addLine(to: CGPoint(x: dimX + cellW, y: dimY))
    ctx.move(to: CGPoint(x: dimX, y: dimY - 7)); ctx.addLine(to: CGPoint(x: dimX, y: dimY + 7))
    ctx.move(to: CGPoint(x: dimX + cellW, y: dimY - 7)); ctx.addLine(to: CGPoint(x: dimX + cellW, y: dimY + 7))
    ctx.strokePath()
    drawText(ctx, "1区画 ＝ 約20km × 約20km", x: dimX + cellW + 18, y: dimY, font: makeFont(size: 19, bold: true), color: rgba(186, 230, 253, alpha))

    // Helicopter flies in to drop sample buoy, then drifts slightly aside so "投下（直下）" stays 100% readable
    let flyP = easeInOutCubic(progress(t, 0.2, 1.35))
    let driftP = easeOutCubic(progress(t, 1.55, 2.4))
    let hx = lerp(gridX + 40, dropCX, flyP) + lerp(0.0, 108.0, driftP)
    let hy = lerp(gridY + 620, dropCY, flyP) + lerp(0.0, -76.0, driftP)
    drawHelicopterTopDown(ctx, x: hx, y: hy, headingRad: 0.55, scale: 0.92, time: time, rotorSpeed: 24.0, alpha: alpha)

    // Right Rule Explanation Panel (x: 1066..1846, y: 104..936)
    fillRoundedRect(ctx, rect: CGRect(x: 1066, y: 104, width: 780, height: 832), radius: 18, fill: rgba(8, 21, 40, 0.94 * alpha), stroke: rgba(56, 189, 248, 0.45 * alpha), lineWidth: 2.0)

    drawText(ctx, "ソノブイ1基の有効探知範囲", x: 1110, y: 162, font: makeHeavyFont(size: 32), color: rgba(255, 255, 255, alpha))

    // Big highlight badge: "計9セクター（3×3区画）"
    fillRoundedRect(ctx, rect: CGRect(x: 1110, y: 214, width: 692, height: 112), radius: 14, fill: rgba(12, 74, 110, 0.72 * alpha), stroke: rgba(56, 189, 248, 0.95 * alpha), lineWidth: 2.4)
    drawText(ctx, "計 9セクター（3×3区画）を同時に探知", x: 1456, y: 256, font: makeHeavyFont(size: 31), color: rgba(224, 242, 254, alpha), align: .center)
    drawText(ctx, "投下した1マス ＋ 縦・横・斜めの周囲8マス", x: 1456, y: 298, font: makeFont(size: 21, bold: true), color: rgba(125, 211, 252, alpha), align: .center)

    // Legend breakdown boxes
    let legItems: [(CGColor, CGColor, String, String)] = [
        (rgba(2, 132, 199, 0.85 * alpha), rgba(125, 211, 252, 0.95 * alpha), "中心：投下セクター（1マス）", "真下に目標がいれば「直下捕捉」で位置確定！"),
        (rgba(12, 74, 110, 0.85 * alpha), rgba(56, 189, 248, 0.85 * alpha), "周囲：隣接セクター（8マス）", "縦・横・斜め1マス圏内なら「周囲から反響あり」"),
        (rgba(15, 23, 42, 0.95 * alpha), rgba(71, 85, 105, 0.85 * alpha), "外側のセクター（範囲外）", "探知範囲に届かず反応しない（消去法に活用可能）")
    ]
    for (idx, it) in legItems.enumerated() {
        let ly = 368.0 + Double(idx) * 144.0
        fillRoundedRect(ctx, rect: CGRect(x: 1110, y: ly, width: 692, height: 120), radius: 14, fill: rgba(15, 23, 42, 0.88 * alpha), stroke: rgba(51, 65, 85, 0.85 * alpha), lineWidth: 1.5)
        fillRoundedRect(ctx, rect: CGRect(x: 1138, y: ly + 32, width: 56, height: 56), radius: 8, fill: it.0, stroke: it.1, lineWidth: 2.2)
        drawText(ctx, it.2, x: 1216, y: ly + 44, font: makeFont(size: 24, bold: true), color: rgba(248, 250, 252, alpha))
        drawText(ctx, it.3, x: 1216, y: ly + 82, font: makeFont(size: 19, bold: false), color: rgba(203, 213, 225, alpha))
    }

    // Bottom info tip inside right panel
    fillRoundedRect(ctx, rect: CGRect(x: 1110, y: 816, width: 692, height: 84), radius: 12, fill: rgba(6, 40, 68, 0.8 * alpha), stroke: rgba(56, 189, 248, 0.6 * alpha), lineWidth: 1.5)
    drawText(ctx, "※ ただし、噴火口や熱水（気泡）の周辺ではノイズで探知が妨害される", x: 1456, y: 858, font: makeFont(size: 19, bold: true), color: rgba(253, 186, 116, alpha), align: .center)

    drawBottomCaption(ctx, text: "作戦海域は全36セクター。1基で「投下地点＋周囲8マス（3×3）」を探知できる", alpha: alpha)
    ctx.restoreGState()
}

// MARK: - ACT 5 (60.0s – 65.5s / 5.5s): 3 Sonobuoys Dropped ONE BY ONE (Rule Contrast Only)

func drawAct5(_ ctx: CGContext, time: Double, alpha: Double) {
    guard alpha > 0.005 else { return }
    let t = time - 60.0 // 0.0 .. 5.5
    ctx.saveGState()

    drawTopStatusHeader(ctx, sectionTag: "STEP 4  重要ルール", sectionTitle: "ソノブイ3基を「1つずつ順番に」投下して絞り込む", alpha: alpha)

    let p = fadeWindow(t, inStart: 0.0, inEnd: 0.45, outStart: 5.0, outEnd: 5.5)

    // Left Card: × All 3 at once
    fillRoundedRect(ctx, rect: CGRect(x: 96, y: 158, width: 810, height: 720), radius: 22, fill: rgba(48, 12, 22, 0.88 * alpha * p), stroke: rgba(244, 63, 94, 0.85 * alpha * p), lineWidth: 2.6)
    fillRoundedRect(ctx, rect: CGRect(x: 366, y: 198, width: 270, height: 54), radius: 12, fill: rgba(159, 18, 57, 0.9 * alpha * p))
    drawText(ctx, "×  NG（一括投下）", x: 501, y: 225, font: makeHeavyFont(size: 26), color: rgba(255, 255, 255, alpha * p), align: .center)

    drawText(ctx, "3基を一度にまとめて落とす", x: 501, y: 312, font: makeHeavyFont(size: 36), color: rgba(254, 202, 202, alpha * p), align: .center)

    // Visual of 3 buoys dropping simultaneously with giant red X
    for k in 0..<3 {
        let bx = 321.0 + Double(k) * 180.0
        let by = 480.0
        fillRoundedRect(ctx, rect: CGRect(x: bx - 44, y: by - 56, width: 88, height: 112), radius: 14, fill: rgba(30, 41, 59, 0.9 * alpha * p), stroke: rgba(248, 113, 113, 0.7 * alpha * p), lineWidth: 2.0)
        fillRoundedRect(ctx, rect: CGRect(x: bx - 12, y: by - 32, width: 24, height: 52), radius: 5, fill: rgba(250, 204, 21, 0.75 * alpha * p))
        drawText(ctx, "\(k + 1)基目", x: bx, y: by + 38, font: makeFont(size: 18, bold: true), color: rgba(203, 213, 225, alpha * p), align: .center)
    }
    // Big X slash over them
    ctx.saveGState()
    ctx.setStrokeColor(rgba(239, 68, 68, 0.9 * alpha * p))
    ctx.setLineWidth(12.0)
    ctx.setLineCap(.round)
    ctx.move(to: CGPoint(x: 380, y: 405)); ctx.addLine(to: CGPoint(x: 622, y: 555))
    ctx.move(to: CGPoint(x: 622, y: 405)); ctx.addLine(to: CGPoint(x: 380, y: 555))
    ctx.strokePath()
    ctx.restoreGState()

    drawText(ctx, "結果を見る前に3基すべて使い切ってしまい、", x: 501, y: 668, font: makeFont(size: 24, bold: true), color: rgba(254, 202, 202, alpha * p), align: .center)
    drawText(ctx, "反響を活かして狙いを絞り込むことができない", x: 501, y: 710, font: makeFont(size: 24, bold: false), color: rgba(252, 165, 165, alpha * p), align: .center)

    // Right Card: ○ One by one
    let okP = easeOutCubic(progress(t, 0.55, 1.2))
    fillRoundedRect(ctx, rect: CGRect(x: 1014, y: 158, width: 810, height: 720), radius: 22, fill: rgba(8, 36, 62, 0.94 * alpha * p * okP), stroke: rgba(56, 189, 248, 0.98 * alpha * p * okP), lineWidth: 3.0)
    fillRoundedRect(ctx, rect: CGRect(x: 1244, y: 198, width: 350, height: 54), radius: 12, fill: rgba(2, 132, 199, 0.95 * alpha * p * okP))
    drawText(ctx, "○  OK（1基ずつ順番に）", x: 1419, y: 225, font: makeHeavyFont(size: 26), color: rgba(255, 255, 255, alpha * p * okP), align: .center)

    drawText(ctx, "1つずつ投下し、結果を見て次を決める", x: 1419, y: 312, font: makeHeavyFont(size: 34), color: rgba(224, 242, 254, alpha * p * okP), align: .center)

    // 3 sequential step boxes with arrows
    let seqLabels = [("1基目", "投下 → 結果"), ("2基目", "絞る → 投下"), ("3基目", "狙い → 特定")]
    for k in 0..<3 {
        let bx = 1179.0 + Double(k) * 240.0
        let by = 480.0
        fillRoundedRect(ctx, rect: CGRect(x: bx - 84, y: by - 64, width: 168, height: 128), radius: 16, fill: rgba(12, 74, 110, 0.85 * alpha * p * okP), stroke: rgba(56, 189, 248, 0.95 * alpha * p * okP), lineWidth: 2.2)
        fillRoundedRect(ctx, rect: CGRect(x: bx - 12, y: by - 46, width: 24, height: 42), radius: 5, fill: rgba(250, 204, 21, 0.96 * alpha * p * okP))
        drawText(ctx, seqLabels[k].0, x: bx, y: by + 14, font: makeHeavyFont(size: 22), color: rgba(255, 255, 255, alpha * p * okP), align: .center)
        drawText(ctx, seqLabels[k].1, x: bx, y: by + 42, font: makeFont(size: 16, bold: true), color: rgba(186, 230, 253, alpha * p * okP), align: .center)

        if k < 2 {
            drawText(ctx, "▶", x: bx + 120, y: by, font: makeHeavyFont(size: 28), color: rgba(56, 189, 248, 0.95 * alpha * p * okP), align: .center)
        }
    }

    drawText(ctx, "1基目の反響を確認して全員で相談し、", x: 1419, y: 668, font: makeFont(size: 25, bold: true), color: rgba(224, 242, 254, alpha * p * okP), align: .center)
    drawText(ctx, "2基目・3基目の投下ポイントを決めていく！", x: 1419, y: 710, font: makeFont(size: 25, bold: true), color: rgba(125, 211, 252, alpha * p * okP), align: .center)

    drawBottomCaption(ctx, text: "使えるソノブイは計3基。一括ではなく「1基ずつ順番に」投下する", alpha: alpha * p)

    ctx.restoreGState()
}

// MARK: - ACT 6 (65.5s – 70.0s): Closing — ONLY Large "作戦開始"

func drawAct6(_ ctx: CGContext, time: Double, alpha: Double) {
    guard alpha > 0.005 else { return }
    let t = time - 65.5 // 0.0 .. 4.5
    ctx.saveGState()

    // Subtle deep-sea concentric radar backdrop (no text or clutter!)
    let cx = W * 0.5
    let cy = H * 0.5
    for r in [180.0, 340.0, 500.0, 680.0] {
        ctx.setStrokeColor(rgba(56, 189, 248, 0.14 * alpha))
        ctx.setLineWidth(1.5)
        ctx.addEllipse(in: CGRect(x: cx - r, y: cy - r, width: r * 2, height: r * 2))
        ctx.strokePath()
    }

    // Expanding sonar wave from center
    let pingP = easeOutCubic(progress(t, 0.3, 3.6))
    let pingR = 60.0 + pingP * 760.0
    ctx.setStrokeColor(rgba(56, 189, 248, (1.0 - pingP) * 0.65 * alpha))
    ctx.setLineWidth(3.5)
    ctx.addEllipse(in: CGRect(x: cx - pingR, y: cy - pingR, width: pingR * 2, height: pingR * 2))
    ctx.strokePath()

    // Center ambient glow
    let titleP = easeOutCubic(progress(t, 0.2, 1.1))
    let scale = lerp(0.92, 1.0, titleP)

    drawRadialGlow(ctx, cx: cx, cy: cy, radius: 460, inner: rgba(14, 165, 233, 0.28 * alpha * titleP), outer: rgba(14, 165, 233, 0.0))

    // Sleek horizontal accent bars above and below
    let lineW = 340.0 * titleP
    ctx.setStrokeColor(rgba(56, 189, 248, 0.85 * alpha * titleP))
    ctx.setLineWidth(3.0)
    ctx.move(to: CGPoint(x: cx - lineW, y: cy - 110)); ctx.addLine(to: CGPoint(x: cx + lineW, y: cy - 110))
    ctx.move(to: CGPoint(x: cx - lineW, y: cy + 110)); ctx.addLine(to: CGPoint(x: cx + lineW, y: cy + 110))
    ctx.strokePath()

    // ONLY "作戦開始" displayed large and bold
    ctx.saveGState()
    ctx.translateBy(x: CGFloat(cx), y: CGFloat(cy))
    ctx.scaleBy(x: CGFloat(scale), y: CGFloat(scale))
    drawText(
        ctx, "作戦開始",
        x: 0, y: 0,
        font: makeHeavyFont(size: 132),
        color: rgba(255, 255, 255, alpha * titleP),
        align: .center,
        tracking: 18.0,
        strokeColor: rgba(56, 189, 248, 0.65 * alpha * titleP),
        strokeWidth: -2.0
    )
    ctx.restoreGState()

    ctx.restoreGState()
}

// MARK: - Main Frame Renderer

func renderFrame(_ ctx: CGContext, time: Double) {
    let gridA = time >= 65.5 ? 0.16 : 0.28
    drawTacticalBackdrop(ctx, time: time, gridAlpha: gridA)

    // Smooth cross-fades between acts (Total 70.0s: Intro 8s, STEP1 11s, STEP2 31s, STEP3 10s, STEP4 5.5s, Closing 4.5s)
    let a1 = fadeWindow(time, inStart: 0.0, inEnd: 0.5, outStart: 7.5, outEnd: 8.2)
    let a2 = fadeWindow(time, inStart: 7.8, inEnd: 8.4, outStart: 18.5, outEnd: 19.2)
    let a3 = fadeWindow(time, inStart: 18.8, inEnd: 19.4, outStart: 49.5, outEnd: 50.2)
    let a4 = fadeWindow(time, inStart: 49.8, inEnd: 50.4, outStart: 59.5, outEnd: 60.2)
    let a5 = fadeWindow(time, inStart: 59.8, inEnd: 60.4, outStart: 65.0, outEnd: 65.7)
    let a6 = fadeWindow(time, inStart: 65.3, inEnd: 66.0, outStart: 69.2, outEnd: 70.0)

    if a1 > 0.001 { drawAct1(ctx, time: time, alpha: a1) }
    if a2 > 0.001 { drawAct2(ctx, time: time, alpha: a2) }
    if a3 > 0.001 { drawAct3(ctx, time: time, alpha: a3) }
    if a4 > 0.001 { drawAct4(ctx, time: time, alpha: a4) }
    if a5 > 0.001 { drawAct5(ctx, time: time, alpha: a5) }
    if a6 > 0.001 { drawAct6(ctx, time: time, alpha: a6) }
}

// MARK: - Procedural Stereo Soundscape & SFX Synthesizer (48kHz Stereo Float32)

struct AudioRNG {
    var state: UInt64
    mutating func nextUniform() -> Double {
        state = state &* 6364136223846793005 &+ 1442695040888963407
        return Double(state >> 11) / Double(1 << 53) * 2.0 - 1.0
    }
}

func addSonarPing(_ buf: inout [Float], at t0: Double, freq: Double = 1480.0, dur: Double = 1.15, gain: Double = 0.24, pan: Double = 0.0) {
    let start = max(0, Int(t0 * SAMPLE_RATE))
    let end = min(TOTAL_AUDIO_FRAMES, Int((t0 + dur) * SAMPLE_RATE))
    let gL = Float(gain * sqrt(0.5 * (1.0 - pan)))
    let gR = Float(gain * sqrt(0.5 * (1.0 + pan)))
    for i in start..<end {
        let dt = Double(i - start) / SAMPLE_RATE
        let env = (1.0 - exp(-dt / 0.006)) * exp(-dt / (dur * 0.28))
        let tone = sin(2.0 * Double.pi * freq * dt) + 0.25 * sin(2.0 * Double.pi * (freq * 2.0) * dt) * exp(-dt * 8.0)
        let s = Float(tone * env)
        buf[i * 2] += s * gL
        buf[i * 2 + 1] += s * gR
    }
}

func addChime(_ buf: inout [Float], at t0: Double, freqs: [Double], dur: Double = 0.38, gain: Double = 0.16) {
    for (idx, f) in freqs.enumerated() {
        let s0 = t0 + Double(idx) * 0.09
        let start = max(0, Int(s0 * SAMPLE_RATE))
        let end = min(TOTAL_AUDIO_FRAMES, Int((s0 + dur) * SAMPLE_RATE))
        for i in start..<end {
            let dt = Double(i - start) / SAMPLE_RATE
            let env = (1.0 - exp(-dt / 0.005)) * exp(-dt / (dur * 0.35))
            let s = Float(sin(2.0 * Double.pi * f * dt) * env * gain)
            buf[i * 2] += s
            buf[i * 2 + 1] += s
        }
    }
}

func addSplash(_ buf: inout [Float], at t0: Double, gain: Double = 0.20) {
    var rng = AudioRNG(state: 777123)
    let start = max(0, Int(t0 * SAMPLE_RATE))
    let dur = 0.65
    let end = min(TOTAL_AUDIO_FRAMES, Int((t0 + dur) * SAMPLE_RATE))
    var lp: Double = 0.0
    for i in start..<end {
        let dt = Double(i - start) / SAMPLE_RATE
        let env = (1.0 - exp(-dt / 0.015)) * exp(-dt / 0.16)
        let n = rng.nextUniform()
        lp = lp * 0.86 + n * 0.14
        let plop = sin(2.0 * Double.pi * lerp(180.0, 520.0, min(1.0, dt * 8.0)) * dt) * exp(-dt * 18.0) * 0.55
        let s = Float((lp * 1.4 + plop) * env * gain)
        buf[i * 2] += s
        buf[i * 2 + 1] += s
    }
}

func addBubbleNoise(_ buf: inout [Float], from t0: Double, to t1: Double, gain: Double = 0.18) {
    var rng = AudioRNG(state: 987654321)
    let start = max(0, Int(t0 * SAMPLE_RATE))
    let end = min(TOTAL_AUDIO_FRAMES, Int(t1 * SAMPLE_RATE))
    var lp1: Double = 0.0
    var lp2: Double = 0.0
    for i in start..<end {
        let t = Double(i) / SAMPLE_RATE
        let env = fadeWindow(t, inStart: t0, inEnd: t0 + 0.35, outStart: t1 - 0.45, outEnd: t1)
        let n = rng.nextUniform()
        lp1 = lp1 * 0.92 + n * 0.08
        lp2 = lp2 * 0.72 + n * 0.28
        let crackle = (lp2 - lp1) * (0.65 + 0.35 * sin(t * 37.0))
        let rumble = sin(2.0 * Double.pi * 68.0 * t) * 0.35 + sin(2.0 * Double.pi * 103.0 * t) * 0.2
        let s = Float((lp1 * 0.8 + crackle * 1.3 + rumble * 0.45) * env * gain)
        buf[i * 2] += s * 0.95
        buf[i * 2 + 1] += s * 1.05
    }
}

func synthesizeStereoAudio() -> [Float] {
    var stereo = [Float](repeating: 0.0, count: TOTAL_AUDIO_FRAMES * 2)
    var rngL = AudioRNG(state: 112233)
    var rngR = AudioRNG(state: 445566)
    var lpL = 0.0
    var lpR = 0.0

    // 1. Subtle deep-ocean tactical ambient pad + soft rhythmic pulse
    for i in 0..<TOTAL_AUDIO_FRAMES {
        let t = Double(i) / SAMPLE_RATE
        let masterEnv = fadeWindow(t, inStart: 0.0, inEnd: 1.0, outStart: DURATION - 1.4, outEnd: DURATION)

        // Warm deep minor chord drone (D2 + A2 + F3 + C4 very soft)
        let f1 = sin(2.0 * Double.pi * 73.42 * t)
        let f2 = sin(2.0 * Double.pi * 110.00 * t) * 0.55
        let f3 = sin(2.0 * Double.pi * 174.61 * t + 0.4 * sin(t * 0.5)) * 0.25
        let f4 = sin(2.0 * Double.pi * 261.63 * t) * 0.14 * (0.5 + 0.5 * sin(t * 0.35))
        let slowPulse = 0.82 + 0.18 * sin(2.0 * Double.pi * 0.5 * t)
        let pad = (f1 + f2 + f3 + f4) * 0.055 * slowPulse

        // Soft underwater current hiss
        lpL = lpL * 0.985 + rngL.nextUniform() * 0.015
        lpR = lpR * 0.985 + rngR.nextUniform() * 0.015

        var heliL = 0.0
        var heliR = 0.0
        // Helicopter rotor thrum during Act 2 flight (8.2..19.2)
        if t >= 8.2 && t <= 19.2 {
            let hEnv: Double
            if t < 11.4 {
                hEnv = fadeWindow(t, inStart: 8.2, inEnd: 8.8, outStart: 11.0, outEnd: 11.4) * 0.9
            } else if t < 14.3 {
                hEnv = 0.22 // idling on deck during refuel
            } else {
                hEnv = fadeWindow(t, inStart: 14.1, inEnd: 14.8, outStart: 18.5, outEnd: 19.2) * 0.95
            }
            let bladeRate = (t >= 11.4 && t < 14.3) ? 7.5 : 15.5
            let chop = pow(0.5 + 0.5 * sin(2.0 * Double.pi * bladeRate * t), 2.4)
            let rotorTone = (sin(2.0 * Double.pi * 92.0 * t) * 0.55 + lpL * 2.4) * chop * 0.08 * hEnv
            heliL = rotorTone
            heliR = rotorTone * 0.92
        }

        let sL = Float((pad + lpL * 0.06 + heliL) * masterEnv)
        let sR = Float((pad + lpR * 0.06 + heliR) * masterEnv)
        stereo[i * 2] = sL
        stereo[i * 2 + 1] = sR
    }

    // 2. Synchronized Sound Effects
    // Act 1 (0..8s): boot sonar ping
    addSonarPing(&stereo, at: 0.9, freq: 1320.0, dur: 1.35, gain: 0.18)

    // Act 2 (8..19s): Akitsushima refuel completion chime (t = 6.2 -> time = 14.2s)
    addChime(&stereo, at: 14.2, freqs: [587.3, 880.0, 1174.7], dur: 0.45, gain: 0.16)

    // Act 3A (19..26s): sonobuoy splash (20.5s) + 2 active sonar pings (22.5s, 24.2s)
    addSplash(&stereo, at: 20.5, gain: 0.22)
    addSonarPing(&stereo, at: 22.5, freq: 1480.0, dur: 1.35, gain: 0.24)
    addSonarPing(&stereo, at: 24.2, freq: 1480.0, dur: 1.35, gain: 0.22)

    // Act 3B (26..50s): 4 distinct acoustic patterns — 6.0s EACH (2 clear cycles per pattern!)
    // Pattern 1 (Direct hit, 26..32s): 2 ping -> fast strong echo cycles
    addSonarPing(&stereo, at: 26.35, freq: 1480.0, dur: 1.0, gain: 0.24)
    addSonarPing(&stereo, at: 27.35, freq: 1760.0, dur: 1.05, gain: 0.26)
    addChime(&stereo, at: 28.1, freqs: [880.0, 1318.5], dur: 0.35, gain: 0.13)
    addSonarPing(&stereo, at: 29.15, freq: 1480.0, dur: 1.0, gain: 0.22)
    addSonarPing(&stereo, at: 30.15, freq: 1760.0, dur: 1.05, gain: 0.24)

    // Pattern 2 (Adjacent, 32..38s): 2 ping -> delayed softer echo cycles (panned slightly right)
    addSonarPing(&stereo, at: 32.35, freq: 1480.0, dur: 1.05, gain: 0.24, pan: -0.15)
    addSonarPing(&stereo, at: 33.95, freq: 1380.0, dur: 1.05, gain: 0.17, pan: 0.35)
    addSonarPing(&stereo, at: 35.15, freq: 1480.0, dur: 1.05, gain: 0.22, pan: -0.15)
    addSonarPing(&stereo, at: 36.75, freq: 1380.0, dur: 1.05, gain: 0.16, pan: 0.35)

    // Pattern 3 (No return, 38..44s): 2 pings -> silence (no echo!)
    addSonarPing(&stereo, at: 38.35, freq: 1480.0, dur: 1.25, gain: 0.22)
    addSonarPing(&stereo, at: 41.15, freq: 1480.0, dur: 1.25, gain: 0.20)

    // Pattern 4 (Volcanic / thermal bubbles, 44..50s): pings swallowed by bubble noise
    addSonarPing(&stereo, at: 44.35, freq: 1480.0, dur: 0.75, gain: 0.22)
    addSonarPing(&stereo, at: 47.15, freq: 1480.0, dur: 0.75, gain: 0.20)
    addBubbleNoise(&stereo, from: 44.8, to: 49.5, gain: 0.20)

    // Act 4 (50..60s): 3x3 map scan pings (52.0s, 55.2s)
    addSonarPing(&stereo, at: 52.0, freq: 1480.0, dur: 1.35, gain: 0.22)
    addSonarPing(&stereo, at: 55.2, freq: 1480.0, dur: 1.35, gain: 0.20)

    // Act 5 (60..65.5s): rule contrast chime
    addChime(&stereo, at: 60.6, freqs: [659.3, 987.8], dur: 0.42, gain: 0.15)

    // Act 6 (65.5..70s): Closing "作戦開始" deep resonant ping
    addSonarPing(&stereo, at: 65.8, freq: 1174.7, dur: 2.6, gain: 0.24)
    addSonarPing(&stereo, at: 65.8, freq: 587.3, dur: 2.8, gain: 0.14)

    // Soft limiter
    for i in 0..<stereo.count {
        stereo[i] = Float(tanh(Double(stereo[i]) * 1.15) * 0.92)
    }
    return stereo
}

// MARK: - Bitmap Context, PNG Preview & Deadlock-Free Interleaved MP4 Encoder

func createBitmapContext() -> (CGContext, UnsafeMutableRawPointer, Int) {
    let width = Int(W)
    let height = Int(H)
    let bytesPerRow = width * 4
    let rawData = UnsafeMutableRawPointer.allocate(byteCount: bytesPerRow * height, alignment: 64)
    let colorSpace = CGColorSpace(name: CGColorSpace.sRGB)!
    let bitmapInfo = CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue
    let ctx = CGContext(
        data: rawData,
        width: width,
        height: height,
        bitsPerComponent: 8,
        bytesPerRow: bytesPerRow,
        space: colorSpace,
        bitmapInfo: bitmapInfo
    )!
    ctx.translateBy(x: 0, y: CGFloat(height))
    ctx.scaleBy(x: 1.0, y: -1.0)
    return (ctx, rawData, bytesPerRow)
}

func savePNG(_ ctx: CGContext, to url: URL) throws {
    guard let image = ctx.makeImage(),
          let dest = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil) else {
        throw NSError(domain: "VideoGen", code: 1)
    }
    CGImageDestinationAddImage(dest, image, nil)
    if !CGImageDestinationFinalize(dest) {
        throw NSError(domain: "VideoGen", code: 2)
    }
}

func makeAudioSampleBuffer(from interleavedStereo: [Float], startFrame: Int, frameCount: Int, formatDesc: CMAudioFormatDescription) throws -> CMSampleBuffer {
    let byteCount = frameCount * 2 * MemoryLayout<Float>.size
    var blockBufferOut: CMBlockBuffer?
    let status1 = CMBlockBufferCreateWithMemoryBlock(
        allocator: kCFAllocatorDefault,
        memoryBlock: nil,
        blockLength: byteCount,
        blockAllocator: kCFAllocatorDefault,
        customBlockSource: nil,
        offsetToData: 0,
        dataLength: byteCount,
        flags: kCMBlockBufferAssureMemoryNowFlag,
        blockBufferOut: &blockBufferOut
    )
    guard status1 == kCMBlockBufferNoErr, let blockBuffer = blockBufferOut else {
        throw NSError(domain: "AudioGen", code: Int(status1))
    }

    try interleavedStereo.withUnsafeBufferPointer { ptr in
        guard let base = ptr.baseAddress else { throw NSError(domain: "AudioGen", code: 2) }
        let srcPtr = UnsafeRawPointer(base.advanced(by: startFrame * 2))
        let st = CMBlockBufferReplaceDataBytes(with: srcPtr, blockBuffer: blockBuffer, offsetIntoDestination: 0, dataLength: byteCount)
        if st != kCMBlockBufferNoErr { throw NSError(domain: "AudioGen", code: Int(st)) }
    }

    var timing = CMSampleTimingInfo(
        duration: CMTime(value: 1, timescale: Int32(SAMPLE_RATE)),
        presentationTimeStamp: CMTime(value: CMTimeValue(startFrame), timescale: Int32(SAMPLE_RATE)),
        decodeTimeStamp: .invalid
    )
    var sampleBufferOut: CMSampleBuffer?
    let status2 = CMSampleBufferCreate(
        allocator: kCFAllocatorDefault,
        dataBuffer: blockBuffer,
        dataReady: true,
        makeDataReadyCallback: nil,
        refcon: nil,
        formatDescription: formatDesc,
        sampleCount: frameCount,
        sampleTimingEntryCount: 1,
        sampleTimingArray: &timing,
        sampleSizeEntryCount: 0,
        sampleSizeArray: nil,
        sampleBufferOut: &sampleBufferOut
    )
    guard status2 == noErr, let sbuf = sampleBufferOut else {
        throw NSError(domain: "AudioGen", code: Int(status2))
    }
    return sbuf
}

func encodeMP4(to outputURL: URL) throws {
    if FileManager.default.fileExists(atPath: outputURL.path) {
        try FileManager.default.removeItem(at: outputURL)
    }
    try FileManager.default.createDirectory(at: outputURL.deletingLastPathComponent(), withIntermediateDirectories: true)

    let writer = try AVAssetWriter(outputURL: outputURL, fileType: .mp4)

    let videoSettings: [String: Any] = [
        AVVideoCodecKey: AVVideoCodecType.h264,
        AVVideoWidthKey: Int(W),
        AVVideoHeightKey: Int(H),
        AVVideoCompressionPropertiesKey: [
            AVVideoAverageBitRateKey: 1_500_000,
            AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
            AVVideoMaxKeyFrameIntervalKey: 60
        ]
    ]
    let videoInput = AVAssetWriterInput(mediaType: .video, outputSettings: videoSettings)
    videoInput.expectsMediaDataInRealTime = false

    let sourceBufferAttrs: [String: Any] = [
        kCVPixelBufferPixelFormatTypeKey as String: Int(kCVPixelFormatType_32BGRA),
        kCVPixelBufferWidthKey as String: Int(W),
        kCVPixelBufferHeightKey as String: Int(H)
    ]
    let adaptor = AVAssetWriterInputPixelBufferAdaptor(
        assetWriterInput: videoInput,
        sourcePixelBufferAttributes: sourceBufferAttrs
    )

    let audioSettings: [String: Any] = [
        AVFormatIDKey: kAudioFormatMPEG4AAC,
        AVSampleRateKey: SAMPLE_RATE,
        AVNumberOfChannelsKey: 2,
        AVEncoderBitRateKey: 128_000
    ]
    let audioInput = AVAssetWriterInput(mediaType: .audio, outputSettings: audioSettings)
    audioInput.expectsMediaDataInRealTime = false

    var asbd = AudioStreamBasicDescription(
        mSampleRate: SAMPLE_RATE,
        mFormatID: kAudioFormatLinearPCM,
        mFormatFlags: kAudioFormatFlagIsFloat | kAudioFormatFlagIsPacked,
        mBytesPerPacket: 8,
        mFramesPerPacket: 1,
        mBytesPerFrame: 8,
        mChannelsPerFrame: 2,
        mBitsPerChannel: 32,
        mReserved: 0
    )
    var audioFormatDescOut: CMAudioFormatDescription?
    guard CMAudioFormatDescriptionCreate(
        allocator: kCFAllocatorDefault,
        asbd: &asbd,
        layoutSize: 0,
        layout: nil,
        magicCookieSize: 0,
        magicCookie: nil,
        extensions: nil,
        formatDescriptionOut: &audioFormatDescOut
    ) == noErr, let audioFormatDesc = audioFormatDescOut else {
        throw NSError(domain: "AudioGen", code: 99)
    }

    guard writer.canAdd(videoInput), writer.canAdd(audioInput) else {
        throw NSError(domain: "VideoGen", code: 10)
    }
    writer.add(videoInput)
    writer.add(audioInput)

    print("Synthesizing 70s stereo audio (BGM + sonar/helo SFX) ...")
    fflush(stdout)
    let stereoSamples = synthesizeStereoAudio()
    print("Audio ready (\(TOTAL_AUDIO_FRAMES) frames). Starting MP4 muxing ...")
    fflush(stdout)

    guard writer.startWriting() else {
        throw writer.error ?? NSError(domain: "VideoGen", code: 11)
    }
    writer.startSession(atSourceTime: .zero)

    let (ctx, rawData, srcBytesPerRow) = createBitmapContext()
    defer { rawData.deallocate() }

    var vFrame = 0
    var aFrame = 0
    let audioChunkFrames = 4800
    var videoMarkedDone = false
    var audioMarkedDone = false
    var idleCycles = 0
    let maxIdleCycles = 12_000

    while !videoMarkedDone || !audioMarkedDone {
        if writer.status == .failed || writer.status == .cancelled {
            throw writer.error ?? NSError(domain: "VideoGen", code: 17)
        }
        let vReady = !videoMarkedDone && videoInput.isReadyForMoreMediaData
        let aReady = !audioMarkedDone && audioInput.isReadyForMoreMediaData

        if !vReady && !aReady {
            idleCycles += 1
            if idleCycles >= maxIdleCycles {
                throw NSError(domain: "VideoGen", code: 18)
            }
            Thread.sleep(forTimeInterval: 0.005)
            continue
        }
        idleCycles = 0

        let vTime = videoMarkedDone ? Double.greatestFiniteMagnitude : (Double(vFrame) / Double(FPS))
        let aTime = audioMarkedDone ? Double.greatestFiniteMagnitude : (Double(aFrame) / SAMPLE_RATE)
        let feedVideo = (vReady && aReady) ? (vTime <= aTime) : vReady

        if feedVideo {
            try autoreleasepool {
                ctx.saveGState()
                renderFrame(ctx, time: vTime)
                ctx.restoreGState()

                guard let pool = adaptor.pixelBufferPool else { throw NSError(domain: "VideoGen", code: 12) }
                var pixelBufferOut: CVPixelBuffer?
                guard CVPixelBufferPoolCreatePixelBuffer(nil, pool, &pixelBufferOut) == kCVReturnSuccess,
                      let pixelBuffer = pixelBufferOut else {
                    throw NSError(domain: "VideoGen", code: 13)
                }

                CVPixelBufferLockBaseAddress(pixelBuffer, [])
                if let dstBase = CVPixelBufferGetBaseAddress(pixelBuffer) {
                    let dstBytesPerRow = CVPixelBufferGetBytesPerRow(pixelBuffer)
                    let height = Int(H)
                    if dstBytesPerRow == srcBytesPerRow {
                        memcpy(dstBase, rawData, srcBytesPerRow * height)
                    } else {
                        for row in 0..<height {
                            memcpy(dstBase.advanced(by: row * dstBytesPerRow), rawData.advanced(by: row * srcBytesPerRow), srcBytesPerRow)
                        }
                    }
                }
                CVPixelBufferUnlockBaseAddress(pixelBuffer, [])

                let pts = CMTime(value: CMTimeValue(vFrame), timescale: FPS)
                if !adaptor.append(pixelBuffer, withPresentationTime: pts) {
                    throw writer.error ?? NSError(domain: "VideoGen", code: 14)
                }
            }
            vFrame += 1
            if vFrame % 150 == 0 || vFrame == TOTAL_FRAMES {
                let pct = Int(Double(vFrame) * 100.0 / Double(TOTAL_FRAMES))
                print(String(format: "Progress: %3d%% (video %d/%d)", pct, vFrame, TOTAL_FRAMES))
                fflush(stdout)
            }
            if vFrame >= TOTAL_FRAMES {
                videoInput.markAsFinished()
                videoMarkedDone = true
            }
        } else {
            try autoreleasepool {
                let count = min(audioChunkFrames, TOTAL_AUDIO_FRAMES - aFrame)
                let sbuf = try makeAudioSampleBuffer(from: stereoSamples, startFrame: aFrame, frameCount: count, formatDesc: audioFormatDesc)
                if !audioInput.append(sbuf) {
                    throw writer.error ?? NSError(domain: "AudioGen", code: 15)
                }
                aFrame += count
            }
            if aFrame >= TOTAL_AUDIO_FRAMES {
                audioInput.markAsFinished()
                audioMarkedDone = true
            }
        }
    }

    let sema = DispatchSemaphore(value: 0)
    writer.finishWriting { sema.signal() }
    sema.wait()

    if writer.status != .completed {
        throw writer.error ?? NSError(domain: "VideoGen", code: 16)
    }
}

// MARK: - CLI Entrypoint

let args = CommandLine.arguments
if let idx = args.firstIndex(of: "--preview-frames"), idx + 1 < args.count {
    let dirURL = URL(fileURLWithPath: args[idx + 1])
    try FileManager.default.createDirectory(at: dirURL, withIntermediateDirectories: true)
    let (ctx, rawData, _) = createBitmapContext()
    defer { rawData.deallocate() }

    let sampleTimes: [Double] = [5.5, 13.5, 24.0, 28.5, 34.8, 41.0, 46.8, 55.5, 62.5, 67.8]
    for (i, t) in sampleTimes.enumerated() {
        ctx.saveGState()
        renderFrame(ctx, time: t)
        ctx.restoreGState()
        let out = dirURL.appendingPathComponent(String(format: "day3_preview_%02d_t%.1fs.png", i + 1, t))
        try savePNG(ctx, to: out)
        print("Saved preview: \(out.path)")
    }
} else {
    let outPath: String
    if let idx = args.firstIndex(of: "--output"), idx + 1 < args.count {
        outPath = args[idx + 1]
    } else {
        outPath = "assets/scenarios/project-deep-sea/releases/videos/day3_sonobuoy_briefing.mp4"
    }
    print("Encoding 1920x1080 30fps MP4 (70s, 48kHz stereo audio) to \(outPath) ...")
    try encodeMP4(to: URL(fileURLWithPath: outPath))
    print("Done: \(outPath)")
}
