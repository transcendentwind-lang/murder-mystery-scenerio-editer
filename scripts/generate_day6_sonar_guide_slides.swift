import Foundation
import CoreGraphics
import CoreText
import ImageIO
import UniformTypeIdentifiers

// MARK: - Canvas & Helpers

let W: Double = 1920.0
let H: Double = 1080.0

func rgba(_ r: Int, _ g: Int, _ b: Int, _ a: Double = 1.0) -> CGColor {
    return CGColor(
        colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!,
        components: [CGFloat(r) / 255.0, CGFloat(g) / 255.0, CGFloat(b) / 255.0, CGFloat(a)]
    )!
}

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
    let line = CTLineCreateWithAttributedString(NSAttributedString(string: text, attributes: attrs))
    var ascent: CGFloat = 0, descent: CGFloat = 0, leading: CGFloat = 0
    let width = CTLineGetTypographicBounds(line, &ascent, &descent, &leading)
    return CGSize(width: width, height: ascent + descent)
}

enum TextAlign { case left, center, right }

func drawText(
    _ ctx: CGContext,
    _ text: String,
    x: Double,
    y: Double,
    font: CTFont,
    color: CGColor,
    align: TextAlign = .left,
    tracking: Double = 0.0
) {
    let attrs: [NSAttributedString.Key: Any] = [
        NSAttributedString.Key(kCTFontAttributeName as String): font,
        NSAttributedString.Key(kCTForegroundColorAttributeName as String): color,
        NSAttributedString.Key(kCTKernAttributeName as String): NSNumber(value: tracking)
    ]
    let line = CTLineCreateWithAttributedString(NSAttributedString(string: text, attributes: attrs))
    var ascent: CGFloat = 0, descent: CGFloat = 0, leading: CGFloat = 0
    let width = Double(CTLineGetTypographicBounds(line, &ascent, &descent, &leading))

    var drawX = x
    if align == .center { drawX = x - width * 0.5 }
    else if align == .right { drawX = x - width }
    let baselineY = y + Double(ascent - descent) * 0.5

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
    ctx.drawRadialGradient(grad, startCenter: CGPoint(x: cx, y: cy), startRadius: 0, endCenter: CGPoint(x: cx, y: cy), endRadius: CGFloat(radius), options: [])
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

func drawNumberPin(_ ctx: CGContext, cx: Double, cy: Double, num: String, fill: CGColor = rgba(14, 165, 233, 0.98), radius: Double = 24.0) {
    drawRadialGlow(ctx, cx: cx, cy: cy, radius: radius * 1.9, inner: fill.copy(alpha: 0.45) ?? fill, outer: rgba(0, 0, 0, 0.0))
    ctx.saveGState()
    ctx.setFillColor(fill)
    ctx.addEllipse(in: CGRect(x: cx - radius, y: cy - radius, width: radius * 2, height: radius * 2))
    ctx.fillPath()
    ctx.setStrokeColor(rgba(255, 255, 255, 0.95))
    ctx.setLineWidth(2.6)
    ctx.addEllipse(in: CGRect(x: cx - radius, y: cy - radius, width: radius * 2, height: radius * 2))
    ctx.strokePath()
    drawText(ctx, num, x: cx, y: cy, font: makeHeavyFont(size: radius * 1.05), color: rgba(255, 255, 255, 1.0), align: .center)
    ctx.restoreGState()
}

// MARK: - Shared Slide Chrome (16:9 Venue Projector Layout)

func drawSlideBackdrop(_ ctx: CGContext, slideNumber: Int, title: String, accentColor: CGColor = rgba(56, 189, 248, 0.95)) {
    drawLinearGradient(
        ctx,
        rect: CGRect(x: 0, y: 0, width: W, height: H),
        colors: [rgba(4, 11, 24, 1.0), rgba(7, 21, 40, 1.0), rgba(3, 10, 22, 1.0)],
        locations: [0.0, 0.5, 1.0],
        start: CGPoint(x: 0, y: 0),
        end: CGPoint(x: 0, y: H)
    )

    // Subtle ocean tactical grid
    ctx.saveGState()
    ctx.setStrokeColor(rgba(56, 189, 248, 0.055))
    ctx.setLineWidth(1.0)
    var gx = 80.0
    while gx < W {
        ctx.move(to: CGPoint(x: gx, y: 0)); ctx.addLine(to: CGPoint(x: gx, y: H))
        gx += 80.0
    }
    var gy = 80.0
    while gy < H {
        ctx.move(to: CGPoint(x: 0, y: gy)); ctx.addLine(to: CGPoint(x: W, y: gy))
        gy += 80.0
    }
    ctx.strokePath()
    ctx.restoreGState()

    drawRadialGlow(ctx, cx: W * 0.5, cy: H * 0.5, radius: 1200, inner: rgba(14, 165, 233, 0.05), outer: rgba(2, 6, 14, 0.5))

    // Top Header Bar (y: 0..92)
    ctx.setFillColor(rgba(5, 14, 28, 0.92))
    ctx.fill(CGRect(x: 0, y: 0, width: W, height: 92))
    ctx.setStrokeColor(accentColor.copy(alpha: 0.45) ?? rgba(56, 189, 248, 0.45))
    ctx.setLineWidth(2.0)
    ctx.move(to: CGPoint(x: 0, y: 92)); ctx.addLine(to: CGPoint(x: W, y: 92))
    ctx.strokePath()

    // Left badge
    let badgeText = "DAY 6  アプリ操作ガイド"
    let badgeFont = makeFont(size: 21, bold: true)
    let badgeW = Double(measureText(badgeText, font: badgeFont, tracking: 1.0).width) + 44.0
    fillRoundedRect(
        ctx,
        rect: CGRect(x: 48, y: 22, width: badgeW, height: 48),
        radius: 10,
        fill: rgba(12, 74, 110, 0.85),
        stroke: accentColor.copy(alpha: 0.85),
        lineWidth: 1.8
    )
    drawText(ctx, badgeText, x: 48 + badgeW * 0.5, y: 46, font: badgeFont, color: rgba(224, 242, 254, 1.0), align: .center, tracking: 1.0)

    // Main Slide Title
    drawText(ctx, title, x: 48 + badgeW + 28, y: 46, font: makeHeavyFont(size: 33), color: rgba(255, 255, 255, 1.0))

    // Right Slide Indicator (1 / 3 + 3 dots)
    let indX = W - 210.0
    for i in 1...3 {
        let dx = indX + Double(i - 1) * 28.0
        let active = (i == slideNumber)
        ctx.setFillColor(active ? accentColor : rgba(71, 85, 105, 0.8))
        let r = active ? 8.0 : 5.5
        ctx.addEllipse(in: CGRect(x: dx - r, y: 46 - r, width: r * 2, height: r * 2))
        ctx.fillPath()
    }
    drawText(ctx, "\(slideNumber) / 3", x: W - 48, y: 46, font: makeMonoFont(size: 24, bold: true), color: rgba(186, 230, 253, 0.95), align: .right)
}

func drawPhoneShell(_ ctx: CGContext, rect: CGRect, borderColor: CGColor = rgba(56, 189, 248, 0.55)) {
    // Outer smartphone bezel
    fillRoundedRect(
        ctx,
        rect: rect,
        radius: 38,
        fill: rgba(9, 18, 34, 0.98),
        stroke: borderColor,
        lineWidth: 3.0,
        shadowColor: rgba(0, 0, 0, 0.6),
        shadowBlur: 28
    )
    // Inner screen frame
    let inner = rect.insetBy(dx: 16, dy: 16)
    fillRoundedRect(ctx, rect: inner, radius: 26, fill: rgba(3, 10, 21, 1.0), stroke: rgba(30, 41, 59, 0.9), lineWidth: 1.5)
    // Top subtle speaker notch
    fillRoundedRect(ctx, rect: CGRect(x: rect.midX - 58, y: rect.minY + 26, width: 116, height: 12), radius: 6, fill: rgba(30, 41, 59, 0.95))
}

// MARK: - SLIDE 1 / 3: Basic Operation (Tap Sound 1 & 2 -> Pattern Bar -> Start Simulation)

func renderSlide1(_ ctx: CGContext) {
    drawSlideBackdrop(ctx, slideNumber: 1, title: "① 音を選んでシミュレーションを実行する")

    // Left Smartphone Mockup (x: 84..704, y: 126..1034)
    let phoneRect = CGRect(x: 84, y: 126, width: 620, height: 908)
    drawPhoneShell(ctx, rect: phoneRect)

    let sx = Double(phoneRect.minX) + 34.0
    let sw = Double(phoneRect.width) - 68.0

    // Phone App Title Strip
    drawText(ctx, "クジラ音響言語解析システム", x: Double(phoneRect.midX), y: 184, font: makeFont(size: 20, bold: true), color: rgba(125, 211, 252, 0.95), align: .center)

    // Mini Behavior Monitor Box (idle state)
    fillRoundedRect(ctx, rect: CGRect(x: sx, y: 212, width: sw, height: 106), radius: 14, fill: rgba(10, 22, 42, 0.95), stroke: rgba(51, 65, 85, 0.85), lineWidth: 1.5)
    drawText(ctx, "【クジラの行動観測モニター】", x: Double(phoneRect.midX), y: 244, font: makeFont(size: 17, bold: true), color: rgba(148, 163, 184, 0.95), align: .center)
    drawText(ctx, "音を選んで「シミュレーション開始」を押すと反応を表示", x: Double(phoneRect.midX), y: 280, font: makeFont(size: 16, bold: false), color: rgba(100, 116, 139, 0.95), align: .center)

    // ③ Main CTA Button: シミュレーション開始
    let simRect = CGRect(x: sx, y: 334, width: sw, height: 68)
    drawLinearGradient(ctx, rect: simRect, colors: [rgba(8, 145, 178, 1.0), rgba(13, 148, 136, 1.0), rgba(79, 70, 229, 1.0)], locations: [0.0, 0.5, 1.0], start: CGPoint(x: simRect.minX, y: simRect.midY), end: CGPoint(x: simRect.maxX, y: simRect.midY))
    fillRoundedRect(ctx, rect: simRect, radius: 14, fill: rgba(0, 0, 0, 0.0), stroke: rgba(125, 211, 252, 0.98), lineWidth: 2.8)
    drawText(ctx, "▶  シミュレーション開始", x: Double(simRect.midX), y: Double(simRect.midY), font: makeHeavyFont(size: 26), color: rgba(255, 255, 255, 1.0), align: .center)

    // ② Sequence Queue Bar: 発信するクリック音パターン
    let barRect = CGRect(x: sx, y: 422, width: sw, height: 136)
    fillRoundedRect(ctx, rect: barRect, radius: 14, fill: rgba(8, 26, 50, 0.96), stroke: rgba(56, 189, 248, 0.92), lineWidth: 2.4)
    drawText(ctx, "発信するクリック音パターン", x: sx + 18, y: 450, font: makeFont(size: 18, bold: true), color: rgba(125, 211, 252, 1.0))

    // Mini utility pills inside bar
    let miniBtns = ["1つ戻す", "クリア", "TOPへ戻る"]
    for (idx, lbl) in miniBtns.enumerated() {
        let bx = sx + sw - 266.0 + Double(idx) * 86.0
        fillRoundedRect(ctx, rect: CGRect(x: bx, y: 435, width: 80, height: 30), radius: 6, fill: idx == 2 ? rgba(12, 74, 110, 0.9) : rgba(30, 41, 59, 0.95), stroke: idx == 2 ? rgba(56, 189, 248, 0.8) : rgba(71, 85, 105, 0.8), lineWidth: 1.2)
        drawText(ctx, lbl, x: bx + 40, y: 450, font: makeFont(size: 13, bold: true), color: rgba(224, 242, 254, 0.95), align: .center)
    }

    // Selected slot chips: [1. 音 #01] + [2. 音 #02]
    fillRoundedRect(ctx, rect: CGRect(x: sx + 16, y: 482, width: sw - 32, height: 58), radius: 10, fill: rgba(15, 23, 42, 0.95), stroke: rgba(51, 65, 85, 0.8), lineWidth: 1.2)
    fillRoundedRect(ctx, rect: CGRect(x: sx + 28, y: 492, width: 210, height: 38), radius: 8, fill: rgba(49, 46, 129, 0.9), stroke: rgba(129, 140, 248, 0.9), lineWidth: 1.6)
    drawText(ctx, "1.  音 #01", x: sx + 133, y: 511, font: makeFont(size: 19, bold: true), color: rgba(255, 255, 255, 1.0), align: .center)
    drawText(ctx, "＋", x: sx + 258, y: 511, font: makeHeavyFont(size: 22), color: rgba(56, 189, 248, 1.0), align: .center)
    fillRoundedRect(ctx, rect: CGRect(x: sx + 278, y: 492, width: 210, height: 38), radius: 8, fill: rgba(49, 46, 129, 0.9), stroke: rgba(129, 140, 248, 0.9), lineWidth: 1.6)
    drawText(ctx, "2.  音 #02", x: sx + 383, y: 511, font: makeFont(size: 19, bold: true), color: rgba(255, 255, 255, 1.0), align: .center)

    // ① Sound List Cards (音 #01 and 音 #02)
    drawText(ctx, "クリック音一覧", x: sx + 4, y: 584, font: makeFont(size: 19, bold: true), color: rgba(226, 232, 240, 0.95))

    let cardW = (sw - 16.0) * 0.5
    let soundCards: [(String, String, Bool)] = [
        ("音 #01", "【未解明：？？？】", true),
        ("音 #02", "【未解明：？？？】", true)
    ]
    for (idx, sc) in soundCards.enumerated() {
        let cx = sx + Double(idx) * (cardW + 16.0)
        let cy = 608.0
        fillRoundedRect(ctx, rect: CGRect(x: cx, y: cy, width: cardW, height: 226), radius: 14, fill: rgba(15, 23, 42, 0.96), stroke: rgba(56, 189, 248, 0.72), lineWidth: 2.0)

        // Top row: code + 試聴
        fillRoundedRect(ctx, rect: CGRect(x: cx + 14, y: cy + 14, width: 88, height: 30), radius: 6, fill: rgba(2, 6, 23, 0.95), stroke: rgba(71, 85, 105, 0.9), lineWidth: 1.2)
        drawText(ctx, sc.0, x: cx + 58, y: cy + 29, font: makeMonoFont(size: 16, bold: true), color: rgba(125, 211, 252, 1.0), align: .center)

        fillRoundedRect(ctx, rect: CGRect(x: cx + cardW - 86, y: cy + 14, width: 72, height: 30), radius: 7, fill: rgba(30, 41, 59, 0.95), stroke: rgba(56, 189, 248, 0.5), lineWidth: 1.2)
        drawText(ctx, "♪ 試聴", x: cx + cardW - 50, y: cy + 29, font: makeFont(size: 14, bold: true), color: rgba(125, 211, 252, 1.0), align: .center)

        // Middle unknown label
        drawText(ctx, sc.1, x: cx + 16, y: cy + 78, font: makeFont(size: 17, bold: true), color: rgba(148, 163, 184, 0.9))

        // Select button (highlighted!)
        fillRoundedRect(ctx, rect: CGRect(x: cx + 14, y: cy + 114, width: cardW - 28, height: 46), radius: 9, fill: rgba(8, 145, 178, 0.96), stroke: rgba(186, 230, 253, 0.95), lineWidth: 2.0)
        drawText(ctx, "＋ この音を選択する", x: cx + cardW * 0.5, y: cy + 137, font: makeFont(size: 18, bold: true), color: rgba(255, 255, 255, 1.0), align: .center)

        // Assign Japanese button
        fillRoundedRect(ctx, rect: CGRect(x: cx + 14, y: cy + 172, width: cardW - 28, height: 38), radius: 8, fill: rgba(49, 46, 129, 0.45), stroke: rgba(99, 102, 241, 0.65), lineWidth: 1.3)
        drawText(ctx, "日本語をあてはめる", x: cx + cardW * 0.5, y: cy + 191, font: makeFont(size: 15, bold: true), color: rgba(199, 210, 254, 0.95), align: .center)
    }

    // Hint of lower cards scrolling below
    for idx in 0..<2 {
        let cx = sx + Double(idx) * (cardW + 16.0)
        fillRoundedRect(ctx, rect: CGRect(x: cx, y: 852, width: cardW, height: 130), radius: 14, fill: rgba(15, 23, 42, 0.55), stroke: rgba(51, 65, 85, 0.5), lineWidth: 1.2)
        drawText(ctx, "音 #0\(idx + 3)", x: cx + 24, y: 886, font: makeMonoFont(size: 16, bold: true), color: rgba(100, 116, 139, 0.75))
    }

    // Numbered callout pins on phone mockup
    drawNumberPin(ctx, cx: Double(phoneRect.maxX) - 6, cy: 745, num: "1", fill: rgba(14, 165, 233, 0.98))
    drawNumberPin(ctx, cx: Double(phoneRect.maxX) - 6, cy: 490, num: "2", fill: rgba(99, 102, 241, 0.98))
    drawNumberPin(ctx, cx: Double(phoneRect.maxX) - 6, cy: 368, num: "3", fill: rgba(13, 148, 136, 0.98))

    // Right Column: 3 Large Readable Step Cards (x: 764..1856)
    let rightX = 764.0
    let rightW = 1092.0

    let stepData: [(String, String, [String], CGColor)] = [
        (
            "1",
            "音1・音2の「この音を選択する」をタップ",
            [
                "一覧から試したい音の「＋ この音を選択する」を順番に押します。"
            ],
            rgba(14, 165, 233, 0.95)
        ),
        (
            "2",
            "再生予約バー（発信パターン）に並ぶ",
            [
                "選んだ音が「発信するクリック音パターン」に自動で追加されます。",
                "「1つ戻す」「クリア」で修正でき、「TOPへ戻る」ですぐ戻れます。"
            ],
            rgba(99, 102, 241, 0.95)
        ),
        (
            "3",
            "「シミュレーション開始」ボタンを押す",
            [
                "音が再生予約されると「シミュレーション開始」ボタンが押せるようになります。"
            ],
            rgba(16, 185, 129, 0.95)
        )
    ]

    for (idx, st) in stepData.enumerated() {
        let cy = 148.0 + Double(idx) * 296.0
        fillRoundedRect(
            ctx,
            rect: CGRect(x: rightX, y: cy, width: rightW, height: 264),
            radius: 20,
            fill: rgba(9, 24, 46, 0.95),
            stroke: st.3.copy(alpha: 0.72),
            lineWidth: 2.4,
            shadowColor: rgba(0, 0, 0, 0.4),
            shadowBlur: 18
        )

        // Left colored accent bar inside card
        fillRoundedRect(ctx, rect: CGRect(x: rightX + 20, y: cy + 28, width: 8, height: 208), radius: 4, fill: st.3)

        // Step badge
        fillRoundedRect(ctx, rect: CGRect(x: rightX + 48, y: cy + 36, width: 132, height: 48), radius: 10, fill: st.3.copy(alpha: 0.24) ?? st.3, stroke: st.3, lineWidth: 2.0)
        drawText(ctx, "STEP \(st.0)", x: rightX + 114, y: cy + 60, font: makeMonoFont(size: 24, bold: true), color: rgba(255, 255, 255, 1.0), align: .center)

        // Title
        drawText(ctx, st.1, x: rightX + 202, y: cy + 60, font: makeHeavyFont(size: 34), color: rgba(255, 255, 255, 1.0))

        // Main description lines (uniform normal body size across all steps)
        if st.2.count == 1 {
            drawText(ctx, st.2[0], x: rightX + 52, y: cy + 166, font: makeFont(size: 27, bold: true), color: rgba(224, 242, 254, 1.0))
        } else {
            drawText(ctx, st.2[0], x: rightX + 52, y: cy + 144, font: makeFont(size: 27, bold: true), color: rgba(224, 242, 254, 1.0))
            drawText(ctx, st.2[1], x: rightX + 52, y: cy + 198, font: makeFont(size: 27, bold: true), color: rgba(224, 242, 254, 1.0))
        }
    }
}

// MARK: - SLIDE 2 / 3: Success vs Failure + Assign Japanese Meanings

func renderSlide2(_ ctx: CGContext) {
    drawSlideBackdrop(ctx, slideNumber: 2, title: "② 結果の見方と、未知の音に日本語をあてはめる")

    // TOP HALF: Success vs Failure Comparison Cards (y: 126..568)
    let cardH = 434.0
    let cardW = 876.0

    // Left Card: SUCCESS (成立した場合)
    let lx = 64.0
    let ty = 126.0
    fillRoundedRect(
        ctx,
        rect: CGRect(x: lx, y: ty, width: cardW, height: cardH),
        radius: 22,
        fill: rgba(7, 36, 54, 0.95),
        stroke: rgba(52, 211, 153, 0.9),
        lineWidth: 2.8,
        shadowColor: rgba(0, 0, 0, 0.45),
        shadowBlur: 20
    )

    fillRoundedRect(ctx, rect: CGRect(x: lx + 34, y: ty + 30, width: 394, height: 54), radius: 12, fill: rgba(6, 95, 70, 0.92), stroke: rgba(52, 211, 153, 0.95), lineWidth: 1.8)
    drawText(ctx, "○  成功した場合（成立）", x: lx + 231, y: ty + 57, font: makeHeavyFont(size: 27), color: rgba(236, 253, 245, 1.0), align: .center)

    // Mini Monitor Preview (Success)
    fillRoundedRect(ctx, rect: CGRect(x: lx + 34, y: ty + 100, width: cardW - 68, height: 140), radius: 14, fill: rgba(4, 15, 28, 0.96), stroke: rgba(16, 185, 129, 0.7), lineWidth: 2.0)
    fillRoundedRect(ctx, rect: CGRect(x: lx + 58, y: ty + 118, width: 256, height: 34), radius: 8, fill: rgba(6, 78, 59, 0.85), stroke: rgba(52, 211, 153, 0.8), lineWidth: 1.4)
    drawText(ctx, "クジラのアクション", x: lx + 186, y: ty + 135, font: makeFont(size: 19, bold: true), color: rgba(167, 243, 208, 1.0), align: .center)
    drawText(ctx, "音と波形が再生され、クジラの具体的な行動が表示される！", x: lx + 58, y: ty + 186, font: makeHeavyFont(size: 25), color: rgba(255, 255, 255, 1.0))
    drawText(ctx, "（例：特定の方向へ動く・群れで反応を見せる 等）", x: lx + 58, y: ty + 219, font: makeFont(size: 20, bold: false), color: rgba(167, 243, 208, 0.9))

    // Key points
    drawText(ctx, "・正しい語順と組み合わせだと、", x: lx + 40, y: ty + 278, font: makeFont(size: 26, bold: true), color: rgba(236, 253, 245, 1.0))
    drawText(ctx, "　音に反応したクジラの行動がわかる", x: lx + 40, y: ty + 314, font: makeFont(size: 26, bold: true), color: rgba(236, 253, 245, 1.0))
    drawText(ctx, "・過去の音と行動の記録であり、", x: lx + 40, y: ty + 364, font: makeFont(size: 25, bold: false), color: rgba(186, 230, 253, 0.95))
    drawText(ctx, "　実際にクジラが行動するわけではありません", x: lx + 40, y: ty + 400, font: makeFont(size: 25, bold: false), color: rgba(186, 230, 253, 0.95))

    // Right Card: FAILURE (失敗した場合)
    let rx = 980.0
    fillRoundedRect(
        ctx,
        rect: CGRect(x: rx, y: ty, width: cardW, height: cardH),
        radius: 22,
        fill: rgba(24, 18, 32, 0.94),
        stroke: rgba(148, 163, 184, 0.65),
        lineWidth: 2.4,
        shadowColor: rgba(0, 0, 0, 0.45),
        shadowBlur: 20
    )

    fillRoundedRect(ctx, rect: CGRect(x: rx + 34, y: ty + 30, width: 410, height: 54), radius: 12, fill: rgba(51, 65, 85, 0.92), stroke: rgba(148, 163, 184, 0.85), lineWidth: 1.8)
    drawText(ctx, "×  失敗した場合（不成立）", x: rx + 239, y: ty + 57, font: makeHeavyFont(size: 27), color: rgba(241, 245, 249, 1.0), align: .center)

    // Mini Monitor Preview (Failure)
    fillRoundedRect(ctx, rect: CGRect(x: rx + 34, y: ty + 106, width: cardW - 68, height: 146), radius: 14, fill: rgba(10, 14, 24, 0.96), stroke: rgba(100, 116, 139, 0.7), lineWidth: 1.8)
    fillRoundedRect(ctx, rect: CGRect(x: rx + 58, y: ty + 126, width: 224, height: 34), radius: 8, fill: rgba(51, 65, 85, 0.85), stroke: rgba(148, 163, 184, 0.75), lineWidth: 1.2)
    drawText(ctx, "× パターン不一致", x: rx + 170, y: ty + 143, font: makeFont(size: 19, bold: true), color: rgba(226, 232, 240, 1.0), align: .center)
    drawText(ctx, "「クジラは反応していない」と表示される", x: rx + 58, y: ty + 196, font: makeHeavyFont(size: 25), color: rgba(226, 232, 240, 1.0))
    drawText(ctx, "クジラの行動が変わることはありません", x: rx + 58, y: ty + 230, font: makeFont(size: 20, bold: false), color: rgba(148, 163, 184, 0.95))

    // Key points
    drawText(ctx, "・意味をなさない組み合わせでは、クジラの行動は変わらない", x: rx + 40, y: ty + 306, font: makeFont(size: 26, bold: true), color: rgba(241, 245, 249, 1.0))
    drawText(ctx, "・語順が逆のときも反応しないため、順番を入れ替えて試そう", x: rx + 40, y: ty + 362, font: makeFont(size: 25, bold: false), color: rgba(203, 213, 225, 0.95))

    // BOTTOM HALF: Wide Feature Card — 日本語をあてはめる (y: 598..1016)
    let by = 598.0
    let bw = 1792.0
    let bh = 418.0
    fillRoundedRect(
        ctx,
        rect: CGRect(x: 64, y: by, width: bw, height: bh),
        radius: 22,
        fill: rgba(10, 22, 46, 0.96),
        stroke: rgba(129, 140, 248, 0.85),
        lineWidth: 2.6,
        shadowColor: rgba(0, 0, 0, 0.45),
        shadowBlur: 20
    )

    // Header
    fillRoundedRect(ctx, rect: CGRect(x: 98, y: by + 30, width: 326, height: 48), radius: 10, fill: rgba(67, 56, 202, 0.85), stroke: rgba(165, 180, 252, 0.9), lineWidth: 1.6)
    drawText(ctx, "未知の音を整理する機能", x: 261, y: by + 54, font: makeHeavyFont(size: 23), color: rgba(255, 255, 255, 1.0), align: .center)
    drawText(ctx, "わかった音は「日本語をあてはめる」ボタンから記録できる", x: 452, y: by + 54, font: makeHeavyFont(size: 32), color: rgba(255, 255, 255, 1.0))

    // 3-step visual flow inside bottom card
    let boxY = by + 114.0
    let boxH = 264.0
    let boxW = 524.0

    // Box 1: Unknown Card + Button
    let b1x = 98.0
    fillRoundedRect(ctx, rect: CGRect(x: b1x, y: boxY, width: boxW, height: boxH), radius: 16, fill: rgba(15, 23, 42, 0.95), stroke: rgba(99, 102, 241, 0.65), lineWidth: 1.8)
    drawText(ctx, "1. 未知の音のカードを確認", x: b1x + 26, y: boxY + 40, font: makeFont(size: 24, bold: true), color: rgba(199, 210, 254, 1.0))
    fillRoundedRect(ctx, rect: CGRect(x: b1x + 26, y: boxY + 74, width: boxW - 52, height: 162), radius: 12, fill: rgba(7, 15, 30, 0.96), stroke: rgba(71, 85, 105, 0.8), lineWidth: 1.4)
    drawText(ctx, "音 #03　　【未解明：？？？】", x: b1x + 48, y: boxY + 114, font: makeFont(size: 22, bold: true), color: rgba(148, 163, 184, 0.95))
    fillRoundedRect(ctx, rect: CGRect(x: b1x + 48, y: boxY + 154, width: boxW - 96, height: 58), radius: 10, fill: rgba(79, 70, 229, 0.92), stroke: rgba(199, 210, 254, 0.98), lineWidth: 2.2)
    drawText(ctx, "日本語をあてはめる", x: b1x + boxW * 0.5, y: boxY + 183, font: makeHeavyFont(size: 24), color: rgba(255, 255, 255, 1.0), align: .center)

    // Arrow 1 -> 2
    drawText(ctx, "▶", x: b1x + boxW + 38, y: boxY + boxH * 0.5, font: makeHeavyFont(size: 38), color: rgba(129, 140, 248, 0.95), align: .center)

    // Box 2: Candidate selection list
    let b2x = b1x + boxW + 76.0
    fillRoundedRect(ctx, rect: CGRect(x: b2x, y: boxY, width: boxW, height: boxH), radius: 16, fill: rgba(15, 23, 42, 0.95), stroke: rgba(99, 102, 241, 0.65), lineWidth: 1.8)
    drawText(ctx, "2. 候補一覧から意味を選ぶ", x: b2x + 26, y: boxY + 40, font: makeFont(size: 24, bold: true), color: rgba(199, 210, 254, 1.0))
    let cands = ["候補A", "候補B", "候補C", "候補D"]
    for (i, c) in cands.enumerated() {
        let col = i % 2
        let row = i / 2
        let cx = b2x + 28.0 + Double(col) * 238.0
        let cy = boxY + 84.0 + Double(row) * 78.0
        let isPicked = (i == 1)
        fillRoundedRect(ctx, rect: CGRect(x: cx, y: cy, width: 222, height: 60), radius: 10, fill: isPicked ? rgba(79, 70, 229, 0.85) : rgba(30, 41, 59, 0.9), stroke: isPicked ? rgba(199, 210, 254, 0.95) : rgba(71, 85, 105, 0.8), lineWidth: isPicked ? 2.2 : 1.2)
        drawText(ctx, isPicked ? "✓ \(c)（選択）" : c, x: cx + 111, y: cy + 30, font: makeFont(size: 21, bold: true), color: rgba(255, 255, 255, isPicked ? 1.0 : 0.78), align: .center)
    }

    // Arrow 2 -> 3
    drawText(ctx, "▶", x: b2x + boxW + 38, y: boxY + boxH * 0.5, font: makeHeavyFont(size: 38), color: rgba(52, 211, 153, 0.95), align: .center)

    // Box 3: Recorded card with Japanese label
    let b3x = b2x + boxW + 76.0
    fillRoundedRect(ctx, rect: CGRect(x: b3x, y: boxY, width: boxW, height: boxH), radius: 16, fill: rgba(8, 36, 46, 0.96), stroke: rgba(52, 211, 153, 0.85), lineWidth: 2.2)
    drawText(ctx, "3. 意味がカードに記録される！", x: b3x + 26, y: boxY + 40, font: makeFont(size: 24, bold: true), color: rgba(167, 243, 208, 1.0))
    fillRoundedRect(ctx, rect: CGRect(x: b3x + 26, y: boxY + 74, width: boxW - 52, height: 162), radius: 12, fill: rgba(6, 20, 34, 0.96), stroke: rgba(16, 185, 129, 0.75), lineWidth: 1.6)
    drawText(ctx, "音 #03", x: b3x + 48, y: boxY + 118, font: makeMonoFont(size: 21, bold: true), color: rgba(125, 211, 252, 1.0))
    fillRoundedRect(ctx, rect: CGRect(x: b3x + 144, y: boxY + 96, width: 256, height: 46), radius: 8, fill: rgba(6, 95, 70, 0.88), stroke: rgba(52, 211, 153, 0.95), lineWidth: 1.6)
    drawText(ctx, "あてはめた日本語", x: b3x + 272, y: boxY + 119, font: makeHeavyFont(size: 22), color: rgba(236, 253, 245, 1.0), align: .center)
    drawText(ctx, "選択バーにも日本語が表示され、見直しが楽に！", x: b3x + 48, y: boxY + 188, font: makeFont(size: 19, bold: true), color: rgba(224, 242, 254, 0.95))
}

// MARK: - SLIDE 3 / 3: "Abyss of Madness" Button (Time Extension & Deeper Understanding — NO Auto-Fill Spoiler!)

func renderSlide3(_ ctx: CGContext) {
    drawSlideBackdrop(ctx, slideNumber: 3, title: "③ 困ったときは「狂気の深淵」で時間を延長できる", accentColor: rgba(248, 113, 113, 0.95))

    // Subtle crimson ambiance behind left phone
    drawRadialGlow(ctx, cx: 400, cy: 620, radius: 460, inner: rgba(220, 38, 38, 0.16), outer: rgba(220, 38, 38, 0.0))

    // Left Smartphone Mockup — Bottom of Screen (x: 84..704, y: 126..1034)
    let phoneRect = CGRect(x: 84, y: 126, width: 620, height: 908)
    drawPhoneShell(ctx, rect: phoneRect, borderColor: rgba(248, 113, 113, 0.65))

    let sx = Double(phoneRect.minX) + 34.0
    let sw = Double(phoneRect.width) - 68.0

    drawText(ctx, "クリック音一覧（画面の一番下）", x: Double(phoneRect.midX), y: 184, font: makeFont(size: 20, bold: true), color: rgba(148, 163, 184, 0.9), align: .center)

    // Faded bottom cards above the abyss button to show scroll position
    let cardW = (sw - 16.0) * 0.5
    for idx in 0..<2 {
        let cx = sx + Double(idx) * (cardW + 16.0)
        fillRoundedRect(ctx, rect: CGRect(x: cx, y: 216, width: cardW, height: 146), radius: 14, fill: rgba(15, 23, 42, 0.65), stroke: rgba(51, 65, 85, 0.6), lineWidth: 1.4)
        drawText(ctx, "音 #2\(idx + 3)", x: cx + 22, y: 252, font: makeMonoFont(size: 17, bold: true), color: rgba(100, 116, 139, 0.8))
        drawText(ctx, "【未解明：？？？】", x: cx + 22, y: 292, font: makeFont(size: 16, bold: true), color: rgba(100, 116, 139, 0.7))
        fillRoundedRect(ctx, rect: CGRect(x: cx + 16, y: 316, width: cardW - 32, height: 32), radius: 7, fill: rgba(30, 41, 59, 0.65))
    }

    // Divider
    ctx.setStrokeColor(rgba(71, 85, 105, 0.7))
    ctx.setLineWidth(1.5)
    ctx.move(to: CGPoint(x: sx, y: 392)); ctx.addLine(to: CGPoint(x: sx + sw, y: 392))
    ctx.strokePath()

    // Highlighted Crimson "狂気の深淵" Button!
    let abyssRect = CGRect(x: sx, y: 420, width: sw, height: 102)
    drawRadialGlow(ctx, cx: Double(abyssRect.midX), cy: Double(abyssRect.midY), radius: 280, inner: rgba(220, 38, 38, 0.34), outer: rgba(220, 38, 38, 0.0))
    fillRoundedRect(
        ctx,
        rect: abyssRect,
        radius: 16,
        fill: rgba(69, 10, 10, 0.96),
        stroke: rgba(248, 113, 113, 0.98),
        lineWidth: 3.0
    )
    drawText(ctx, "狂気の深淵を覗き込み、", x: Double(abyssRect.midX), y: 454, font: makeHeavyFont(size: 24), color: rgba(254, 226, 226, 1.0), align: .center)
    drawText(ctx, "クジラの言語をより理解する", x: Double(abyssRect.midX), y: 490, font: makeHeavyFont(size: 24), color: rgba(254, 202, 202, 1.0), align: .center)

    // Down arrow to Confirmation Modal Preview inside phone
    drawText(ctx, "▼  タップすると確認画面が表示される", x: Double(phoneRect.midX), y: 564, font: makeFont(size: 18, bold: true), color: rgba(252, 165, 165, 0.92), align: .center)

    // Confirmation Dialog Mockup (Matching exact real app dialog!)
    let dlgRect = CGRect(x: sx + 14, y: 602, width: sw - 28, height: 344)
    fillRoundedRect(
        ctx,
        rect: dlgRect,
        radius: 20,
        fill: rgba(12, 18, 32, 0.98),
        stroke: rgba(239, 68, 68, 0.85),
        lineWidth: 2.6,
        shadowColor: rgba(220, 38, 38, 0.45),
        shadowBlur: 24
    )
    drawText(ctx, "狂気の深淵の確認", x: Double(dlgRect.minX) + 30, y: 648, font: makeHeavyFont(size: 24), color: rgba(248, 113, 113, 1.0))

    drawText(ctx, "狂気の深淵を覗き込み、", x: Double(dlgRect.minX) + 30, y: 704, font: makeFont(size: 21, bold: true), color: rgba(241, 245, 249, 1.0))
    drawText(ctx, "クジラの言語をより理解します。", x: Double(dlgRect.minX) + 30, y: 738, font: makeFont(size: 21, bold: true), color: rgba(241, 245, 249, 1.0))
    drawText(ctx, "検討時間が追加されますので", x: Double(dlgRect.minX) + 30, y: 780, font: makeFont(size: 21, bold: true), color: rgba(254, 202, 202, 1.0))
    drawText(ctx, "GMにもお知らせください。", x: Double(dlgRect.minX) + 30, y: 814, font: makeFont(size: 21, bold: true), color: rgba(254, 202, 202, 1.0))

    let btnW = (Double(dlgRect.width) - 76.0) * 0.5
    fillRoundedRect(ctx, rect: CGRect(x: Double(dlgRect.minX) + 28, y: 862, width: btnW, height: 54), radius: 12, fill: rgba(30, 41, 59, 0.95), stroke: rgba(100, 116, 139, 0.9), lineWidth: 1.6)
    drawText(ctx, "戻る", x: Double(dlgRect.minX) + 28 + btnW * 0.5, y: 889, font: makeHeavyFont(size: 22), color: rgba(226, 232, 240, 1.0), align: .center)

    fillRoundedRect(ctx, rect: CGRect(x: Double(dlgRect.minX) + 48 + btnW, y: 862, width: btnW, height: 54), radius: 12, fill: rgba(185, 28, 28, 0.96), stroke: rgba(252, 165, 165, 0.95), lineWidth: 2.0)
    drawText(ctx, "覗く", x: Double(dlgRect.minX) + 48 + btnW * 1.5, y: 889, font: makeHeavyFont(size: 22), color: rgba(255, 255, 255, 1.0), align: .center)

    // Numbered pin on Abyss button
    drawNumberPin(ctx, cx: Double(phoneRect.maxX) - 6, cy: 471, num: "!", fill: rgba(220, 38, 38, 0.98))

    // Right Column: 2 Large, Clean Point Cards (x: 764..1856)
    let rightX = 764.0
    let rightW = 1092.0

    let points: [(String, String?, [String], CGColor)] = [
        (
            "POINT 1",
            nil,
            [
                "画面の一番下の赤いボタンから",
                "「狂気の深淵」を覗ける"
            ],
            rgba(239, 68, 68, 0.95)
        ),
        (
            "POINT 2",
            "検討時間を延長し、理解を深める",
            [
                "このボタンを押すことで検討時間を延長でき、",
                "クジラの言語をより深く理解できるようになります。"
            ],
            rgba(249, 115, 22, 0.95)
        )
    ]

    for (idx, pt) in points.enumerated() {
        let cardH = 340.0
        let cy = 196.0 + Double(idx) * 394.0
        fillRoundedRect(
            ctx,
            rect: CGRect(x: rightX, y: cy, width: rightW, height: cardH),
            radius: 22,
            fill: rgba(16, 18, 32, 0.95),
            stroke: pt.3.copy(alpha: 0.72),
            lineWidth: 2.6,
            shadowColor: rgba(0, 0, 0, 0.45),
            shadowBlur: 18
        )

        fillRoundedRect(ctx, rect: CGRect(x: rightX + 22, y: cy + 32, width: 8, height: cardH - 64), radius: 4, fill: pt.3)

        fillRoundedRect(ctx, rect: CGRect(x: rightX + 52, y: cy + 38, width: 158, height: 52), radius: 10, fill: pt.3.copy(alpha: 0.22) ?? pt.3, stroke: pt.3, lineWidth: 2.0)
        drawText(ctx, pt.0, x: rightX + 131, y: cy + 64, font: makeMonoFont(size: 24, bold: true), color: rgba(255, 255, 255, 1.0), align: .center)

        if let heading = pt.1 {
            drawText(ctx, heading, x: rightX + 234, y: cy + 64, font: makeHeavyFont(size: 36), color: rgba(255, 255, 255, 1.0))
            drawText(ctx, pt.2[0], x: rightX + 56, y: cy + 168, font: makeFont(size: 30, bold: true), color: rgba(248, 250, 252, 1.0))
            drawText(ctx, pt.2[1], x: rightX + 56, y: cy + 232, font: makeFont(size: 30, bold: true), color: rgba(254, 202, 202, 1.0))
        } else {
            drawText(ctx, pt.2[0], x: rightX + 56, y: cy + 162, font: makeHeavyFont(size: 40), color: rgba(255, 255, 255, 1.0))
            drawText(ctx, pt.2[1], x: rightX + 56, y: cy + 232, font: makeHeavyFont(size: 40), color: rgba(254, 202, 202, 1.0))
        }
    }
}

// MARK: - PNG & 3-Page 16:9 Widescreen PDF Export

func createBitmapContext() -> (CGContext, UnsafeMutableRawPointer) {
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
    return (ctx, rawData)
}

func savePNG(_ image: CGImage, to url: URL) throws {
    try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
    guard let dest = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil) else {
        throw NSError(domain: "SlideGen", code: 1)
    }
    CGImageDestinationAddImage(dest, image, nil)
    if !CGImageDestinationFinalize(dest) {
        throw NSError(domain: "SlideGen", code: 2)
    }
}

func savePDF(images: [CGImage], to url: URL) throws {
    try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
    // 16:9 widescreen PDF page (960pt x 540pt -> exact 2x Retina 1920x1080 crispness!)
    var mediaBox = CGRect(x: 0, y: 0, width: 960, height: 540)
    guard let pdfCtx = CGContext(url as CFURL, mediaBox: &mediaBox, nil) else {
        throw NSError(domain: "SlideGen", code: 3)
    }
    for img in images {
        pdfCtx.beginPDFPage(nil)
        pdfCtx.interpolationQuality = .high
        pdfCtx.draw(img, in: mediaBox)
        pdfCtx.endPDFPage()
    }
    pdfCtx.closePDF()
}

let pngPaths = [
    "assets/scenarios/project-deep-sea/releases/images/monitor-png/day6_sonar_guide_slide_1.png",
    "assets/scenarios/project-deep-sea/releases/images/monitor-png/day6_sonar_guide_slide_2.png",
    "assets/scenarios/project-deep-sea/releases/images/monitor-png/day6_sonar_guide_slide_3.png"
]
let pdfPath = "assets/scenarios/project-deep-sea/releases/pdfs/day6-sonar-app-guide-slides.pdf"

let (ctx, rawData) = createBitmapContext()
defer { rawData.deallocate() }

let renderers: [(CGContext) -> Void] = [renderSlide1, renderSlide2, renderSlide3]
var renderedImages: [CGImage] = []

for (idx, render) in renderers.enumerated() {
    ctx.saveGState()
    render(ctx)
    ctx.restoreGState()
    guard let img = ctx.makeImage() else { throw NSError(domain: "SlideGen", code: 4) }
    renderedImages.append(img)
    let url = URL(fileURLWithPath: pngPaths[idx])
    try savePNG(img, to: url)
    print("Saved slide PNG: \(pngPaths[idx])")
}

try savePDF(images: renderedImages, to: URL(fileURLWithPath: pdfPath))
print("Saved 3-page slide PDF: \(pdfPath)")
