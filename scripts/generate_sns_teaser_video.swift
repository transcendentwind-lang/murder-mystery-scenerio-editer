import Foundation
import CoreGraphics
import CoreText
import CoreImage
import ImageIO
import AVFoundation
import CoreMedia
import AudioToolbox
import UniformTypeIdentifiers

// MARK: - Master Constants & Easing

let W: Double = 1920.0
let H: Double = 1080.0
let FPS: Int32 = 30
let DURATION: Double = 46.0
let TOTAL_FRAMES: Int = Int(DURATION * Double(FPS)) // 1,380 frames
let SAMPLE_RATE: Double = 48_000.0
let TOTAL_AUDIO_FRAMES: Int = Int(DURATION * SAMPLE_RATE)

let GENRE_TAGLINE: String = {
    let cli = CommandLine.arguments
    if let idx = cli.firstIndex(of: "--tagline"), idx + 1 < cli.count {
        return cli[idx + 1]
    }
    return "体験型クトゥルフ × 海難救助LARP"
}()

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

func lerp(_ a: Double, _ b: Double, _ t: Double) -> Double {
    return a + (b - a) * t
}

func rgba(_ r: Int, _ g: Int, _ b: Int, _ a: Double = 1.0) -> CGColor {
    return CGColor(
        colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!,
        components: [CGFloat(r) / 255.0, CGFloat(g) / 255.0, CGFloat(b) / 255.0, CGFloat(a)]
    )!
}

// MARK: - Synced Audio/Visual Event Timings

// Act 1: 0.0s .. 9.2s (SOS Alert from 0.1s -> Abrupt Blackout at 5.85s -> SIGNAL LOST 5.85s .. 9.2s)
let SOS_INTERVALS: [(Double, Double)] = [
    (0.18, 0.31), (0.42, 0.55), (0.66, 0.79), // · · ·
    (1.00, 1.36), (1.49, 1.85), (1.98, 2.34), // — — —
    (2.55, 2.68), (2.79, 2.92), (3.03, 3.16), // · · ·
    // Second burst severed mid-dash at BLACKOUT_TIME = 5.85s!
    (3.75, 3.88), (3.99, 4.12), (4.23, 4.36), // · · ·
    (4.58, 4.94), (5.07, 5.43), (5.56, 5.85)  // — — [CUT!]
]
let BLACKOUT_TIME: Double = 5.85
let MORPH_START_TIME: Double = 24.30
let MORPH_END_TIME: Double = 26.90
let ENTITY_RISE_START: Double = 26.80
let ABYSS_PULSES: [Double] = [28.45, 30.65, 32.85]
let KV_START_TIME: Double = 34.40

func isSOSOn(at t: Double) -> Bool {
    for (a, b) in SOS_INTERVALS {
        if t >= a && t <= b { return true }
    }
    return false
}

// MARK: - High-Precision Japan-to-Ogasawara Silhouette for Act 2 Tactical HUD Overlay

// MARK: - Geographic Data (Pure Geography / Atlas Style)

// High-precision WGS84 coastline of Honshu (clockwise: Shimokita -> Sanriku -> Sendai -> Joban -> Kashima -> Choshi -> Kujukuri -> Boso -> Tokyo Bay -> Miura -> Sagami -> Izu -> Suruga -> Enshu -> Atsumi -> Mikawa -> Chita -> Ise -> Shima -> Kii -> Osaka -> Seto -> Shimonoseki -> San'in -> Wakasa -> Noto -> Toyama -> Niigata -> Oga -> Tsugaru)
let honshuLandRaw: [(Double, Double)] = [
    // Shimokita & Sanriku Coast
    (41.54, 140.91), (41.43, 141.46), (41.10, 141.39), (40.53, 141.55), (40.19, 141.80),
    (39.85, 141.98), (39.55, 142.07), (39.27, 141.90), (39.02, 141.75), (38.88, 141.62),
    (38.67, 141.52), (38.50, 141.50), (38.28, 141.52), // Oshika Peninsula tip
    (38.41, 141.30), (38.32, 141.05), (38.26, 141.01), (38.08, 140.92), // Ishinomaki & Sendai Bay
    // Fukushima & Ibaraki (Joban -> Kashima-nada -> Inubosaki)
    (37.92, 140.94), (37.78, 140.98), (37.58, 141.02), (37.38, 141.03), (37.18, 141.00),
    (37.00, 140.98), (36.93, 140.90), (36.82, 140.79), (36.68, 140.71), (36.56, 140.65),
    (36.44, 140.61), (36.34, 140.60), (36.22, 140.59), (36.08, 140.63), (35.95, 140.69),
    (35.82, 140.79), (35.71, 140.87), (35.69, 140.85), // Choshi / Inubosaki
    // Kujukuri Beach & Outer Boso Peninsula
    (35.70, 140.73), (35.67, 140.62), (35.61, 140.51), (35.53, 140.45), (35.44, 140.40),
    (35.36, 140.39), (35.31, 140.41), // Taitozaki
    (35.24, 140.40), (35.18, 140.36), (35.14, 140.31), (35.12, 140.19), (35.08, 140.10),
    (35.02, 140.01), (34.95, 139.96), (34.90, 139.89), (34.91, 139.82), (34.97, 139.75), // Nojimazaki -> Sunosaki
    // Inner Boso & Tokyo Bay East Shore
    (34.99, 139.86), (35.04, 139.85), (35.10, 139.83), (35.17, 139.82), (35.24, 139.86),
    (35.28, 139.85), (35.31, 139.79), // Futtsu Cape!
    (35.32, 139.84), (35.35, 139.89), (35.39, 139.92), (35.45, 139.96), (35.52, 140.05),
    (35.60, 140.10), (35.65, 140.03), (35.67, 139.98), (35.63, 139.90), (35.64, 139.85),
    // Tokyo Bay West Shore -> Miura Peninsula
    (35.62, 139.79), (35.65, 139.76), (35.60, 139.76), (35.55, 139.79), // Takeshiba -> Haneda
    (35.50, 139.75), (35.47, 139.69), (35.45, 139.64), (35.42, 139.67), (35.39, 139.63), // Yokohama / Honmoku / Negishi
    (35.33, 139.64), (35.29, 139.67), (35.26, 139.75), // Yokosuka -> Kannonzaki
    (35.22, 139.72), (35.18, 139.68), (35.14, 139.68), (35.13, 139.62), // Kurihama -> Tsurugisaki -> Jogashima/Misaki
    (35.19, 139.60), (35.27, 139.57), (35.30, 139.55), // Hayama -> Kamakura
    // Sagami Bay -> Izu Peninsula
    (35.30, 139.48), (35.32, 139.40), (35.31, 139.33), (35.28, 139.22), (35.24, 139.15),
    (35.15, 139.15), (35.14, 139.11), (35.09, 139.08), (35.03, 139.09), (34.97, 139.11),
    (34.94, 139.15), (34.88, 139.13), (34.81, 139.07), (34.77, 139.05), (34.71, 138.99),
    (34.66, 138.99), (34.67, 138.94), (34.62, 138.89), (34.60, 138.85), // Shimoda -> Irozaki
    (34.64, 138.79), (34.69, 138.75), (34.76, 138.77), (34.84, 138.76), (34.91, 138.79),
    (34.98, 138.77), (35.03, 138.79), (35.02, 138.89), (35.09, 138.86), // West Izu -> Osezaki -> Numazu
    // Suruga Bay -> Omaezaki -> Enshu-nada -> Atsumi Peninsula
    (35.13, 138.74), (35.12, 138.63), (35.06, 138.53), (35.00, 138.53), (34.94, 138.42),
    (34.86, 138.33), (34.77, 138.29), (34.68, 138.22), (34.60, 138.23), // Omaezaki
    (34.63, 138.10), (34.66, 137.88), (34.66, 137.72), (34.68, 137.58), (34.66, 137.42),
    (34.62, 137.22), (34.58, 137.02), // Irago Cape (Atsumi Peninsula)
    // Mikawa Bay -> Chita Peninsula -> Ise Bay -> Shima -> Kii Peninsula
    (34.67, 137.24), (34.74, 137.33), (34.81, 137.22), (34.79, 137.08), (34.84, 136.96),
    (34.70, 136.97), (34.76, 136.85), (34.90, 136.83), (35.04, 136.85), // Chita -> Nagoya Port
    (35.03, 136.73), (34.95, 136.63), (34.82, 136.58), (34.69, 136.53), (34.58, 136.57),
    (34.51, 136.79), (34.47, 136.86), (34.37, 136.90), (34.27, 136.90), // Ise -> Toba -> Daiozaki
    (34.26, 136.75), (34.25, 136.54), (34.18, 136.34), (34.06, 136.20), (33.89, 136.11),
    (33.72, 136.00), (33.61, 135.94), (33.47, 135.84), (33.43, 135.76), // Shionomisaki
    (33.54, 135.49), (33.68, 135.34), (33.75, 135.36), (33.89, 135.07), (34.08, 135.10),
    (34.22, 135.14), (34.28, 135.07), // Wakayama / Kada
    // Osaka Bay -> Seto Inland Sea -> Shimonoseki
    (34.41, 135.31), (34.58, 135.45), (34.66, 135.43), (34.68, 135.19), (34.64, 134.99),
    (34.77, 134.66), (34.73, 134.40), (34.44, 133.91), (34.50, 133.74), (34.38, 133.38),
    (34.39, 133.08), (34.23, 132.55), (34.35, 132.45), (34.16, 132.23), (33.83, 132.12),
    (34.04, 131.57), (33.93, 131.25), (33.95, 130.94),
    // Sea of Japan Coast (San'in -> Tango/Wakasa -> Echizen -> Noto -> Toyama -> Niigata -> Oga -> Tsugaru)
    (34.35, 130.89), (34.43, 131.40), (34.69, 131.83), (34.91, 132.07), (35.43, 132.63),
    (35.56, 133.32), (35.45, 133.35), (35.54, 134.22), (35.65, 134.82), (35.78, 135.23),
    (35.54, 135.36), (35.50, 135.74), (35.67, 136.06), (35.98, 135.96), (36.24, 136.14),
    (36.58, 136.58), (36.82, 136.74), (37.08, 136.74), (37.28, 136.74), (37.40, 136.90),
    (37.49, 137.12), (37.53, 137.33), // Noto Peninsula tip (Rokugozaki)
    (37.35, 137.26), (37.30, 137.14), (37.22, 136.93), (37.13, 137.05), (37.05, 136.97),
    (37.09, 137.06), (36.86, 136.99), (36.76, 137.22), (36.82, 137.42), (36.95, 137.56), // Nanao Bay & Toyama Bay
    (37.05, 137.86), (37.18, 138.24), (37.38, 138.55), (37.65, 138.78), (37.95, 139.06), // Niigata
    (38.35, 139.45), (38.76, 139.73), (38.93, 139.82), (39.32, 139.96), (39.75, 140.06),
    (39.98, 139.70), (40.12, 139.98), (40.42, 140.02), (40.66, 139.93), (41.26, 140.34), // Oga -> Tappi
    (40.84, 140.75), (41.16, 141.12)
]

let shikokuLandRaw: [(Double, Double)] = [
    (34.23, 134.64), (34.04, 134.60), (33.84, 134.75), (33.58, 134.38), (33.25, 134.18), // Muroto
    (33.52, 133.82), (33.50, 133.56), (33.36, 133.28), (33.02, 133.02), (32.72, 133.02), // Ashizuri
    (32.85, 132.72), (33.18, 132.54), (33.34, 132.02), (33.52, 132.38), (33.86, 132.71), // Sadamisaki -> Matsuyama
    (34.07, 132.99), (33.98, 133.35), (34.01, 133.60), (34.26, 133.66), (34.33, 133.88),
    (34.35, 134.08), (34.26, 134.36)
]

let kyushuLandRaw: [(Double, Double)] = [
    (33.95, 130.97), (33.76, 131.02), (33.65, 131.58), (33.55, 131.74), (33.32, 131.50),
    (33.25, 131.88), (32.96, 131.95), (32.58, 131.68), (32.12, 131.52), (31.80, 131.44),
    (31.37, 131.34), (31.00, 130.68), (32.00, 130.20), (33.50, 129.85), (33.90, 130.65)
]

let awajiLandRaw: [(Double, Double)] = [
    (34.60, 135.02), (34.46, 134.95), (34.33, 134.90), (34.23, 134.72), (34.25, 134.65),
    (34.38, 134.76), (34.52, 134.89)
]

let sadoLandRaw: [(Double, Double)] = [
    (38.33, 138.52), (38.12, 138.45), (38.04, 138.54), (37.88, 138.46), (37.81, 138.26),
    (37.96, 138.22), (38.05, 138.34), (38.20, 138.34)
]

// Major Lakes for Authentic Atlas Look (Biwa-ko, Kasumigaura, Kitaura, Hamana-ko, Inawashiro-ko, Suwa-ko)
let lakeBiwaRaw: [(Double, Double)] = [
    (35.51, 136.14), (35.43, 136.22), (35.34, 136.27), (35.25, 136.19), (35.15, 136.06),
    (35.07, 135.94), (34.98, 135.90), (35.06, 135.87), (35.16, 135.91), (35.29, 136.00),
    (35.42, 136.02), (35.49, 136.07)
]

let lakeKasumigauraRaw: [(Double, Double)] = [
    (36.08, 140.21), (36.06, 140.29), (36.15, 140.33), (36.13, 140.38), (36.05, 140.41),
    (36.01, 140.49), (35.94, 140.56), (35.92, 140.50), (35.96, 140.39), (36.02, 140.31),
    (36.04, 140.22)
]

let lakeKitauraRaw: [(Double, Double)] = [
    (36.15, 140.54), (36.08, 140.57), (35.98, 140.60), (35.96, 140.57), (36.05, 140.53), (36.13, 140.51)
]

let lakeHamanaRaw: [(Double, Double)] = [
    (34.79, 137.62), (34.74, 137.64), (34.69, 137.60), (34.70, 137.54), (34.76, 137.52), (34.80, 137.56)
]

let lakeInawashiroRaw: [(Double, Double)] = [
    (37.53, 140.08), (37.48, 140.15), (37.41, 140.13), (37.42, 140.04), (37.49, 140.02)
]

let lakeSuwaRaw: [(Double, Double)] = [
    (36.07, 138.08), (36.05, 138.12), (36.02, 138.10), (36.04, 138.06)
]

// Gentle Chaikin corner-smoothing (0.18 / 0.82 preserves sharp capes while rounding artificial straight segments)
func smoothCoastline(_ pts: [(Double, Double)], iterations: Int = 1) -> [(Double, Double)] {
    guard pts.count >= 4 else { return pts }
    var cur = pts
    for _ in 0..<iterations {
        var next: [(Double, Double)] = []
        next.reserveCapacity(cur.count * 2)
        let n = cur.count
        for i in 0..<n {
            let p0 = cur[i]
            let p1 = cur[(i + 1) % n]
            next.append((p0.0 * 0.82 + p1.0 * 0.18, p0.1 * 0.82 + p1.1 * 0.18))
            next.append((p0.0 * 0.18 + p1.0 * 0.82, p0.1 * 0.18 + p1.1 * 0.82))
        }
        cur = next
    }
    return cur
}

let honshuSilhouette = smoothCoastline(honshuLandRaw, iterations: 1)
let shikokuSilhouette = smoothCoastline(shikokuLandRaw, iterations: 1)
let kyushuSilhouette = smoothCoastline(kyushuLandRaw, iterations: 1)


let izuOgasawaraChain: [(String, Double, Double, Bool)] = [
    ("伊豆大島", 34.73, 139.40, false),
    ("三宅島", 34.08, 139.52, false),
    ("八丈島", 33.11, 139.80, true),
    ("青ヶ島", 32.45, 139.76, false),
    ("鳥島", 30.48, 140.30, true),
    ("西之島", 27.25, 140.88, true),
    ("小笠原・父島", 27.08, 142.19, true),
    ("母島", 26.66, 142.16, false)
]

// MARK: - Asset Loading & Fast In-Memory Aerial Video Frame Cache

func loadCGImage(at path: String) -> CGImage {
    let url = URL(fileURLWithPath: path)
    guard let src = CGImageSourceCreateWithURL(url as CFURL, nil),
          let img = CGImageSourceCreateImageAtIndex(src, 0, nil) else {
        fatalError("Failed to load image at \(path)")
    }
    return img
}

let KV_BG_IMAGE = loadCGImage(at: "assets/scenarios/project-deep-sea/sources/key_visual_clean_bg.jpg")
let KV_LOGO_IMAGE = loadCGImage(at: "assets/scenarios/project-deep-sea/sources/key_visual_title_logo.png")

// Decode all frames of aerial_stormy_reef_bg.mp4 once into compressed JPEG Data (~45MB RAM total) using AVAssetReader!
func loadAerialVideoFramesJPEG(at path: String) throws -> [Data] {
    let url = URL(fileURLWithPath: path)
    let asset = AVURLAsset(url: url)
    let reader = try AVAssetReader(asset: asset)
    guard let track = asset.tracks(withMediaType: .video).first else {
        throw NSError(domain: "AerialDecode", code: 1)
    }
    let outSettings: [String: Any] = [
        kCVPixelBufferPixelFormatTypeKey as String: Int(kCVPixelFormatType_32BGRA)
    ]
    let output = AVAssetReaderTrackOutput(track: track, outputSettings: outSettings)
    output.alwaysCopiesSampleData = false
    reader.add(output)
    guard reader.startReading() else {
        throw reader.error ?? NSError(domain: "AerialDecode", code: 2)
    }

    let ciContext = CIContext(options: [.useSoftwareRenderer: false])
    let colorSpace = CGColorSpace(name: CGColorSpace.sRGB)!
    var frames: [Data] = []
    frames.reserveCapacity(360)

    while let sbuf = output.copyNextSampleBuffer() {
        autoreleasepool {
            if let pb = CMSampleBufferGetImageBuffer(sbuf) {
                let ciImg = CIImage(cvPixelBuffer: pb)
                if let jpegData = ciContext.jpegRepresentation(of: ciImg, colorSpace: colorSpace, options: [kCGImageDestinationLossyCompressionQuality as CIImageRepresentationOption: 0.98]) {
                    frames.append(jpegData)
                }
            }
        }
    }
    if frames.isEmpty {
        throw NSError(domain: "AerialDecode", code: 3)
    }
    return frames
}

print("Loading aerial stormy reef footage into memory cache ...")
fflush(stdout)
let AERIAL_FRAMES_JPEG: [Data] = try loadAerialVideoFramesJPEG(at: "assets/scenarios/project-deep-sea/sources/aerial_stormy_reef_bg.mp4")
print("Loaded \(AERIAL_FRAMES_JPEG.count) aerial frames cleanly.")
fflush(stdout)

func decodeCachedAerialFrame(_ index: Int) -> CGImage? {
    guard !AERIAL_FRAMES_JPEG.isEmpty else { return nil }
    let clamped = min(max(index, 0), AERIAL_FRAMES_JPEG.count - 1)
    guard let src = CGImageSourceCreateWithData(AERIAL_FRAMES_JPEG[clamped] as CFData, nil) else { return nil }
    return CGImageSourceCreateImageAtIndex(src, 0, nil)
}

// MARK: - Typography & Drawing Helpers

func makeFont(size: Double, bold: Bool) -> CTFont {
    let name = bold ? "HiraginoSans-W6" : "HiraginoSans-W3"
    return CTFontCreateWithName(name as CFString, CGFloat(size), nil)
}

func makeHeavyFont(size: Double) -> CTFont {
    return CTFontCreateWithName("HiraginoSans-W7" as CFString, CGFloat(size), nil)
}

func makeMinchoFont(size: Double, bold: Bool = true) -> CTFont {
    let name = bold ? "HiraMinProN-W6" : "HiraMinProN-W3"
    return CTFontCreateWithName(name as CFString, CGFloat(size), nil)
}

func makeMonoFont(size: Double, bold: Bool = true) -> CTFont {
    let name = bold ? "Menlo-Bold" : "Menlo-Regular"
    return CTFontCreateWithName(name as CFString, CGFloat(size), nil)
}

enum TextAlign { case left, center, right }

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
    strokeWidth: Double = 0.0,
    shadowColor: CGColor? = nil,
    shadowBlur: Double = 0.0,
    shadowOffsetY: Double = 0.0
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

    if let sCol = strokeColor, strokeWidth > 0 {
        ctx.saveGState()
        var sAttrs = attrs
        sAttrs[NSAttributedString.Key(kCTStrokeColorAttributeName as String)] = sCol
        sAttrs[NSAttributedString.Key(kCTStrokeWidthAttributeName as String)] = NSNumber(value: strokeWidth)
        let sLine = CTLineCreateWithAttributedString(NSAttributedString(string: text, attributes: sAttrs))
        ctx.textMatrix = CGAffineTransform(scaleX: 1.0, y: -1.0)
        ctx.textPosition = CGPoint(x: drawX, y: baselineY)
        CTLineDraw(sLine, ctx)
        ctx.restoreGState()
    }

    ctx.saveGState()
    if let shCol = shadowColor, shadowBlur > 0 {
        ctx.setShadow(offset: CGSize(width: 0, height: -shadowOffsetY), blur: CGFloat(shadowBlur), color: shCol)
    }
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
    shadowAlpha: Double = 0.0,
    shadowBlur: Double = 18.0
) {
    let path = CGPath(roundedRect: rect, cornerWidth: CGFloat(radius), cornerHeight: CGFloat(radius), transform: nil)
    ctx.saveGState()
    if shadowAlpha > 0 {
        ctx.setShadow(offset: CGSize(width: 0, height: -6), blur: CGFloat(shadowBlur), color: rgba(0, 0, 0, shadowAlpha))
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

func drawImageTopDown(
    _ ctx: CGContext,
    _ img: CGImage,
    rect: CGRect,
    alpha: Double = 1.0,
    shadowColor: CGColor? = nil,
    shadowBlur: Double = 0.0,
    shadowOffsetY: Double = 0.0
) {
    guard alpha > 0.001 else { return }
    ctx.saveGState()
    ctx.setAlpha(CGFloat(clamp(alpha)))
    ctx.interpolationQuality = .high
    if let sc = shadowColor, shadowBlur > 0 {
        ctx.setShadow(offset: CGSize(width: 0, height: -shadowOffsetY), blur: CGFloat(shadowBlur), color: sc)
    }
    ctx.translateBy(x: rect.minX, y: rect.maxY)
    ctx.scaleBy(x: 1.0, y: -1.0)
    ctx.draw(img, in: CGRect(x: 0, y: 0, width: rect.width, height: rect.height))
    ctx.restoreGState()
}

// Draw smoothly interpolated slow-motion aerial frame with moody Coast Guard surveillance grading
func drawAerialBackground(_ ctx: CGContext, exactFramePos: Double, zoom: Double, darkOverlay: Double) {
    let colorSpace = CGColorSpace(name: CGColorSpace.sRGB)!
    let maxIdx = Double(max(0, AERIAL_FRAMES_JPEG.count - 1))
    let fPos = min(max(exactFramePos, 0.0), maxIdx)
    let idx0 = Int(floor(fPos))
    let idx1 = min(AERIAL_FRAMES_JPEG.count - 1, idx0 + 1)
    let frac = fPos - Double(idx0)

    let drawW = W * zoom
    let drawH = H * zoom
    let drawRect = CGRect(x: (W - drawW) * 0.5, y: (H - drawH) * 0.5, width: drawW, height: drawH)

    if let img0 = decodeCachedAerialFrame(idx0) {
        drawImageTopDown(ctx, img0, rect: drawRect, alpha: 1.0)
    }
    if frac > 0.02, idx1 != idx0, let img1 = decodeCachedAerialFrame(idx1) {
        drawImageTopDown(ctx, img1, rect: drawRect, alpha: frac)
    }

    // Deep maritime navy color-grade + vignette so bright white surf becomes moody & foreground text pops!
    ctx.saveGState()
    ctx.setBlendMode(.multiply)
    ctx.setFillColor(rgba(115, 165, 205, 1.0))
    ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))
    ctx.restoreGState()

    ctx.saveGState()
    ctx.setFillColor(rgba(4, 13, 26, clamp(darkOverlay)))
    ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))

    // Edge vignette
    let vig = CGGradient(
        colorsSpace: colorSpace,
        colors: [
            rgba(2, 8, 18, 0.0),
            rgba(2, 8, 18, 0.42),
            rgba(1, 5, 12, 0.84)
        ] as CFArray,
        locations: [0.0, 0.62, 1.0]
    )!
    ctx.drawRadialGradient(
        vig,
        startCenter: CGPoint(x: W * 0.5, y: H * 0.5), startRadius: 120,
        endCenter: CGPoint(x: W * 0.5, y: H * 0.5), endRadius: CGFloat(W * 0.62),
        options: [.drawsAfterEndLocation]
    )
    ctx.restoreGState()
}

// Coast Guard Monitor Viewfinder Chrome (Corners + Telemetry Header)
func drawSurveillanceHUD(_ ctx: CGContext, time t: Double, alpha: Double, alertMode: Bool) {
    guard alpha > 0.01 else { return }
    let hudCol = alertMode ? rgba(248, 113, 113, 0.72 * alpha) : rgba(103, 232, 249, 0.58 * alpha)

    // Viewfinder corner brackets
    let m = 42.0, L = 36.0
    ctx.saveGState()
    ctx.setStrokeColor(hudCol)
    ctx.setLineWidth(2.6)
    // TL
    ctx.move(to: CGPoint(x: m, y: m + L)); ctx.addLine(to: CGPoint(x: m, y: m)); ctx.addLine(to: CGPoint(x: m + L, y: m))
    // TR
    ctx.move(to: CGPoint(x: W - m - L, y: m)); ctx.addLine(to: CGPoint(x: W - m, y: m)); ctx.addLine(to: CGPoint(x: W - m, y: m + L))
    // BL
    ctx.move(to: CGPoint(x: m, y: H - m - L)); ctx.addLine(to: CGPoint(x: m, y: H - m)); ctx.addLine(to: CGPoint(x: m + L, y: H - m))
    // BR
    ctx.move(to: CGPoint(x: W - m - L, y: H - m)); ctx.addLine(to: CGPoint(x: W - m, y: H - m)); ctx.addLine(to: CGPoint(x: W - m, y: H - m - L))
    ctx.strokePath()
    ctx.restoreGState()

    // Top-left system header (enlarged for mobile SNS readability)
    drawText(
        ctx, "JAPAN COAST GUARD // WIDE-AREA OCEAN MONITOR",
        x: m + 20, y: m + 22,
        font: makeMonoFont(size: 16.5, bold: true),
        color: rgba(148, 212, 242, 0.84 * alpha),
        align: .left, tracking: 1.4
    )
    drawText(
        ctx, "海上保安庁 広域海洋監視モニター",
        x: m + 20, y: m + 52,
        font: makeFont(size: 19.5, bold: true),
        color: rgba(226, 242, 252, 0.84 * alpha),
        align: .left
    )

    // Top-right coordinates & REC indicator
    let blink = (sin(t * 6.2) > -0.2) ? 1.0 : 0.25
    ctx.saveGState()
    ctx.setFillColor(rgba(239, 68, 68, blink * alpha))
    ctx.fillEllipse(in: CGRect(x: W - m - 324, y: m + 16, width: 12, height: 12))
    ctx.restoreGState()
    drawText(
        ctx, "LIVE  26°53'N  141°55'E",
        x: W - m - 20, y: m + 22,
        font: makeMonoFont(size: 16.5, bold: true),
        color: rgba(226, 242, 252, 0.86 * alpha),
        align: .right, tracking: 1.0
    )
    drawText(
        ctx, "気象現況：南西強風・高波警戒",
        x: W - m - 20, y: m + 52,
        font: makeFont(size: 18.5, bold: true),
        color: rgba(148, 212, 242, 0.80 * alpha),
        align: .right
    )
}

// Analytical KV Soundwave Curve for Act 4 Title Call
func kvWaveformOffsetY(normU: Double) -> Double {
    guard normU > 0.10 && normU < 0.90 else { return 0.0 }
    let x = (normU - 0.10) / 0.80
    let window = pow(sin(x * Double.pi), 1.35)
    let w1 = sin(x * 38.0 - 0.6) * 0.52
    let w2 = sin(x * 74.0 + 1.1) * 0.36
    let w3 = cos(x * 19.0 - 2.1) * 0.28
    let spike1 = -0.85 * exp(-pow((x - 0.24) / 0.032, 2.0))
    let spike2 = +1.15 * exp(-pow((x - 0.49) / 0.026, 2.0))
    let spike3 = -0.92 * exp(-pow((x - 0.76) / 0.028, 2.0))
    return (w1 + w2 + w3) * window * 92.0 + (spike1 + spike2 + spike3) * 108.0
}

// Rolling ocean surface wave height at horizontal pixel x and time t
func seaSurfaceWaveOffsetY(x: Double, t: Double) -> Double {
    let swell1 = sin(x * 0.0062 - t * 1.55) * 18.5
    let swell2 = sin(x * 0.0138 + t * 1.08) * 9.2
    let chop   = sin(x * 0.0285 - t * 2.25) * 3.8
    let longW  = cos(x * 0.0031 + t * 0.78) * 9.5
    return swell1 + swell2 + chop + longW
}

// MARK: - Main Frame Renderer (46.0s SNS Teaser)

func renderFrame(_ ctx: CGContext, time t: Double) {
    let colorSpace = CGColorSpace(name: CGColorSpace.sRGB)!

    // Clear base black
    ctx.setFillColor(rgba(2, 5, 11, 1.0))
    ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))

    // =========================================================================
    // ACT 1 (0.0s .. 9.2s): SCROLL-STOPPING SOS ALERT -> CLEAN SIGNAL LOST!
    // =========================================================================
    if t < 9.3 {
        if t < BLACKOUT_TIME {
            // Use crisp 1:1 native 30fps frames starting at frame 30 (past source GOP warm-up, zero frame-blend ghosting)
            let fPos = 30.0 + Double(Int(round(t * 30.0)))
            let zoom = 1.02 + t * 0.007
            drawAerialBackground(ctx, exactFramePos: fPos, zoom: zoom, darkOverlay: 0.40)
            drawSurveillanceHUD(ctx, time: t, alpha: 1.0, alertMode: true)

            let cx = W * 0.5, cy = H * 0.38
            let sosOn = isSOSOn(at: t)
            for off in [0.0, 0.45] {
                let ph = ((t + off).truncatingRemainder(dividingBy: 0.90)) / 0.90
                let r = 24.0 + ph * 165.0
                ctx.saveGState()
                ctx.setStrokeColor(rgba(248, 82, 82, (1.0 - ph) * 0.80))
                ctx.setLineWidth(3.0)
                ctx.strokeEllipse(in: CGRect(x: cx - r, y: cy - r, width: r * 2, height: r * 2))
                ctx.restoreGState()
            }

            let glowR = sosOn ? 46.0 : 22.0
            ctx.saveGState()
            ctx.setFillColor(rgba(239, 68, 68, sosOn ? 0.54 : 0.22))
            ctx.fillEllipse(in: CGRect(x: cx - glowR, y: cy - glowR, width: glowR * 2, height: glowR * 2))
            let coreR = sosOn ? 12.0 : 8.0
            ctx.setFillColor(sosOn ? rgba(255, 235, 235, 1.0) : rgba(248, 113, 113, 0.95))
            ctx.fillEllipse(in: CGRect(x: cx - coreR, y: cy - coreR, width: coreR * 2, height: coreR * 2))
            ctx.restoreGState()

            // Unified large 2-line SOS Alert Box (matches SIGNAL LOST box & headline size 64pt!)
            let cardIn = easeOutCubic(progress(t, 0.06, 0.42))
            let bw = 1040.0, bh = 236.0
            let bx = (W - bw) * 0.5, by = 636.0 + (1.0 - cardIn) * 14.0
            fillRoundedRect(
                ctx, rect: CGRect(x: bx, y: by, width: bw, height: bh), radius: 20,
                fill: rgba(28, 7, 12, 0.90 * cardIn),
                stroke: rgba(248, 113, 113, (sosOn ? 0.98 : 0.74) * cardIn),
                lineWidth: 2.8, shadowAlpha: 0.50 * cardIn
            )
            drawText(
                ctx, "東京都・小笠原南西沖",
                x: W * 0.5, y: by + 68,
                font: makeHeavyFont(size: 38),
                color: rgba(254, 202, 202, cardIn),
                align: .center, tracking: 2.5
            )
            drawText(
                ctx, "救難信号（SOS）受信",
                x: W * 0.5, y: by + 158,
                font: makeHeavyFont(size: 64),
                color: rgba(255, 248, 248, cardIn),
                align: .center, tracking: 2.0
            )
        } else {
            // t >= BLACKOUT_TIME (5.85s .. 9.2s): Clean cut without harsh static/glitch, showing ONLY "SIGNAL LOST" + "船舶信号ロスト" at matching 64pt!
            let dtCut = t - BLACKOUT_TIME
            let fPos2 = 206.0 + Double(Int(round(dtCut * 30.0)))
            let zoom2 = 1.10 + dtCut * 0.008
            let outFade = 1.0 - easeInOutCubic(progress(t, 8.75, 9.25))
            drawAerialBackground(ctx, exactFramePos: fPos2, zoom: zoom2, darkOverlay: 0.56)
            drawSurveillanceHUD(ctx, time: t, alpha: outFade, alertMode: false)

            // Dead dashed reticle at exact same center
            let cx = W * 0.5, cy = H * 0.38
            ctx.saveGState()
            ctx.setStrokeColor(rgba(148, 163, 184, 0.80 * outFade))
            ctx.setLineWidth(2.6)
            ctx.setLineDash(phase: 0, lengths: [8, 7])
            ctx.strokeEllipse(in: CGRect(x: cx - 36, y: cy - 36, width: 72, height: 72))
            ctx.restoreGState()

            ctx.saveGState()
            ctx.setStrokeColor(rgba(248, 113, 113, 0.94 * outFade))
            ctx.setLineWidth(3.6)
            ctx.move(to: CGPoint(x: cx - 12, y: cy - 12)); ctx.addLine(to: CGPoint(x: cx + 12, y: cy + 12))
            ctx.move(to: CGPoint(x: cx + 12, y: cy - 12)); ctx.addLine(to: CGPoint(x: cx - 12, y: cy + 12))
            ctx.strokePath()
            ctx.restoreGState()

            // Unified large 2-line SIGNAL LOST box (same box dimensions & same 64pt headline size as SOS alert!)
            let lostIn = easeOutCubic(progress(dtCut, 0.02, 0.32)) * outFade
            let bw = 1040.0, bh = 236.0
            let bx = (W - bw) * 0.5, by = 636.0
            fillRoundedRect(
                ctx, rect: CGRect(x: bx, y: by, width: bw, height: bh), radius: 20,
                fill: rgba(9, 17, 29, 0.92 * lostIn),
                stroke: rgba(148, 163, 184, 0.85 * lostIn),
                lineWidth: 2.6, shadowAlpha: 0.52 * lostIn
            )
            drawText(
                ctx, "SIGNAL LOST",
                x: W * 0.5, y: by + 68,
                font: makeMonoFont(size: 38, bold: true),
                color: rgba(248, 113, 113, lostIn),
                align: .center, tracking: 5.5
            )
            drawText(
                ctx, "船舶信号ロスト",
                x: W * 0.5, y: by + 158,
                font: makeHeavyFont(size: 64),
                color: rgba(248, 250, 252, lostIn),
                align: .center, tracking: 3.0
            )
        }
    }

    // =========================================================================
    // ACT 2 (9.0s .. 18.4s): 1,000KM ISOLATION OVER DARKENED AERIAL SURF
    // =========================================================================
    if t >= 9.0 && t < 18.5 {
        let act2In = easeInOutCubic(progress(t, 9.0, 9.6))
        let act2Out = 1.0 - easeInOutCubic(progress(t, 17.7, 18.4))
        let vis = act2In * act2Out

        let fPos = 60.0 + Double(Int(round((t - 9.0) * 30.0)))
        drawAerialBackground(ctx, exactFramePos: fPos, zoom: 1.05, darkOverlay: 0.75)
        drawSurveillanceHUD(ctx, time: t, alpha: vis * 0.85, alertMode: false)

        let mapBox = CGRect(x: 96, y: 138, width: 548, height: 804)
        fillRoundedRect(
            ctx, rect: mapBox, radius: 18,
            fill: rgba(6, 18, 32, 0.80 * vis),
            stroke: rgba(56, 189, 248, 0.50 * vis),
            lineWidth: 2.0, shadowAlpha: 0.42 * vis
        )

        ctx.saveGState()
        ctx.clip(to: mapBox)

        func toMapPt(_ lat: Double, _ lon: Double) -> CGPoint {
            let x = Double(mapBox.minX) + 276.0 + (lon - 139.76) * 33.0
            let y = Double(mapBox.minY) + 216.0 + (35.65 - lat) * 52.0
            return CGPoint(x: x, y: y)
        }

        ctx.setStrokeColor(rgba(56, 189, 248, 0.14 * vis))
        ctx.setLineWidth(1.0)
        for lat in stride(from: 26.0, through: 40.0, by: 2.0) {
            let p = toMapPt(lat, 139.76)
            ctx.move(to: CGPoint(x: mapBox.minX, y: p.y))
            ctx.addLine(to: CGPoint(x: mapBox.maxX, y: p.y))
        }
        ctx.strokePath()

        for poly in [honshuSilhouette, shikokuSilhouette, kyushuSilhouette] {
            let p = CGMutablePath()
            for (i, c) in poly.enumerated() {
                let pt = toMapPt(c.0, c.1)
                if i == 0 { p.move(to: pt) } else { p.addLine(to: pt) }
            }
            p.closeSubpath()
            ctx.setFillColor(rgba(18, 46, 68, 0.88 * vis))
            ctx.addPath(p); ctx.fillPath()
            ctx.setStrokeColor(rgba(78, 188, 228, 0.78 * vis))
            ctx.setLineWidth(1.8)
            ctx.addPath(p); ctx.strokePath()
        }

        for (nm, lat, lon, showLbl) in izuOgasawaraChain {
            let pt = toMapPt(lat, lon)
            let isOga = nm.contains("父島")
            let r = isOga ? 6.5 : 3.8
            ctx.setFillColor(isOga ? rgba(251, 113, 133, vis) : rgba(125, 211, 252, 0.90 * vis))
            ctx.fillEllipse(in: CGRect(x: Double(pt.x) - r, y: Double(pt.y) - r, width: r * 2, height: r * 2))
            if showLbl {
                let dx = isOga ? 14.0 : -11.0
                let al: TextAlign = isOga ? .left : .right
                drawText(
                    ctx, nm, x: Double(pt.x) + dx, y: Double(pt.y),
                    font: makeFont(size: isOga ? 22 : 16, bold: true),
                    color: isOga ? rgba(254, 202, 202, vis) : rgba(165, 218, 242, 0.86 * vis),
                    align: al
                )
            }
        }

        let pTokyo = toMapPt(35.65, 139.76)
        let pChichi = toMapPt(27.08, 142.19)
        let arcProg = easeInOutCubic(progress(t, 9.5, 12.0))
        if arcProg > 0.01 {
            let arcPath = CGMutablePath()
            let segs = 80
            let maxS = max(1, Int(Double(segs) * arcProg))
            for i in 0...maxS {
                let u = Double(i) / Double(segs)
                let ctrlX = Double(pTokyo.x + pChichi.x) * 0.5 - 26.0
                let ctrlY = Double(pTokyo.y + pChichi.y) * 0.5 + 12.0
                let om = 1.0 - u
                let xx = om * om * Double(pTokyo.x) + 2 * om * u * ctrlX + u * u * Double(pChichi.x)
                let yy = om * om * Double(pTokyo.y) + 2 * om * u * ctrlY + u * u * Double(pChichi.y)
                if i == 0 { arcPath.move(to: CGPoint(x: xx, y: yy)) }
                else { arcPath.addLine(to: CGPoint(x: xx, y: yy)) }
            }
            ctx.setStrokeColor(rgba(56, 189, 248, 0.36 * vis))
            ctx.setLineWidth(9.0)
            ctx.setLineCap(.round)
            ctx.addPath(arcPath); ctx.strokePath()

            ctx.setStrokeColor(rgba(224, 247, 255, 0.96 * vis))
            ctx.setLineWidth(3.4)
            ctx.addPath(arcPath); ctx.strokePath()
        }

        ctx.setFillColor(rgba(56, 189, 248, vis))
        ctx.fillEllipse(in: CGRect(x: Double(pTokyo.x) - 6.5, y: Double(pTokyo.y) - 6.5, width: 13, height: 13))
        drawText(ctx, "東京湾（竹芝）", x: Double(pTokyo.x) + 14, y: Double(pTokyo.y) - 4, font: makeFont(size: 21, bold: true), color: rgba(224, 242, 254, vis), align: .left)

        if t >= 10.6 {
            let kmA = easeOutCubic(progress(t, 10.6, 11.5)) * vis
            drawText(ctx, "約 1,000 km", x: Double(pTokyo.x) + 40, y: Double(pTokyo.y + pChichi.y) * 0.5, font: makeHeavyFont(size: 30), color: rgba(103, 232, 249, kmA), align: .left)
        }
        ctx.restoreGState()

        // Right Side Copy ("東京都でありながら、" — enlarged for mobile SNS readability!)
        let tx = 696.0
        let t1 = easeOutCubic(progress(t, 9.4, 10.2)) * vis
        drawText(
            ctx, "INCIDENT STAGE  //  絶海の舞台",
            x: tx, y: 240,
            font: makeMonoFont(size: 21, bold: true),
            color: rgba(103, 232, 249, t1),
            align: .left, tracking: 2.2
        )
        drawText(
            ctx, "東京都でありながら、",
            x: tx, y: 330,
            font: makeMinchoFont(size: 48, bold: true),
            color: rgba(241, 245, 249, t1),
            align: .left,
            shadowColor: rgba(0, 0, 0, 0.78 * t1), shadowBlur: 14, shadowOffsetY: 3
        )
        drawText(
            ctx, "南へ 1,000km 離れた絶海。",
            x: tx, y: 418,
            font: makeMinchoFont(size: 60, bold: true),
            color: rgba(255, 255, 255, t1),
            align: .left,
            shadowColor: rgba(0, 0, 0, 0.82 * t1), shadowBlur: 16, shadowOffsetY: 3
        )

        let lineW = 1040.0 * easeOutCubic(progress(t, 10.5, 11.6))
        if lineW > 2 {
            ctx.saveGState()
            ctx.setStrokeColor(rgba(56, 189, 248, 0.58 * vis))
            ctx.setLineWidth(2.2)
            ctx.move(to: CGPoint(x: tx, y: 494))
            ctx.addLine(to: CGPoint(x: tx + lineW, y: 494))
            ctx.strokePath()
            ctx.restoreGState()
        }

        let t2 = easeOutCubic(progress(t, 11.4, 12.4)) * vis
        if t2 > 0.01 {
            drawText(
                ctx, "東京都 小笠原諸島",
                x: tx, y: 576,
                font: makeHeavyFont(size: 46),
                color: rgba(186, 230, 253, t2),
                align: .left, tracking: 2.0
            )
            drawText(
                ctx, "空港はない。定期船で片道24時間——",
                x: tx, y: 662,
                font: makeMinchoFont(size: 42, bold: true),
                color: rgba(241, 245, 249, t2),
                align: .left,
                shadowColor: rgba(0, 0, 0, 0.78 * t2), shadowBlur: 12, shadowOffsetY: 2
            )
            drawText(
                ctx, "本土からすぐには助けが届かない孤立海域。",
                x: tx, y: 736,
                font: makeMinchoFont(size: 42, bold: true),
                color: rgba(241, 245, 249, t2),
                align: .left,
                shadowColor: rgba(0, 0, 0, 0.78 * t2), shadowBlur: 12, shadowOffsetY: 2
            )
        }
    }

    // =========================================================================
    // ACT 3 (18.1s .. 35.4s):
    //   3A (18.1s..24.3s): Voice Waveform Connecting Tokyo HQ <-> Ogasawara Branch
    //   3B (24.3s..27.0s): Boxes Fade Out -> White Voice Wave Morphs into Ocean Surface Wave!
    //   3C (26.8s..35.0s): Deep-Sea Crimson Point Rises from Below & Pulses 3 Times with Sub-Bass!
    // =========================================================================
    if t >= 18.1 && t < 35.6 {
        let act3In = easeInOutCubic(progress(t, 18.1, 18.9))
        let act3Out = 1.0 - easeInOutCubic(progress(t, KV_START_TIME, KV_START_TIME + 1.1))
        let morph = easeInOutCubic(progress(t, MORPH_START_TIME, MORPH_END_TIME)) // 0 = Voice Wave, 1 = Ocean Surface Wave!

        // Faint aerial water texture during 3A, fading smoothly into pure underwater cross-section as morph -> 1
        if morph < 0.99 {
            let fPos = Double(30 + (Int(round(t * 24.0)) % max(1, AERIAL_FRAMES_JPEG.count - 35)))
            drawAerialBackground(ctx, exactFramePos: fPos, zoom: 1.08, darkOverlay: lerp(0.86, 0.99, morph))
        }

        // 1. Tokyo HQ & Ogasawara Branch UI (fades out cleanly at 23.6s .. 24.6s so ONLY the white wave remains!)
        let uiFadeOut = 1.0 - easeInOutCubic(progress(t, 23.6, 24.6))
        let uiAlpha = act3In * uiFadeOut

        let boxW = 456.0, boxH = 152.0, boxY = 368.0
        let leftBoxX = 76.0
        let rightBoxX = W - 76.0 - boxW

        if uiAlpha > 0.01 {
            drawText(
                ctx, "EMERGENCY JOINT TASK FORCE  //  緊急合同対策本部 音声回線",
                x: W * 0.5, y: 148,
                font: makeMonoFont(size: 21, bold: true),
                color: rgba(103, 232, 249, 0.88 * uiAlpha),
                align: .center, tracking: 2.0
            )

            fillRoundedRect(
                ctx, rect: CGRect(x: leftBoxX, y: boxY, width: boxW, height: boxH), radius: 18,
                fill: rgba(8, 24, 42, 0.92 * uiAlpha),
                stroke: rgba(56, 189, 248, 0.88 * uiAlpha),
                lineWidth: 2.4, shadowAlpha: 0.42 * uiAlpha
            )
            drawText(ctx, "海上保安庁 東京本部", x: leftBoxX + boxW * 0.5, y: boxY + 54, font: makeHeavyFont(size: 35), color: rgba(224, 242, 254, uiAlpha), align: .center)
            drawText(ctx, "東京・霞が関 本部会議室", x: leftBoxX + boxW * 0.5, y: boxY + 108, font: makeFont(size: 22, bold: true), color: rgba(125, 211, 252, 0.92 * uiAlpha), align: .center)

            fillRoundedRect(
                ctx, rect: CGRect(x: rightBoxX, y: boxY, width: boxW, height: boxH), radius: 18,
                fill: rgba(8, 28, 42, 0.92 * uiAlpha),
                stroke: rgba(52, 211, 153, 0.88 * uiAlpha),
                lineWidth: 2.4, shadowAlpha: 0.42 * uiAlpha
            )
            drawText(ctx, "海上保安庁 小笠原支部", x: rightBoxX + boxW * 0.5, y: boxY + 54, font: makeHeavyFont(size: 35), color: rgba(209, 250, 229, uiAlpha), align: .center)
            drawText(ctx, "小笠原・父島 支部会議室", x: rightBoxX + boxW * 0.5, y: boxY + 108, font: makeFont(size: 22, bold: true), color: rgba(110, 231, 183, 0.92 * uiAlpha), align: .center)

            drawText(
                ctx, "◀  1,000km AUDIO LINK  ▶",
                x: W * 0.5, y: boxY - 28,
                font: makeMonoFont(size: 19, bold: true),
                color: rgba(125, 211, 252, 0.85 * uiAlpha),
                align: .center, tracking: 2.0
            )

            let copyIn = easeOutCubic(progress(t, 19.3, 20.3)) * uiAlpha
            if copyIn > 0.01 {
                drawText(
                    ctx, "遠く離れた本部と現場を繋ぐのは、",
                    x: W * 0.5, y: 656,
                    font: makeMinchoFont(size: 46, bold: true),
                    color: rgba(226, 232, 240, copyIn),
                    align: .center
                )
                drawText(
                    ctx, "海を渡る「声」と「音」——",
                    x: W * 0.5, y: 744,
                    font: makeMinchoFont(size: 60, bold: true),
                    color: rgba(255, 255, 255, copyIn),
                    align: .center,
                    shadowColor: rgba(56, 189, 248, 0.48 * copyIn), shadowBlur: 18
                )
            }
        }

        // 2. THE MORPHING WAVE: White Voice Waveform (center) -> Rolling Ocean Surface Wave (full width, upper sea surface!)
        let connectProg = easeInOutCubic(progress(t, 18.5, 19.8))
        let widthExpand = easeInOutCubic(progress(t, MORPH_START_TIME, MORPH_START_TIME + 1.35))
        let wStart = lerp(leftBoxX + boxW + 10.0, 0.0, widthExpand)
        let wEnd   = lerp(rightBoxX - 10.0, W, widthExpand)
        // Rise smoothly from center (y=460) to upper ocean surface (y=212) so the lower 80% of the screen becomes the DEEP SEA!
        let waveBaseY = lerp(boxY + boxH * 0.5, 212.0, morph)

        // Subtle surface micro-vibration when deep-sea sub-bass shockwaves hit from below!
        var surfaceTremor = 0.0
        for ptTime in ABYSS_PULSES {
            let dt = t - ptTime
            if dt >= 0.35 && dt < 1.8 {
                surfaceTremor += sin((dt - 0.35) / 1.45 * Double.pi) * 0.55
            }
        }

        let steps = 320
        let maxStep = max(1, Int(Double(steps) * connectProg))
        var wavePts: [CGPoint] = []
        wavePts.reserveCapacity(maxStep + 1)

        for i in 0...maxStep {
            let u = Double(i) / Double(steps)
            let xx = lerp(wStart, wEnd, u)

            // Voice oscillation (pure white, smooth, never turns red)
            let voiceEnv = sin(clamp(u / max(0.001, connectProg)) * Double.pi)
            let voiceOsc = (sin(u * 58.0 - t * 20.0) * 0.55
                          + sin(u * 104.0 + t * 15.0) * 0.30
                          + cos(u * 27.0 - t * 8.5) * 0.25)
                         * 54.0 * voiceEnv * (0.42 + 0.58 * (0.5 + 0.5 * sin(u * 10.0 - t * 5.2)))

            // Ocean surface swell + subtle tremor when deep-sea soundwaves hit the surface
            let seaOsc = seaSurfaceWaveOffsetY(x: xx, t: t)
                       + sin(xx * 0.09 - t * 18.0) * 3.2 * surfaceTremor

            let yy = waveBaseY + lerp(voiceOsc, seaOsc, morph)
            wavePts.append(CGPoint(x: xx, y: yy))
        }

        // 2A. Underwater Cross-Section Shading & Light Rays BELOW the Ocean Surface Wave (fades in smoothly as wave spans full width)
        let seaFade = easeInOutCubic(progress(morph, 0.42, 1.0))
        if seaFade > 0.005 && wavePts.count >= 2 {
            let seaAlpha = seaFade * act3Out

            // Build full-width closed underwater polygon below the undulating wave line (never clipped on left/right)
            let waterPoly = CGMutablePath()
            if wavePts[0].x > 0.5 {
                waterPoly.move(to: CGPoint(x: 0.0, y: wavePts[0].y))
                waterPoly.addLine(to: wavePts[0])
            } else {
                waterPoly.move(to: wavePts[0])
            }
            for pt in wavePts.dropFirst() { waterPoly.addLine(to: pt) }
            if wavePts.last!.x < W - 0.5 {
                waterPoly.addLine(to: CGPoint(x: W, y: wavePts.last!.y))
            }
            waterPoly.addLine(to: CGPoint(x: W, y: H))
            waterPoly.addLine(to: CGPoint(x: 0.0, y: H))
            waterPoly.closeSubpath()

            ctx.saveGState()
            ctx.addPath(waterPoly)
            ctx.clip()

            // Deep underwater gradient: moonlit turquoise-blue just under the waves -> pitch-black abyss at bottom!
            let uwGrad = CGGradient(
                colorsSpace: colorSpace,
                colors: [
                    rgba(22, 82, 126, 0.56 * seaAlpha), // Just beneath the ocean surface waves
                    rgba(9, 34, 62, 0.80 * seaAlpha),   // Mesopelagic twilight zone
                    rgba(3, 11, 24, 0.95 * seaAlpha),   // Deep sea
                    rgba(1, 3, 9, 0.99 * seaAlpha)      // Pitch-black seabed abyss
                ] as CFArray,
                locations: [0.0, 0.22, 0.55, 1.0]
            )!
            ctx.drawLinearGradient(uwGrad, start: CGPoint(x: W * 0.5, y: waveBaseY - 70), end: CGPoint(x: W * 0.5, y: H), options: [])

            // Soft diagonal underwater light shafts filtering down from the wave surface
            for k in 0..<5 {
                let rayTopX = 280.0 + Double(k) * 335.0 + sin(t * 0.55 + Double(k)) * 28.0
                let rayW = 90.0 + Double(k % 2) * 35.0
                let rayPath = CGMutablePath()
                rayPath.move(to: CGPoint(x: rayTopX - rayW * 0.4, y: waveBaseY - 70))
                rayPath.addLine(to: CGPoint(x: rayTopX + rayW * 0.4, y: waveBaseY - 70))
                rayPath.addLine(to: CGPoint(x: rayTopX + rayW * 1.35 + 45.0, y: waveBaseY + 340))
                rayPath.addLine(to: CGPoint(x: rayTopX - rayW * 1.35 + 45.0, y: waveBaseY + 340))
                rayPath.closeSubpath()

                ctx.saveGState()
                ctx.addPath(rayPath)
                ctx.clip()
                let rGrad = CGGradient(
                    colorsSpace: colorSpace,
                    colors: [
                        rgba(125, 211, 252, 0.085 * seaAlpha),
                        rgba(56, 189, 248, 0.0)
                    ] as CFArray,
                    locations: [0.0, 1.0]
                )!
                ctx.drawLinearGradient(rGrad, start: CGPoint(x: rayTopX, y: waveBaseY - 70), end: CGPoint(x: rayTopX + 45, y: waveBaseY + 340), options: [])
                ctx.restoreGState()
            }

            // Secondary & tertiary depth wave ripples right beneath the main sea surface line (gives unmistakable 3D ocean surface feel!)
            for (depthOff, phShift, op) in [(16.0, 1.1, 0.30), (34.0, 2.3, 0.16)] {
                let subWave = CGMutablePath()
                for s in stride(from: 0.0, through: W, by: 8.0) {
                    let sy = waveBaseY + depthOff + seaSurfaceWaveOffsetY(x: s + phShift * 65.0, t: t * 0.92 + phShift) * 0.78
                    if s == 0.0 { subWave.move(to: CGPoint(x: s, y: sy)) }
                    else { subWave.addLine(to: CGPoint(x: s, y: sy)) }
                }
                ctx.setStrokeColor(rgba(165, 228, 255, op * seaAlpha))
                ctx.setLineWidth(1.6)
                ctx.addPath(subWave)
                ctx.strokePath()
            }

            // Subtle drifting deep-sea marine snow specks (rising slightly as camera feels deep underwater)
            for pIdx in 0..<28 {
                let seedX = fmod(Double(pIdx * 173 + 41), W)
                let baseDepth = 270.0 + fmod(Double(pIdx * 97), 720.0)
                let pySnow = waveBaseY + 50.0 + fmod(baseDepth - t * (6.0 + Double(pIdx % 4) * 2.0) + 1400.0, 760.0)
                let pxSnow = seedX + sin(t * 0.8 + Double(pIdx)) * 12.0
                let rSnow = 1.2 + Double(pIdx % 3) * 0.6
                ctx.setFillColor(rgba(186, 230, 253, 0.16 * seaAlpha))
                ctx.fillEllipse(in: CGRect(x: pxSnow - rSnow, y: pySnow - rSnow, width: rSnow * 2, height: rSnow * 2))
            }

            ctx.restoreGState() // end underwater clip
        }

        // 2B. Draw the Main White Wave Line itself (pure white/cyan glow — never turns red!)
        if wavePts.count >= 2 {
            let mainWavePath = CGMutablePath()
            mainWavePath.move(to: wavePts[0])
            for pt in wavePts.dropFirst() { mainWavePath.addLine(to: pt) }

            ctx.saveGState()
            ctx.setStrokeColor(rgba(125, 211, 252, 0.34 * act3In * act3Out))
            ctx.setLineWidth(CGFloat(lerp(11.0, 8.5, morph)))
            ctx.setLineCap(.round)
            ctx.setLineJoin(.round)
            ctx.addPath(mainWavePath); ctx.strokePath()

            ctx.setStrokeColor(rgba(245, 252, 255, 0.95 * act3In * act3Out))
            ctx.setLineWidth(CGFloat(lerp(2.8, 3.2, morph)))
            ctx.addPath(mainWavePath); ctx.strokePath()
            ctx.restoreGState()
        }

        // 3. DEEP-SEA CRIMSON ENTITY RISES FROM THE BOTTOM & PULSES 3 TIMES WITH HEAVY SUB-BASS! (26.8s .. 35.4s)
        if t >= ENTITY_RISE_START {
            let entityFadeIn = clamp((t - ENTITY_RISE_START) / 0.9) * act3Out
            // Rises slowly from deep below the bottom edge (y = 1045) up into the abyssal water column (y = 635)!
            let riseProg = easeOutCubic(progress(t, ENTITY_RISE_START, 29.4))
            let slowHover = progress(t, 29.4, 34.8) * 20.0
            let px = W * 0.5
            let py = lerp(1045.0, 635.0, riseProg) - slowHover

            var pulseEnergy = 0.0
            for ptTime in ABYSS_PULSES {
                if t >= ptTime {
                    let dt = t - ptTime
                    let env = (dt < 0.16) ? easeOutCubic(dt / 0.16) : exp(-(dt - 0.16) * 1.45)
                    pulseEnergy = max(pulseEnergy, env)

                    // Primary & Secondary Concentric Heavy Sub-Bass Acoustic Shockwaves!
                    for (delay, maxR, baseAlpha, lw) in [(0.0, 360.0, 0.72, 3.4), (0.24, 270.0, 0.48, 2.2), (0.48, 190.0, 0.30, 1.5)] {
                        let rDt = dt - delay
                        if rDt >= 0.0 && rDt < 2.15 {
                            let rProg = rDt / 2.15
                            let rr = 14.0 + easeOutCubic(rProg) * maxR
                            let ra = pow(1.0 - rProg, 1.35) * baseAlpha * entityFadeIn
                            ctx.saveGState()
                            ctx.setStrokeColor(rgba(239, 52, 76, ra))
                            ctx.setLineWidth(CGFloat(lw))
                            ctx.strokeEllipse(in: CGRect(x: px - rr, y: py - rr * 0.74, width: rr * 2, height: rr * 1.48))
                            ctx.restoreGState()
                        }
                    }
                }
            }

            // Standing low-frequency acoustic vibration aura around the rising crimson entity
            let auraR = (52.0 + pulseEnergy * 195.0)
            ctx.saveGState()
            let redGlow = CGGradient(
                colorsSpace: colorSpace,
                colors: [
                    rgba(255, 68, 88, (0.42 + 0.52 * pulseEnergy) * entityFadeIn),
                    rgba(220, 32, 58, (0.20 + 0.32 * pulseEnergy) * entityFadeIn),
                    rgba(110, 8, 24, 0.0)
                ] as CFArray,
                locations: [0.0, 0.38, 1.0]
            )!
            ctx.drawRadialGradient(redGlow, startCenter: CGPoint(x: px, y: py), startRadius: 0,
                                   endCenter: CGPoint(x: px, y: py), endRadius: CGFloat(auraR), options: [])

            // Subtle vibrating low-frequency ring right around the core to convey heavy acoustic emission
            let vibR = 22.0 + pulseEnergy * 26.0 + sin(t * 24.0) * (1.5 + 3.5 * pulseEnergy)
            ctx.setStrokeColor(rgba(251, 113, 133, (0.28 + 0.55 * pulseEnergy) * entityFadeIn))
            ctx.setLineWidth(2.0)
            ctx.strokeEllipse(in: CGRect(x: px - vibR, y: py - vibR, width: vibR * 2, height: vibR * 2))

            // On Pulse 3 (t >= 32.85s), spread crimson glow horizontally into the Key Visual's sunset horizon!
            if t >= ABYSS_PULSES[2] {
                let hSpread = easeInOutCubic(progress(t, ABYSS_PULSES[2] + 0.25, KV_START_TIME + 0.8))
                ctx.saveGState()
                ctx.translateBy(x: CGFloat(px), y: CGFloat(py))
                ctx.scaleBy(x: 4.8, y: 0.85)
                let hGrad = CGGradient(
                    colorsSpace: colorSpace,
                    colors: [
                        rgba(245, 78, 66, 0.54 * hSpread),
                        rgba(190, 42, 68, 0.25 * hSpread),
                        rgba(60, 12, 32, 0.0)
                    ] as CFArray,
                    locations: [0.0, 0.45, 1.0]
                )!
                ctx.drawRadialGradient(hGrad, startCenter: .zero, startRadius: 0, endCenter: .zero, endRadius: 215, options: [])
                ctx.restoreGState()
            }

            // Glowing Crimson Core Point
            let dotR = 6.5 + pulseEnergy * 10.5
            ctx.setFillColor(rgba(255, 215, 220, (0.65 + 0.35 * pulseEnergy) * entityFadeIn))
            ctx.fillEllipse(in: CGRect(x: px - dotR * 0.58, y: py - dotR * 0.58, width: dotR * 1.16, height: dotR * 1.16))
            ctx.setStrokeColor(rgba(244, 63, 94, (0.75 + 0.25 * pulseEnergy) * entityFadeIn))
            ctx.setLineWidth(2.8)
            ctx.strokeEllipse(in: CGRect(x: px - dotR, y: py - dotR, width: dotR * 2, height: dotR * 2))
            ctx.restoreGState()
        }
    }

    // =========================================================================
    // ACT 4 (34.4s .. 46.0s): KEY VISUAL, SOUNDWAVE, TITLE & GENRE TAGLINE!
    // =========================================================================
    if t >= KV_START_TIME {
        let kvFadeIn = easeInOutCubic(progress(t, KV_START_TIME, KV_START_TIME + 1.8))
        let tiltProg = easeInOutCubic(progress(t, KV_START_TIME, 39.4))
        let gentleDrift = progress(t, 39.4, DURATION) * 14.0
        let cropY = lerp(940.0, 424.0, tiltProg) - gentleDrift

        let bgFullH = Double(KV_BG_IMAGE.height)
        drawImageTopDown(
            ctx, KV_BG_IMAGE,
            rect: CGRect(x: 0, y: -cropY, width: W, height: bgFullH),
            alpha: kvFadeIn
        )

        if t >= 39.8 {
            let botGradA = easeOutCubic(progress(t, 39.8, 41.2))
            ctx.saveGState()
            let bGrad = CGGradient(
                colorsSpace: colorSpace,
                colors: [
                    rgba(8, 5, 16, 0.0),
                    rgba(8, 5, 16, 0.45 * botGradA),
                    rgba(5, 3, 12, 0.80 * botGradA)
                ] as CFArray,
                locations: [0.0, 0.52, 1.0]
            )!
            ctx.drawLinearGradient(bGrad, start: CGPoint(x: W * 0.5, y: H - 320), end: CGPoint(x: W * 0.5, y: H), options: [])
            ctx.restoreGState()
        }

        // Animated White KV Soundwave across the twilight sky (37.4s .. 46.0s)
        if t >= 37.4 {
            let waveSweep = easeInOutCubic(progress(t, 37.4, 39.6))
            let waveAlpha = clamp((t - 37.4) / 0.4) * kvFadeIn
            let xLeft = 120.0, xRight = W - 120.0, baseLineY = 318.0

            let totalSteps = 320
            let maxStep = max(1, Int(Double(totalSteps) * waveSweep))
            let wPath = CGMutablePath()
            var tipX = xLeft, tipY = baseLineY

            for i in 0...maxStep {
                let u = Double(i) / Double(totalSteps)
                let xx = lerp(xLeft, xRight, u)
                let liveBreath = (1.0 - progress(t, 39.4, 41.4)) * sin(u * 42.0 - t * 14.0) * 6.0
                let yy = baseLineY + kvWaveformOffsetY(normU: u) + liveBreath * sin(u * Double.pi)
                if i == 0 { wPath.move(to: CGPoint(x: xx, y: yy)) }
                else { wPath.addLine(to: CGPoint(x: xx, y: yy)) }
                tipX = xx; tipY = yy
            }

            ctx.saveGState()
            ctx.setStrokeColor(rgba(255, 240, 252, 0.16 * waveAlpha))
            ctx.setLineWidth(7.5)
            ctx.setLineCap(.round)
            ctx.setLineJoin(.round)
            ctx.addPath(wPath); ctx.strokePath()

            ctx.setStrokeColor(rgba(255, 250, 255, 0.36 * waveAlpha))
            ctx.setLineWidth(2.6)
            ctx.addPath(wPath); ctx.strokePath()

            if waveSweep < 0.99 {
                ctx.setFillColor(rgba(255, 255, 255, 0.88 * waveAlpha))
                ctx.fillEllipse(in: CGRect(x: tipX - 4.5, y: tipY - 4.5, width: 9, height: 9))
            }
            ctx.restoreGState()
        }

        // Extracted Custom Calligraphy Title Logo: 『燃える海を渡る声』 (38.6s .. 46.0s)
        if t >= 38.6 {
            let logoProgress = easeOutCubic(progress(t, 38.6, 41.0))
            let riseOffset = (1.0 - logoProgress) * 16.0

            let scaleLogo = 0.80
            let logoW = Double(KV_LOGO_IMAGE.width) * scaleLogo
            let logoH = Double(KV_LOGO_IMAGE.height) * scaleLogo
            let logoX = (W - logoW) * 0.5
            let logoY = 46.0 + riseOffset
            let logoRect = CGRect(x: logoX, y: logoY, width: logoW, height: logoH)

            let bloomBell = sin(progress(t, 38.6, 42.4) * Double.pi)
            let bloomAlpha = (0.28 + 0.42 * bloomBell) * logoProgress
            drawImageTopDown(
                ctx, KV_LOGO_IMAGE, rect: logoRect,
                alpha: logoProgress * 0.98,
                shadowColor: rgba(255, 215, 235, bloomAlpha),
                shadowBlur: 28.0, shadowOffsetY: 0.0
            )
            drawImageTopDown(
                ctx, KV_LOGO_IMAGE, rect: logoRect,
                alpha: logoProgress,
                shadowColor: rgba(22, 10, 34, 0.48 * logoProgress),
                shadowBlur: 9.0, shadowOffsetY: 4.0
            )
        }

        // Bold Enlarged 1-Line Genre Credit (configurable via --tagline, e.g. LARP版 or トーク・アトラクション版)
        if t >= 40.4 {
            let tagIn = easeOutCubic(progress(t, 40.4, 41.8))
            let tagY = H - 108.0 + (1.0 - tagIn) * 10.0
            let tagText = GENRE_TAGLINE
            var fontSize = 52.0
            var tracking = 3.0
            var tagFont = makeHeavyFont(size: fontSize)
            var m = measureText(tagText, font: tagFont, tracking: tracking)
            if Double(m.width) > 1340.0 {
                let ratio = 1340.0 / Double(m.width)
                fontSize = max(36.0, floor(fontSize * ratio))
                tracking = max(1.5, tracking * ratio)
                tagFont = makeHeavyFont(size: fontSize)
                m = measureText(tagText, font: tagFont, tracking: tracking)
            }

            let halfTextW = Double(m.width) * 0.5
            let maxAvailSide = max(36.0, W * 0.5 - halfTextW - 110.0)
            let lineLen = min(84.0, maxAvailSide) * tagIn
            ctx.saveGState()
            ctx.setStrokeColor(rgba(255, 238, 245, 0.82 * tagIn))
            ctx.setLineWidth(2.4)
            ctx.move(to: CGPoint(x: W * 0.5 - halfTextW - 30.0 - lineLen, y: tagY))
            ctx.addLine(to: CGPoint(x: W * 0.5 - halfTextW - 30.0, y: tagY))
            ctx.move(to: CGPoint(x: W * 0.5 + halfTextW + 30.0, y: tagY))
            ctx.addLine(to: CGPoint(x: W * 0.5 + halfTextW + 30.0 + lineLen, y: tagY))
            ctx.strokePath()
            ctx.restoreGState()

            drawText(
                ctx, tagText,
                x: W * 0.5, y: tagY,
                font: tagFont,
                color: rgba(255, 250, 253, 0.99 * tagIn),
                align: .center, tracking: tracking,
                shadowColor: rgba(6, 3, 14, 0.95 * tagIn),
                shadowBlur: 18.0, shadowOffsetY: 4.0
            )
        }
    }

    // Keep Frame 0 visible (only 15% soft dim at t=0 so IDR keyframe preserves full ocean detail & SNS thumbnail is bright!)
    if t < 0.20 {
        ctx.saveGState()
        ctx.setFillColor(rgba(2, 5, 11, 0.15 * (1.0 - t / 0.20)))
        ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))
        ctx.restoreGState()
    } else if t > 44.6 {
        let outFade = easeInOutCubic(progress(t, 44.6, DURATION))
        ctx.saveGState()
        ctx.setFillColor(rgba(2, 3, 8, outFade))
        ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))
        ctx.restoreGState()
    }
}

// MARK: - Stereo 48kHz Soundscape & SFX Synthesizer (Clean, Zero Harsh Noise!)

struct AudioRNG {
    var state: UInt64 = 0x9E3779B97F4A7C15
    mutating func nextWhite() -> Double {
        state = state &* 6364136223846793005 &+ 1442695040888963407
        let u = Double(state >> 11) / Double(1 << 53)
        return u * 2.0 - 1.0
    }
}

func synthesizeStereoAudio() -> [Float] {
    var stereo = [Float](repeating: 0.0, count: TOTAL_AUDIO_FRAMES * 2)
    var rngL = AudioRNG(state: 31337)
    var rngR = AudioRNG(state: 73313)

    // Surface ocean wave filter states
    var lpSurfL1 = 0.0, lpSurfL2 = 0.0
    var lpSurfR1 = 0.0, lpSurfR2 = 0.0

    // Deep-sea muffled underwater hydrophone filter states (very low cutoff ~110Hz)
    var lpDeepL1 = 0.0, lpDeepL2 = 0.0
    var lpDeepR1 = 0.0, lpDeepR2 = 0.0
    var lpRumbleL = 0.0, lpRumbleR = 0.0

    var linkCarrierPhase = 0.0

    for i in 0..<TOTAL_AUDIO_FRAMES {
        let t = Double(i) / SAMPLE_RATE
        let wL = rngL.nextWhite()
        let wR = rngR.nextWhite()

        var outL = 0.0
        var outR = 0.0

        // 1. Surface Ocean Waves (0..24.4s & 34.4..46.0s)
        let swell = 0.5 + 0.5 * sin(t * 1.10)
        let surfCutoff = (t < 18.2) ? (0.014 + 0.018 * swell) : (0.012 + 0.015 * (0.5 + 0.5 * sin(t * 0.75)))
        lpSurfL1 += surfCutoff * (wL - lpSurfL1)
        lpSurfL2 += surfCutoff * (lpSurfL1 - lpSurfL2)
        lpSurfR1 += surfCutoff * (wR - lpSurfR1)
        lpSurfR2 += surfCutoff * (lpSurfR1 - lpSurfR2)

        let submerge = easeInOutCubic(progress(t, MORPH_START_TIME, MORPH_END_TIME))
        var surfGain = 0.0
        if t < 18.2 {
            let base = (t < BLACKOUT_TIME) ? 0.115 : 0.088
            surfGain = base * clamp(t / 0.25)
        } else if t < MORPH_END_TIME {
            surfGain = 0.045 * (1.0 - submerge)
        } else if t >= KV_START_TIME {
            let duskIn = easeInOutCubic(progress(t, KV_START_TIME, KV_START_TIME + 2.8))
            let duskOut = 1.0 - easeInOutCubic(progress(t, 44.3, DURATION))
            surfGain = 0.088 * duskIn * duskOut
        }
        outL += lpSurfL2 * surfGain
        outR += lpSurfR2 * surfGain

        // 2. Deep-Sea Underwater Ambience ("深海の音": muffled deep underwater current + hydrophone resonance, 24.3s .. 35.6s)
        if t >= MORPH_START_TIME && t < KV_START_TIME + 1.4 {
            let deepIn = submerge
            let deepOut = 1.0 - easeInOutCubic(progress(t, KV_START_TIME, KV_START_TIME + 1.4))
            let deepEnv = deepIn * deepOut

            // Muffled underwater current (< 130Hz warm low-passed water movement)
            let uwCut = 0.0032 + 0.0012 * sin(t * 0.9)
            lpDeepL1 += uwCut * (wL - lpDeepL1)
            lpDeepL2 += uwCut * (lpDeepL1 - lpDeepL2)
            lpDeepR1 += uwCut * (wR - lpDeepR1)
            lpDeepR2 += uwCut * (lpDeepR1 - lpDeepR2)

            // Gentle cavernous deep-ocean pressure resonance (55Hz + 82.4Hz subtle underwater bed)
            let abyssDrone = (sin(2.0 * Double.pi * 55.0 * t) * 0.60
                            + sin(2.0 * Double.pi * 82.41 * t) * 0.40 * (0.6 + 0.4 * sin(t * 0.7))) * 0.075
            outL += (lpDeepL2 * 0.22 + abyssDrone) * deepEnv
            outR += (lpDeepR2 * 0.22 + abyssDrone) * deepEnv
        }

        // 3. Act 1 SOS Marine Beep (ends cleanly at BLACKOUT_TIME with ZERO pop/static!)
        if t < BLACKOUT_TIME {
            for (a, b) in SOS_INTERVALS {
                if t >= a && t <= b {
                    let envIn = clamp((t - a) / 0.008)
                    let envOut = clamp((b - t) / 0.012) // Smooth click-free fade-out even on final cut!
                    let dt = t - a
                    let beep = sin(2.0 * Double.pi * 880.0 * dt) * 0.84 + sin(2.0 * Double.pi * 1760.0 * dt) * 0.16
                    let sig = beep * 0.165 * envIn * envOut
                    outL += sig * 0.94
                    outR += sig * 1.00
                }
            }
        }

        // 4. Act 2 Sleek Map Telemetry Chime & Deep Tension Drone (9.2s .. 18.2s)
        if t >= 9.2 && t < 18.3 {
            for (pTime, freq, pan) in [(9.45, 587.33, -0.2), (10.65, 880.0, -0.1), (11.55, 659.25, +0.2)] {
                let dt = t - pTime
                if dt >= 0 && dt < 1.1 {
                    let tone = sin(2.0 * Double.pi * freq * dt) * clamp(dt / 0.01) * exp(-dt * 4.5) * 0.092
                    outL += tone * (0.5 - 0.35 * pan)
                    outR += tone * (0.5 + 0.35 * pan)
                }
            }
            let dEnv = min(progress(t, 9.3, 10.4), 1.0 - progress(t, 17.4, 18.2))
            let drone = (sin(2.0 * Double.pi * 73.42 * t) * 0.65 + sin(2.0 * Double.pi * 110.0 * t) * 0.35) * 0.062 * dEnv
            outL += drone; outR += drone
        }

        // 5. Act 3A Voice Link Connection (18.2s .. 25.0s, smooth fade into underwater sound, ZERO harsh noise!)
        if t >= 18.2 && t < MORPH_END_TIME {
            for (pTime, freq, pan) in [(18.35, 659.25, -0.35), (18.60, 880.0, +0.35), (19.75, 1046.50, 0.0)] {
                let dt = t - pTime
                if dt >= 0 && dt < 0.85 {
                    let ping = sin(2.0 * Double.pi * freq * dt) * clamp(dt / 0.008) * exp(-dt * 5.8) * 0.10
                    outL += ping * (0.5 - 0.4 * pan)
                    outR += ping * (0.5 + 0.4 * pan)
                }
            }
            if t >= 18.5 && t <= 20.1 {
                let u = progress(t, 18.5, 19.8)
                let env = sin(progress(t, 18.5, 20.1) * Double.pi)
                let f = lerp(293.66, 587.33, easeInOutCubic(u))
                linkCarrierPhase += 2.0 * Double.pi * f / SAMPLE_RATE
                let sh = (sin(linkCarrierPhase) * 0.65 + sin(linkCarrierPhase * 1.5) * 0.35) * env * 0.075
                outL += sh; outR += sh
            }
            let holdEnv = progress(t, 19.2, 20.0) * (1.0 - submerge)
            let hum = (sin(2.0 * Double.pi * 146.83 * t) * 0.5 + sin(2.0 * Double.pi * 220.0 * t) * 0.35 + sin(2.0 * Double.pi * 293.66 * t) * 0.15) * 0.052 * holdEnv
            outL += hum; outR += hum
        }

        // 6. Act 3C Deep-Sea Entity Rising & 3 Heavy Sub-Bass Throbs (28.45s, 30.65s, 32.85s)
        if t >= 27.8 && t < 36.4 {
            lpRumbleL += 0.0040 * (wL - lpRumbleL)
            lpRumbleR += 0.0040 * (wR - lpRumbleR)
            var subTotal = 0.0
            var rEnv = 0.0
            for (idx, ptTime) in ABYSS_PULSES.enumerated() {
                let dt = t - ptTime
                if dt >= 0.0 && dt < 2.35 {
                    let env = clamp(dt / 0.045) * exp(-dt * 1.48) * (0.94 + Double(idx) * 0.12)
                    // Deep visceral underwater sub-bass throb (35Hz + 52.5Hz + 70Hz + 105Hz warm harmonics)
                    let f0 = 35.0 + 10.0 * exp(-dt * 6.8)
                    let subWave = sin(2.0 * Double.pi * f0 * dt) * 0.56
                                + sin(2.0 * Double.pi * (f0 * 1.5) * dt) * 0.24
                                + sin(2.0 * Double.pi * (f0 * 2.0) * dt) * 0.30
                                + sin(2.0 * Double.pi * (f0 * 3.0) * dt) * 0.12 * exp(-dt * 2.2)
                    subTotal += tanh(subWave * 1.55) * env * 0.42
                    rEnv = max(rEnv, env)
                }
            }
            outL += subTotal + lpRumbleL * rEnv * 0.26
            outR += subTotal + lpRumbleR * rEnv * 0.26
        }

        // 7. Act 4 Key Visual Soundwave Shimmer & Cinematic Title Chord (37.2s .. 46.0s)
        if t >= 37.2 {
            if t >= 37.4 && t <= 40.0 {
                let wEnv = sin(progress(t, 37.4, 40.0) * Double.pi)
                let pan = lerp(-0.45, +0.45, progress(t, 37.4, 39.6))
                let bell = (sin(2.0 * Double.pi * 1174.66 * t) * 0.55 + sin(2.0 * Double.pi * 1760.0 * t) * 0.45) * 0.042 * wEnv
                outL += bell * (0.5 - 0.5 * pan)
                outR += bell * (0.5 + 0.5 * pan)
            }
            if t >= 38.3 {
                let padIn = easeInOutCubic(progress(t, 38.3, 40.8))
                let padOut = 1.0 - easeInOutCubic(progress(t, 44.0, DURATION))
                let padEnv = padIn * padOut
                let slowChorus = sin(t * 1.5) * 0.0018
                let cL = sin(2.0 * Double.pi * 73.42 * t) * 0.28
                       + sin(2.0 * Double.pi * 110.00 * (1.0 + slowChorus) * t) * 0.22
                       + sin(2.0 * Double.pi * 146.83 * t) * 0.18
                       + sin(2.0 * Double.pi * 164.81 * (1.0 - slowChorus) * t) * 0.14
                       + sin(2.0 * Double.pi * 174.61 * t) * 0.15
                       + sin(2.0 * Double.pi * 220.00 * (1.0 + slowChorus) * t) * 0.14
                       + sin(2.0 * Double.pi * 293.66 * t) * 0.09
                let cR = sin(2.0 * Double.pi * 73.42 * t) * 0.28
                       + sin(2.0 * Double.pi * 110.00 * (1.0 - slowChorus) * t) * 0.22
                       + sin(2.0 * Double.pi * 146.83 * t) * 0.18
                       + sin(2.0 * Double.pi * 164.81 * (1.0 + slowChorus) * t) * 0.14
                       + sin(2.0 * Double.pi * 174.61 * t) * 0.15
                       + sin(2.0 * Double.pi * 220.00 * (1.0 - slowChorus) * t) * 0.14
                       + sin(2.0 * Double.pi * 293.66 * (1.0 + slowChorus * 0.8) * t) * 0.09
                outL += cL * 0.18 * padEnv
                outR += cR * 0.18 * padEnv
            }
        }

        stereo[i * 2]     = Float(tanh(outL * 1.15) * 0.92)
        stereo[i * 2 + 1] = Float(tanh(outR * 1.15) * 0.92)
    }
    return stereo
}

// MARK: - Bitmap Context, PNG Preview & Deadlock-Free Interleaved MP4 Muxer

func createBitmapContext() -> (CGContext, UnsafeMutableRawPointer, Int) {
    let width = Int(W)
    let height = Int(H)
    let bytesPerRow = width * 4
    let rawData = UnsafeMutableRawPointer.allocate(byteCount: bytesPerRow * height, alignment: 64)
    let colorSpace = CGColorSpace(name: CGColorSpace.sRGB)!
    let bitmapInfo = CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue
    let ctx = CGContext(
        data: rawData, width: width, height: height,
        bitsPerComponent: 8, bytesPerRow: bytesPerRow,
        space: colorSpace, bitmapInfo: bitmapInfo
    )!
    ctx.translateBy(x: 0, y: CGFloat(height))
    ctx.scaleBy(x: 1.0, y: -1.0)
    return (ctx, rawData, bytesPerRow)
}

func savePNG(_ ctx: CGContext, to url: URL) throws {
    guard let image = ctx.makeImage(),
          let dest = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil) else {
        throw NSError(domain: "TeaserGen", code: 1)
    }
    CGImageDestinationAddImage(dest, image, nil)
    if !CGImageDestinationFinalize(dest) {
        throw NSError(domain: "TeaserGen", code: 2)
    }
}

func makeAudioSampleBuffer(from interleavedStereo: [Float], startFrame: Int, frameCount: Int, formatDesc: CMAudioFormatDescription) throws -> CMSampleBuffer {
    let byteCount = frameCount * 2 * MemoryLayout<Float>.size
    var blockBufferOut: CMBlockBuffer?
    let st1 = CMBlockBufferCreateWithMemoryBlock(
        allocator: kCFAllocatorDefault, memoryBlock: nil, blockLength: byteCount,
        blockAllocator: kCFAllocatorDefault, customBlockSource: nil,
        offsetToData: 0, dataLength: byteCount, flags: kCMBlockBufferAssureMemoryNowFlag,
        blockBufferOut: &blockBufferOut
    )
    guard st1 == kCMBlockBufferNoErr, let blockBuffer = blockBufferOut else {
        throw NSError(domain: "AudioGen", code: Int(st1))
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
    var sbufOut: CMSampleBuffer?
    let st2 = CMSampleBufferCreate(
        allocator: kCFAllocatorDefault, dataBuffer: blockBuffer, dataReady: true,
        makeDataReadyCallback: nil, refcon: nil, formatDescription: formatDesc,
        sampleCount: frameCount, sampleTimingEntryCount: 1, sampleTimingArray: &timing,
        sampleSizeEntryCount: 0, sampleSizeArray: nil, sampleBufferOut: &sbufOut
    )
    guard st2 == noErr, let sbuf = sbufOut else {
        throw NSError(domain: "AudioGen", code: Int(st2))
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
            AVVideoAverageBitRateKey: 6_500_000,
            AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
            AVVideoMaxKeyFrameIntervalKey: 60,
            AVVideoAllowFrameReorderingKey: true
        ]
    ]
    let videoInput = AVAssetWriterInput(mediaType: .video, outputSettings: videoSettings)
    videoInput.expectsMediaDataInRealTime = false

    let adaptor = AVAssetWriterInputPixelBufferAdaptor(
        assetWriterInput: videoInput,
        sourcePixelBufferAttributes: [
            kCVPixelBufferPixelFormatTypeKey as String: Int(kCVPixelFormatType_32BGRA),
            kCVPixelBufferWidthKey as String: Int(W),
            kCVPixelBufferHeightKey as String: Int(H)
        ]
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
        mBytesPerPacket: 8, mFramesPerPacket: 1, mBytesPerFrame: 8,
        mChannelsPerFrame: 2, mBitsPerChannel: 32, mReserved: 0
    )
    var audioFormatDescOut: CMAudioFormatDescription?
    guard CMAudioFormatDescriptionCreate(
        allocator: kCFAllocatorDefault, asbd: &asbd, layoutSize: 0, layout: nil,
        magicCookieSize: 0, magicCookie: nil, extensions: nil, formatDescriptionOut: &audioFormatDescOut
    ) == noErr, let audioFormatDesc = audioFormatDescOut else {
        throw NSError(domain: "AudioGen", code: 99)
    }

    guard writer.canAdd(videoInput), writer.canAdd(audioInput) else {
        throw NSError(domain: "TeaserGen", code: 10)
    }
    writer.add(videoInput)
    writer.add(audioInput)

    print("Synthesizing 46s stereo soundscape & SFX ...")
    fflush(stdout)
    let stereoSamples = synthesizeStereoAudio()

    guard writer.startWriting() else {
        throw writer.error ?? NSError(domain: "TeaserGen", code: 11)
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

    while !videoMarkedDone || !audioMarkedDone {
        if writer.status == .failed {
            throw writer.error ?? NSError(domain: "TeaserGen", code: 20)
        }
        let vReady = !videoMarkedDone && videoInput.isReadyForMoreMediaData
        let aReady = !audioMarkedDone && audioInput.isReadyForMoreMediaData

        if !vReady && !aReady {
            idleCycles += 1
            if idleCycles > 2000 {
                throw writer.error ?? NSError(domain: "TeaserGen", code: 21, userInfo: [NSLocalizedDescriptionKey: "Muxer timed out waiting for input readiness"])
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

                guard let pool = adaptor.pixelBufferPool else { throw NSError(domain: "TeaserGen", code: 12) }
                var pixelBufferOut: CVPixelBuffer?
                guard CVPixelBufferPoolCreatePixelBuffer(nil, pool, &pixelBufferOut) == kCVReturnSuccess,
                      let pixelBuffer = pixelBufferOut else {
                    throw NSError(domain: "TeaserGen", code: 13)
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
                    throw writer.error ?? NSError(domain: "TeaserGen", code: 14)
                }
            }
            vFrame += 1
            if vFrame % 150 == 0 || vFrame == TOTAL_FRAMES {
                let pct = Int(Double(vFrame) * 100.0 / Double(TOTAL_FRAMES))
                print(String(format: "Progress: %3d%% (video %d/%d, audio %.1f/%.1fs)", pct, vFrame, TOTAL_FRAMES, Double(aFrame) / SAMPLE_RATE, DURATION))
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
        throw writer.error ?? NSError(domain: "TeaserGen", code: 16)
    }
}

// MARK: - CLI Entrypoint

let args = CommandLine.arguments
if let idx = args.firstIndex(of: "--preview-frames"), idx + 1 < args.count {
    let dirURL = URL(fileURLWithPath: args[idx + 1])
    try FileManager.default.createDirectory(at: dirURL, withIntermediateDirectories: true)
    let (ctx, rawData, _) = createBitmapContext()
    defer { rawData.deallocate() }

    let sampleTimes: [Double] = [1.2, 7.2, 14.0, 21.5, 31.1, 42.8]
    for (i, t) in sampleTimes.enumerated() {
        autoreleasepool {
            ctx.saveGState()
            renderFrame(ctx, time: t)
            ctx.restoreGState()
            let out = dirURL.appendingPathComponent(String(format: "v3_teaser_%02d_t%.1fs.png", i + 1, t))
            try? savePNG(ctx, to: out)
            print("Saved preview: \(out.path)")
        }
    }
} else {
    let outPath: String
    if let idx = args.firstIndex(of: "--output"), idx + 1 < args.count {
        outPath = args[idx + 1]
    } else {
        outPath = "assets/scenarios/project-deep-sea/releases/videos/burning_sea_sns_teaser.mp4"
    }
    print("Encoding 46s SNS Teaser MP4 (1920x1080 30fps + 48kHz stereo audio) to \(outPath) ...")
    fflush(stdout)
    try encodeMP4(to: URL(fileURLWithPath: outPath))
    print("Done: \(outPath)")
}
