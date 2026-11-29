import Foundation
import CoreGraphics
import CoreText
import ImageIO
import AVFoundation
import CoreMedia
import AudioToolbox
import UniformTypeIdentifiers

// MARK: - Math & Easing Helpers

let W: Double = 1920.0
let H: Double = 1080.0
let FPS: Int32 = 30
let DURATION: Double = 68.0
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

// MARK: - Geographic Projection (Cosine-corrected km relative to Tokyo Bay)
// Origin: Tokyo Bay (Takeshiba) 35.65°N, 139.76°E -> (0, 0)
// +X = East (km), +Y = South (km)

let ORIGIN_LAT = 35.65
let ORIGIN_LON = 139.76
let KM_PER_LAT = 111.1
let KM_PER_LON = 95.2 // cos(31°N) * 111.3

struct GeoPoint {
    let lat: Double
    let lon: Double
    var wx: Double { (lon - ORIGIN_LON) * KM_PER_LON }
    var wy: Double { (ORIGIN_LAT - lat) * KM_PER_LAT }
}

struct Camera {
    var centerWX: Double
    var centerWY: Double
    var pxPerKm: Double
    var screenCenterX: Double
    var screenCenterY: Double

    func toScreen(_ gp: GeoPoint) -> CGPoint {
        return toScreenXY(gp.wx, gp.wy)
    }

    func toScreenXY(_ wx: Double, _ wy: Double) -> CGPoint {
        let sx = screenCenterX + (wx - centerWX) * pxPerKm
        let sy = screenCenterY + (wy - centerWY) * pxPerKm
        return CGPoint(x: sx, y: sy)
    }
}

// MARK: - Color Helpers

func rgba(_ r: Int, _ g: Int, _ b: Int, _ a: Double = 1.0) -> CGColor {
    return CGColor(
        colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!,
        components: [CGFloat(r) / 255.0, CGFloat(g) / 255.0, CGFloat(b) / 255.0, CGFloat(a)]
    )!
}

func lerpRGBA(_ r1: Double, _ g1: Double, _ b1: Double, _ a1: Double,
              _ r2: Double, _ g2: Double, _ b2: Double, _ a2: Double,
              _ u: Double) -> CGColor {
    let t = clamp(u)
    return CGColor(
        colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!,
        components: [
            CGFloat(lerp(r1, r2, t) / 255.0),
            CGFloat(lerp(g1, g2, t) / 255.0),
            CGFloat(lerp(b1, b2, t) / 255.0),
            CGFloat(lerp(a1, a2, t))
        ]
    )!
}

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

let honshuLand = smoothCoastline(honshuLandRaw, iterations: 1)
let shikokuLand = smoothCoastline(shikokuLandRaw, iterations: 1)
let kyushuLand = smoothCoastline(kyushuLandRaw, iterations: 1)
let awajiLand = smoothCoastline(awajiLandRaw, iterations: 1)
let sadoLand = smoothCoastline(sadoLandRaw, iterations: 1)
let lakeBiwa = smoothCoastline(lakeBiwaRaw, iterations: 1)
let lakeKasumigaura = smoothCoastline(lakeKasumigauraRaw, iterations: 1)
let lakeKitaura = smoothCoastline(lakeKitauraRaw, iterations: 1)
let lakeHamana = smoothCoastline(lakeHamanaRaw, iterations: 1)
let lakeInawashiro = smoothCoastline(lakeInawashiroRaw, iterations: 1)
let lakeSuwa = smoothCoastline(lakeSuwaRaw, iterations: 1)

// Detailed island polygons (lat, lon) for Ogasawara Archipelago so zoomed view shows real archipelago shapes!
struct IslandPoly {
    let name: String
    let points: [(Double, Double)]
}

let detailedArchipelagoPolys: [IslandPoly] = [
    // Mukojima Retto (聟島列島)
    IslandPoly(name: "聟島", points: [
        (27.705, 142.125), (27.695, 142.155), (27.672, 142.152), (27.668, 142.130), (27.685, 142.118)
    ]),
    IslandPoly(name: "媒島", points: [
        (27.642, 142.172), (27.635, 142.188), (27.616, 142.184), (27.620, 142.168)
    ]),
    IslandPoly(name: "嫁島", points: [
        (27.512, 142.202), (27.504, 142.220), (27.488, 142.214), (27.495, 142.196)
    ]),
    IslandPoly(name: "北ノ島", points: [
        (27.728, 142.100), (27.722, 142.112), (27.714, 142.104)
    ]),

    // Chichijima Retto (父島列島)
    IslandPoly(name: "弟島", points: [
        (27.192, 142.182), (27.185, 142.204), (27.155, 142.202), (27.152, 142.180), (27.172, 142.174)
    ]),
    IslandPoly(name: "兄島", points: [
        (27.145, 142.190), (27.142, 142.222), (27.118, 142.230), (27.108, 142.205), (27.115, 142.186)
    ]),
    IslandPoly(name: "父島", points: [
        (27.102, 142.192), (27.100, 142.224), (27.078, 142.236), (27.048, 142.226),
        (27.038, 142.202), (27.052, 142.184), (27.074, 142.196), // Futami Bay indentation!
        (27.082, 142.184), (27.095, 142.184)
    ]),
    IslandPoly(name: "東島", points: [
        (27.100, 142.244), (27.094, 142.256), (27.084, 142.248)
    ]),
    IslandPoly(name: "西島", points: [
        (27.124, 142.164), (27.118, 142.176), (27.110, 142.166)
    ]),
    IslandPoly(name: "南島", points: [
        (27.044, 142.174), (27.038, 142.184), (27.030, 142.175)
    ]),

    // Hahajima Retto (母島列島)
    IslandPoly(name: "母島", points: [
        (26.718, 142.142), (26.705, 142.162), (26.675, 142.175), (26.645, 142.182),
        (26.612, 142.178), (26.605, 142.160), (26.632, 142.148), (26.668, 142.142), (26.695, 142.134)
    ]),
    IslandPoly(name: "向島", points: [
        (26.612, 142.126), (26.602, 142.138), (26.592, 142.128)
    ]),
    IslandPoly(name: "姉島", points: [
        (26.565, 142.152), (26.555, 142.166), (26.540, 142.158), (26.548, 142.146)
    ]),
    IslandPoly(name: "妹島", points: [
        (26.570, 142.204), (26.562, 142.218), (26.548, 142.210), (26.555, 142.198)
    ]),
    IslandPoly(name: "姪島", points: [
        (26.578, 142.226), (26.570, 142.238), (26.562, 142.228)
    ]),

    // Nishinoshima (西之島)
    IslandPoly(name: "西之島", points: [
        (27.262, 140.870), (27.258, 140.892), (27.238, 140.890), (27.240, 140.868)
    ])
]

struct TransitIsland {
    let name: String
    let sub: String
    let gp: GeoPoint
    let rxKm: Double
    let ryKm: Double
    let passProgress: Double // Route progress [0..1] when arrow passes this island
    let labelSide: Int // -1 = left, +1 = right
    let showInTransit: Bool
}

let transitIslands: [TransitIsland] = [
    TransitIsland(name: "伊豆大島", sub: "約120km", gp: GeoPoint(lat: 34.73, lon: 139.40), rxKm: 5.5, ryKm: 7.5, passProgress: 0.115, labelSide: -1, showInTransit: true),
    TransitIsland(name: "利島", sub: "", gp: GeoPoint(lat: 34.52, lon: 139.28), rxKm: 2.5, ryKm: 2.5, passProgress: 0.14, labelSide: -1, showInTransit: false),
    TransitIsland(name: "新島", sub: "", gp: GeoPoint(lat: 34.37, lon: 139.27), rxKm: 2.8, ryKm: 5.0, passProgress: 0.155, labelSide: -1, showInTransit: false),
    TransitIsland(name: "神津島", sub: "", gp: GeoPoint(lat: 34.21, lon: 139.15), rxKm: 3.2, ryKm: 4.0, passProgress: 0.17, labelSide: -1, showInTransit: false),
    TransitIsland(name: "三宅島", sub: "約180km", gp: GeoPoint(lat: 34.08, lon: 139.52), rxKm: 5.0, ryKm: 5.0, passProgress: 0.185, labelSide: -1, showInTransit: true),
    TransitIsland(name: "御蔵島", sub: "", gp: GeoPoint(lat: 33.87, lon: 139.60), rxKm: 3.2, ryKm: 3.2, passProgress: 0.21, labelSide: -1, showInTransit: false),
    TransitIsland(name: "八丈島", sub: "約290km", gp: GeoPoint(lat: 33.11, lon: 139.80), rxKm: 5.5, ryKm: 7.5, passProgress: 0.295, labelSide: -1, showInTransit: true),
    TransitIsland(name: "青ヶ島", sub: "約360km", gp: GeoPoint(lat: 32.45, lon: 139.76), rxKm: 3.5, ryKm: 4.2, passProgress: 0.368, labelSide: -1, showInTransit: true),
    TransitIsland(name: "須美寿島", sub: "", gp: GeoPoint(lat: 31.44, lon: 140.05), rxKm: 2.4, ryKm: 2.4, passProgress: 0.48, labelSide: -1, showInTransit: false),
    TransitIsland(name: "鳥島", sub: "約580km", gp: GeoPoint(lat: 30.48, lon: 140.30), rxKm: 4.2, ryKm: 4.2, passProgress: 0.585, labelSide: -1, showInTransit: true),
    TransitIsland(name: "孀婦岩", sub: "約650km", gp: GeoPoint(lat: 29.79, lon: 140.34), rxKm: 2.5, ryKm: 2.5, passProgress: 0.660, labelSide: -1, showInTransit: true)
]

// Ferry Route Control Points (Tokyo Bay -> Uraga -> East of Izu Islands -> Pacific -> West of Mukojima -> Chichijima Futami Port)
let routeWaypoints: [GeoPoint] = [
    GeoPoint(lat: 35.65, lon: 139.76), // Tokyo Bay (Takeshiba)
    GeoPoint(lat: 35.48, lon: 139.77),
    GeoPoint(lat: 35.16, lon: 139.78), // Uraga Channel exit
    GeoPoint(lat: 34.73, lon: 139.62), // Off Izu Oshima
    GeoPoint(lat: 34.08, lon: 139.74), // Off Miyakejima
    GeoPoint(lat: 33.11, lon: 139.98), // Off Hachijojima
    GeoPoint(lat: 32.45, lon: 140.02), // Off Aogashima
    GeoPoint(lat: 31.40, lon: 140.28),
    GeoPoint(lat: 30.48, lon: 140.54), // Off Torishima
    GeoPoint(lat: 29.50, lon: 140.92),
    GeoPoint(lat: 28.50, lon: 141.45),
    GeoPoint(lat: 27.70, lon: 141.94), // West of Mukojima Retto
    GeoPoint(lat: 27.26, lon: 142.10),
    GeoPoint(lat: 27.08, lon: 142.19)  // Chichijima (Futami Port)
]

// Precompute dense polyline along Catmull-Rom spline for smooth arc-length parameterization!
struct RouteSample {
    let wx: Double
    let wy: Double
    let distKm: Double
    let angle: Double
}

func catmullRom(_ p0: Double, _ p1: Double, _ p2: Double, _ p3: Double, _ t: Double) -> Double {
    let t2 = t * t
    let t3 = t2 * t
    return 0.5 * ((2.0 * p1) + (-p0 + p2) * t + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2 + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3)
}

func buildDenseRoute() -> [RouteSample] {
    var pts: [(Double, Double)] = []
    let n = routeWaypoints.count
    let stepsPerSeg = 40
    for i in 0..<(n - 1) {
        let p0 = routeWaypoints[max(0, i - 1)]
        let p1 = routeWaypoints[i]
        let p2 = routeWaypoints[i + 1]
        let p3 = routeWaypoints[min(n - 1, i + 2)]
        for s in 0..<stepsPerSeg {
            let u = Double(s) / Double(stepsPerSeg)
            let x = catmullRom(p0.wx, p1.wx, p2.wx, p3.wx, u)
            let y = catmullRom(p0.wy, p1.wy, p2.wy, p3.wy, u)
            pts.append((x, y))
        }
    }
    pts.append((routeWaypoints.last!.wx, routeWaypoints.last!.wy))

    var cumDist: [Double] = [0.0]
    for i in 1..<pts.count {
        let dx = pts[i].0 - pts[i - 1].0
        let dy = pts[i].1 - pts[i - 1].1
        cumDist.append(cumDist.last! + hypot(dx, dy))
    }
    let rawTotal = cumDist.last!
    // Normalize displayed distance cleanly to 1,000 km (real ferry route distance Takeshiba <-> Chichijima is ~1,000 km)
    let scaleTo1000 = 1000.0 / rawTotal

    var samples: [RouteSample] = []
    for i in 0..<pts.count {
        let iPrev = max(0, i - 1)
        let iNext = min(pts.count - 1, i + 1)
        let ang = atan2(pts[iNext].1 - pts[iPrev].1, pts[iNext].0 - pts[iPrev].0)
        samples.append(RouteSample(wx: pts[i].0, wy: pts[i].1, distKm: cumDist[i] * scaleTo1000, angle: ang))
    }
    return samples
}

let ROUTE_SAMPLES = buildDenseRoute()

func sampleRoute(at frac: Double) -> (index: Int, sample: RouteSample) {
    let targetDist = clamp(frac) * 1000.0
    var idx = 0
    for i in 0..<ROUTE_SAMPLES.count {
        if ROUTE_SAMPLES[i].distKm <= targetDist {
            idx = i
        } else {
            break
        }
    }
    return (idx, ROUTE_SAMPLES[idx])
}

// MARK: - Typography & Drawing Primitives

func makeFont(size: Double, bold: Bool) -> CTFont {
    let name = bold ? "HiraginoSans-W6" : "HiraginoSans-W3"
    return CTFontCreateWithName(name as CFString, CGFloat(size), nil)
}

func makeHeavyFont(size: Double) -> CTFont {
    return CTFontCreateWithName("HiraginoSans-W7" as CFString, CGFloat(size), nil)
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
    y: Double, // Visual vertical center or top? Let's make y = vertical center of text cap/box for super predictable alignment!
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

    // Baseline in top-down coordinates: center is y, height is ascent+descent -> baseline = y + (ascent - descent)/2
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
    shadowAlpha: Double = 0.0,
    shadowBlur: Double = 16.0,
    shadowOffsetY: Double = 6.0
) {
    let path = CGPath(roundedRect: rect, cornerWidth: CGFloat(radius), cornerHeight: CGFloat(radius), transform: nil)
    ctx.saveGState()
    if shadowAlpha > 0 {
        ctx.setShadow(offset: CGSize(width: 0, height: -shadowOffsetY), blur: CGFloat(shadowBlur), color: rgba(15, 35, 60, shadowAlpha))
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

// Note on CGContext shadow in flipped top-down context:
// Check shadow direction carefully when previewing PNG!


// MARK: - Key Visual Asset Loader & Top-Down CGImage Helper

func loadCGImage(at path: String) -> CGImage {
    let url = URL(fileURLWithPath: path)
    guard let src = CGImageSourceCreateWithURL(url as CFURL, nil),
          let img = CGImageSourceCreateImageAtIndex(src, 0, nil) else {
        fatalError("Failed to load required image asset at: \(path)")
    }
    return img
}

let KV_BG_IMAGE = loadCGImage(at: "assets/scenarios/project-deep-sea/sources/key_visual_clean_bg.jpg")
let KV_LOGO_IMAGE = loadCGImage(at: "assets/scenarios/project-deep-sea/sources/key_visual_title_logo.png")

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

// MARK: - Shared Event Timing Helpers (Synced Between Video & Audio!)

// SOS Morse Code (··· ——— ···) active on [24.80 .. 29.82], abruptly severed mid-dash at t = 29.82s!
let SOS_INTERVALS: [(Double, Double)] = [
    // Cycle 1 (24.80 .. 27.98)
    (24.80, 24.94), (25.06, 25.20), (25.32, 25.46), // · · ·
    (25.70, 26.08), (26.22, 26.60), (26.74, 27.12), // — — —
    (27.36, 27.50), (27.62, 27.76), (27.88, 28.02), // · · ·
    // Cycle 2 (starts at 28.52, abruptly cut off at 29.82s!)
    (28.52, 28.66), (28.78, 28.92), (29.04, 29.18), // · · ·
    (29.42, 29.82)                                  // — [CUT!]
]
let BLACKOUT_TIME: Double = 29.82
let ABYSS_PULSE_TIMES: [Double] = [47.8, 50.6, 53.4]

func isSOSBeepOn(at t: Double) -> Bool {
    for (a, b) in SOS_INTERVALS {
        if t >= a && t <= b { return true }
    }
    return false
}

// Exact timestamp when Act 1 ferry route passes a given routeFrac in [0..1]
func timeForRouteProgress(_ targetFrac: Double) -> Double {
    var lo = 2.6, hi = 13.8
    for _ in 0..<24 {
        let mid = 0.5 * (lo + hi)
        if easeInOutCubic(progress(mid, 2.6, 13.8)) < targetFrac { lo = mid } else { hi = mid }
    }
    return 0.5 * (lo + hi)
}

// MARK: - Camera Choreography Across Acts 1–3

func cameraAtTime(_ t: Double) -> Camera {
    let startGP = GeoPoint(lat: 35.42, lon: 138.95)
    let routeFrac = easeInOutCubic(progress(t, 2.6, 13.8))
    let (_, curSample) = sampleRoute(at: routeFrac)

    let followBlend = easeInOutCubic(progress(t, 2.6, 5.2))
    let midOceanZoomOut = sin(clamp(progress(t, 3.0, 13.5)) * Double.pi)

    let voyageWX = lerp(startGP.wx, curSample.wx - 25.0, followBlend)
    let voyageWY = lerp(startGP.wy, curSample.wy - 20.0, followBlend)
    let voyageScale = lerp(1.72, 1.52, midOceanZoomOut * 0.85 + followBlend * 0.15)
    let voyageScreenX = lerp(W * 0.60, W * 0.58, followBlend)
    let voyageScreenY = H * 0.52

    // Act 1 Finale: Ogasawara Archipelago Showcase (15.0s -> 22.0s)
    let archCenter = GeoPoint(lat: 27.12, lon: 141.72)
    let archScale = 4.35
    let archScreenX = W * 0.65
    let archScreenY = H * 0.55

    let zoomT = easeInOutCubic(progress(t, 15.0, 18.4))
    let postDrift = progress(t, 18.4, 22.0) * 0.10

    var wx = lerp(voyageWX, archCenter.wx, zoomT)
    var wy = lerp(voyageWY, archCenter.wy, zoomT)
    var scale = lerp(voyageScale, archScale + postDrift, zoomT)
    var sx = lerp(voyageScreenX, archScreenX, zoomT)
    var sy = lerp(voyageScreenY, archScreenY, zoomT)

    // Act 2 (22.0s -> 34.0s): Shift focus to Southwest Ogasawara Sea (Chichijima + SW distress waters centered on full screen)
    if t > 21.8 {
        let swFocus = GeoPoint(lat: 26.94, lon: 141.96)
        let toSW = easeInOutCubic(progress(t, 21.8, 24.6))
        let swDrift = progress(t, 24.6, 34.0) * 0.25
        wx = lerp(wx, swFocus.wx, toSW)
        wy = lerp(wy, swFocus.wy, toSW)
        scale = lerp(scale, 5.35 + swDrift, toSW)
        sx = lerp(sx, W * 0.52, toSW)
        sy = lerp(sy, H * 0.50, toSW)
    }

    // Act 3 (34.0s -> 46.5s): Pull out majestically to frame the entire 1,000km Tokyo HQ <-> Ogasawara Field link!
    if t > 34.0 {
        let pullOut = easeInOutCubic(progress(t, 34.0, 36.8))
        let linkDrift = progress(t, 36.8, 46.0) * 0.02
        wx = lerp(wx, 80.0, pullOut)
        wy = lerp(wy, 475.0, pullOut)
        scale = lerp(scale, 0.72 + linkDrift, pullOut)
        sx = lerp(sx, W * 0.50, pullOut)
        sy = lerp(sy, 505.0, pullOut)
    }

    return Camera(centerWX: wx, centerWY: wy, pxPerKm: scale, screenCenterX: sx, screenCenterY: sy)
}

// Analytical KV Soundwave Curve (matches the Key Visual's flat side tails + dramatic center acoustic spikes!)
func kvWaveformOffsetY(normU: Double) -> Double {
    // normU in [0.0 .. 1.0]; flat tails on [0..0.11] and [0.89..1.0]
    guard normU > 0.10 && normU < 0.90 else { return 0.0 }
    let x = (normU - 0.10) / 0.80 // [0..1]
    let window = pow(sin(x * Double.pi), 1.35)
    // Sum of sharp smooth Gaussian-modulated harmonic wavelets matching the KV sky waveform
    let w1 = sin(x * 38.0 - 0.6) * 0.52
    let w2 = sin(x * 74.0 + 1.1) * 0.36
    let w3 = cos(x * 19.0 - 2.1) * 0.28
    // Prominent deep spike near center-right ("渡") & tall peak near left-center ("え/海") & right ("声")
    let spike1 = -0.85 * exp(-pow((x - 0.24) / 0.032, 2.0))
    let spike2 = +1.15 * exp(-pow((x - 0.49) / 0.026, 2.0)) // downward in top-down screen (+Y)
    let spike3 = -0.92 * exp(-pow((x - 0.76) / 0.028, 2.0))
    return (w1 + w2 + w3) * window * 95.0 + (spike1 + spike2 + spike3) * 112.0
}

// MARK: - Main Frame Renderer (Acts 1–5)

func renderFrame(_ ctx: CGContext, time t: Double) {
    let colorSpace = CGColorSpace(name: CGColorSpace.sRGB)!

    // =========================================================================
    // ACTS 1–3: CARTOGRAPHIC ATLAS -> TACTICAL DARK SEA CHART (0.0s .. 47.4s)
    // =========================================================================
    if t < 47.5 {
        let cam = cameraAtTime(t)
        let routeFrac = easeInOutCubic(progress(t, 2.6, 13.8))
        let (routeIdx, curSample) = sampleRoute(at: routeFrac)
        let archZoom = easeInOutCubic(progress(t, 15.0, 18.4))

        // Transition factor from Bright Atlas (0.0) -> Dark Stormy Tactical Chart (1.0) during 22.0s .. 24.5s
        let darkMode = easeInOutCubic(progress(t, 22.0, 24.5))
        let dayAlpha = 1.0 - darkMode

        // 1. Ocean Background Gradient
        let oceanTop = lerpRGBA(214, 238, 250, 1.0,  8, 23, 40, 1.0, darkMode)
        let oceanMid = lerpRGBA(182, 221, 243, 1.0,  6, 17, 31, 1.0, darkMode)
        let oceanBot = lerpRGBA(154, 205, 235, 1.0,  4, 11, 22, 1.0, darkMode)
        let oceanGrad = CGGradient(
            colorsSpace: colorSpace,
            colors: [oceanTop, oceanMid, oceanBot] as CFArray,
            locations: [0.0, 0.55, 1.0]
        )!
        ctx.drawLinearGradient(oceanGrad, start: CGPoint(x: W * 0.5, y: 0), end: CGPoint(x: W * 0.5, y: H), options: [])

        // 2. Latitude & Longitude Grid Lines
        let fontGrid = makeFont(size: 15, bold: false)
        ctx.saveGState()
        ctx.setStrokeColor(lerpRGBA(255, 255, 255, 0.42, 56, 148, 190, 0.16, darkMode))
        ctx.setLineWidth(1.1)
        ctx.setLineDash(phase: 0, lengths: [6, 6])

        for latDeg in stride(from: 24, through: 41, by: 1) {
            let pL = cam.toScreen(GeoPoint(lat: Double(latDeg), lon: 129.0))
            let pR = cam.toScreen(GeoPoint(lat: Double(latDeg), lon: 147.0))
            if pL.y > -40 && pL.y < H + 40 {
                ctx.move(to: CGPoint(x: 0, y: pL.y))
                ctx.addLine(to: CGPoint(x: W, y: pR.y))
                ctx.strokePath()
                if pL.y > 145 && pL.y < H - 105 && (dayAlpha > 0.2 || latDeg % 2 == 0) {
                    drawText(ctx, "\(latDeg)°N", x: W - 18, y: Double(pL.y) - 12, font: fontGrid,
                             color: lerpRGBA(45, 95, 130, 0.65, 90, 165, 200, 0.42, darkMode), align: .right)
                }
            }
        }
        for lonDeg in stride(from: 131, through: 146, by: 1) {
            let pT = cam.toScreen(GeoPoint(lat: 42.0, lon: Double(lonDeg)))
            let pB = cam.toScreen(GeoPoint(lat: 23.0, lon: Double(lonDeg)))
            if pT.x > -40 && pT.x < W + 40 {
                ctx.move(to: CGPoint(x: pT.x, y: 0))
                ctx.addLine(to: CGPoint(x: pB.x, y: H))
                ctx.strokePath()
                let minLblX = (t < 22.5) ? 460.0 : 80.0
                if Double(pB.x) > minLblX && Double(pB.x) < W - 260 && (dayAlpha > 0.2 || lonDeg % 2 == 0) {
                    drawText(ctx, "\(lonDeg)°E", x: Double(pB.x) + 6, y: H - 20, font: fontGrid,
                             color: lerpRGBA(45, 95, 130, 0.65, 90, 165, 200, 0.42, darkMode), align: .left)
                }
            }
        }
        ctx.restoreGState()

        // 3. Landmasses (Honshu, Shikoku, Kyushu, Awaji, Sado & Lakes)
        func buildGeoPath(_ coords: [(Double, Double)]) -> CGPath {
            let path = CGMutablePath()
            for (i, c) in coords.enumerated() {
                let pt = cam.toScreen(GeoPoint(lat: c.0, lon: c.1))
                if i == 0 { path.move(to: pt) } else { path.addLine(to: pt) }
            }
            path.closeSubpath()
            return path
        }

        let landMassPaths = [
            buildGeoPath(honshuLand), buildGeoPath(shikokuLand), buildGeoPath(kyushuLand),
            buildGeoPath(awajiLand), buildGeoPath(sadoLand)
        ]
        let lakePaths = [
            buildGeoPath(lakeBiwa), buildGeoPath(lakeKasumigaura), buildGeoPath(lakeKitaura),
            buildGeoPath(lakeHamana), buildGeoPath(lakeInawashiro), buildGeoPath(lakeSuwa)
        ]

        ctx.saveGState()
        ctx.setStrokeColor(lerpRGBA(225, 246, 252, 0.75, 34, 128, 168, 0.24, darkMode))
        ctx.setLineWidth(CGFloat(max(6.0, 9.0 * min(1.3, cam.pxPerKm / 2.2))))
        ctx.setLineJoin(.round)
        for lp in landMassPaths { ctx.addPath(lp) }
        ctx.strokePath()
        ctx.restoreGState()

        let landFill = lerpRGBA(244, 240, 224, 1.0, 14, 32, 48, 0.96, darkMode)
        let landStroke = lerpRGBA(115, 138, 122, 0.95, 64, 168, 206, 0.78, darkMode)
        for landPath in landMassPaths {
            ctx.saveGState()
            ctx.setFillColor(landFill)
            ctx.addPath(landPath)
            ctx.fillPath()
            ctx.setStrokeColor(landStroke)
            ctx.setLineWidth(1.8)
            ctx.setLineJoin(.round)
            ctx.addPath(landPath)
            ctx.strokePath()
            ctx.restoreGState()
        }

        let lakeFill = lerpRGBA(196, 229, 246, 1.0, 7, 20, 34, 0.95, darkMode)
        let lakeStroke = lerpRGBA(118, 152, 168, 0.75, 48, 130, 165, 0.55, darkMode)
        for lkPath in lakePaths {
            ctx.saveGState()
            ctx.setFillColor(lakeFill)
            ctx.addPath(lkPath)
            ctx.fillPath()
            ctx.setStrokeColor(lakeStroke)
            ctx.setLineWidth(1.1)
            ctx.addPath(lkPath)
            ctx.strokePath()
            ctx.restoreGState()
        }

        // Geographic labels on Honshu during Act 1
        let honshuPos = cam.toScreen(GeoPoint(lat: 36.32, lon: 137.98))
        if honshuPos.y > -200 && honshuPos.y < H + 100 && dayAlpha > 0.05 {
            drawText(ctx, "本 州", x: Double(honshuPos.x), y: Double(honshuPos.y), font: makeFont(size: 26, bold: true), color: rgba(90, 102, 95, 0.75 * dayAlpha), align: .center, tracking: 8.0)

            let fujiPt = cam.toScreen(GeoPoint(lat: 35.36, lon: 138.73))
            ctx.saveGState()
            let fPath = CGMutablePath()
            fPath.move(to: CGPoint(x: fujiPt.x - 11, y: fujiPt.y + 8))
            fPath.addLine(to: CGPoint(x: fujiPt.x, y: fujiPt.y - 10))
            fPath.addLine(to: CGPoint(x: fujiPt.x + 11, y: fujiPt.y + 8))
            fPath.closeSubpath()
            ctx.setFillColor(rgba(120, 150, 185, 0.85 * dayAlpha))
            ctx.addPath(fPath)
            ctx.fillPath()
            ctx.restoreGState()
            drawText(ctx, "富士山", x: Double(fujiPt.x), y: Double(fujiPt.y) + 21, font: makeFont(size: 16, bold: true), color: rgba(75, 90, 105, 0.85 * dayAlpha), align: .center)

            let izuPenPt = cam.toScreen(GeoPoint(lat: 34.97, lon: 138.93))
            drawText(ctx, "伊豆半島", x: Double(izuPenPt.x), y: Double(izuPenPt.y), font: makeFont(size: 13.0, bold: true), color: rgba(85, 100, 95, 0.82 * dayAlpha), align: .center, strokeColor: rgba(244, 240, 224, 0.85 * dayAlpha), strokeWidth: 3.0)

            let bosoPt = cam.toScreen(GeoPoint(lat: 35.24, lon: 140.16))
            drawText(ctx, "房総半島", x: Double(bosoPt.x), y: Double(bosoPt.y), font: makeFont(size: 13.5, bold: true), color: rgba(85, 100, 95, 0.82 * dayAlpha), align: .center, strokeColor: rgba(244, 240, 224, 0.85 * dayAlpha), strokeWidth: 3.0)
        }

        // 4. Transit Islands (Izu Islands -> Nanpo Islands)
        for isl in transitIslands {
            let pt = cam.toScreen(isl.gp)
            guard pt.y > -80 && pt.y < H + 80 && pt.x > -80 && pt.x < W + 80 else { continue }

            let rx = max(3.6, isl.rxKm * cam.pxPerKm * 0.95)
            let ry = max(3.6, isl.ryKm * cam.pxPerKm * 0.95)

            let haloRect = CGRect(x: Double(pt.x) - rx - 5, y: Double(pt.y) - ry - 5, width: (rx + 5) * 2, height: (ry + 5) * 2)
            ctx.saveGState()
            ctx.setFillColor(lerpRGBA(210, 245, 248, 0.65, 38, 128, 168, 0.22, darkMode))
            ctx.fillEllipse(in: haloRect)

            if dayAlpha > 0.1 && isl.showInTransit && routeFrac >= isl.passProgress {
                let sincePass = progress(routeFrac, isl.passProgress, min(1.0, isl.passProgress + 0.14))
                if sincePass < 1.0 {
                    let ringR = max(rx, ry) + 8.0 + sincePass * 36.0
                    ctx.setStrokeColor(rgba(230, 95, 60, (1.0 - sincePass) * 0.75 * dayAlpha))
                    ctx.setLineWidth(2.5)
                    ctx.strokeEllipse(in: CGRect(x: Double(pt.x) - ringR, y: Double(pt.y) - ringR, width: ringR * 2, height: ringR * 2))
                }
            }

            let bodyRect = CGRect(x: Double(pt.x) - rx, y: Double(pt.y) - ry, width: rx * 2, height: ry * 2)
            ctx.setFillColor(lerpRGBA(205, 232, 185, 1.0, 20, 48, 66, 0.96, darkMode))
            ctx.fillEllipse(in: bodyRect)
            ctx.setStrokeColor(lerpRGBA(52, 118, 72, 0.95, 78, 188, 224, 0.85, darkMode))
            ctx.setLineWidth(1.8)
            ctx.strokeEllipse(in: bodyRect)
            ctx.restoreGState()

            if dayAlpha > 0.05 && isl.showInTransit && !(Double(pt.y) > H - 118.0 && t < 18.2) {
                let passed = routeFrac >= isl.passProgress - 0.03
                let labelAlpha = (passed ? 1.0 : 0.78) * dayAlpha
                let fontName = makeFont(size: passed ? 21 : 18, bold: true)
                let offsetX = Double(isl.labelSide) * (rx + 14.0)
                let align: TextAlign = isl.labelSide < 0 ? .right : .left
                drawText(ctx, isl.name, x: Double(pt.x) + offsetX, y: Double(pt.y) - (isl.sub.isEmpty ? 0 : 8),
                         font: fontName, color: rgba(24, 42, 62, labelAlpha), align: align,
                         strokeColor: rgba(255, 255, 255, 0.92 * labelAlpha), strokeWidth: 4.5)
                if !isl.sub.isEmpty && passed {
                    let subAlpha = clamp((routeFrac - (isl.passProgress - 0.02)) / 0.05) * dayAlpha
                    drawText(ctx, "東京から\(isl.sub)", x: Double(pt.x) + offsetX, y: Double(pt.y) + 14,
                             font: makeFont(size: 14, bold: true), color: rgba(45, 95, 138, 0.92 * subAlpha), align: align,
                             strokeColor: rgba(255, 255, 255, 0.90 * subAlpha), strokeWidth: 4.0)
                }
            } else if darkMode > 0.6 && t >= 36.2 && (isl.name == "伊豆大島" || isl.name == "八丈島" || isl.name == "鳥島") {
                let subLblA = easeOutCubic(progress(t, 36.2, 37.5)) * 0.62
                drawText(ctx, isl.name, x: Double(pt.x) - rx - 10, y: Double(pt.y),
                         font: makeFont(size: 13.5, bold: true), color: rgba(135, 192, 218, subLblA), align: .right)
            }
        }

        // 5. Ogasawara Archipelago Islands
        let groupCenters: [(GeoPoint, Double, Double, String, String)] = [
            (GeoPoint(lat: 27.61, lon: 142.16), 14.0, 26.0, "聟島列島", "（聟島・媒島・嫁島など）"),
            (GeoPoint(lat: 27.11, lon: 142.20), 18.0, 26.0, "父島列島", "（父島・兄島・弟島など）"),
            (GeoPoint(lat: 26.63, lon: 142.17), 16.0, 28.0, "母島列島", "（母島・姉島・妹島など）")
        ]

        for (gp, rxKm, ryKm, _, _) in groupCenters {
            let c = cam.toScreen(gp)
            let rx = max(10.0, rxKm * cam.pxPerKm)
            let ry = max(14.0, ryKm * cam.pxPerKm)
            ctx.saveGState()
            ctx.setFillColor(lerpRGBA(165, 235, 242, 0.48, 24, 92, 128, 0.24, darkMode))
            ctx.fillEllipse(in: CGRect(x: Double(c.x) - rx, y: Double(c.y) - ry, width: rx * 2, height: ry * 2))
            ctx.restoreGState()
        }

        for poly in detailedArchipelagoPolys {
            let pPath = buildGeoPath(poly.points)
            var sumLat = 0.0, sumLon = 0.0
            for p in poly.points { sumLat += p.0; sumLon += p.1 }
            let cGP = GeoPoint(lat: sumLat / Double(poly.points.count), lon: sumLon / Double(poly.points.count))
            let cPt = cam.toScreen(cGP)

            ctx.saveGState()
            ctx.setStrokeColor(lerpRGBA(195, 248, 250, 0.80, 45, 148, 188, 0.34, darkMode))
            ctx.setLineWidth(CGFloat(3.5 + min(1.0, cam.pxPerKm / 4.0) * 4.5))
            ctx.setLineJoin(.round)
            ctx.addPath(pPath)
            ctx.strokePath()

            let isMain = (poly.name == "父島" || poly.name == "母島")
            ctx.setFillColor(isMain
                ? lerpRGBA(182, 224, 152, 1.0, 24, 62, 82, 0.98, darkMode)
                : lerpRGBA(198, 230, 174, 1.0, 20, 50, 68, 0.95, darkMode))
            ctx.addPath(pPath)
            ctx.fillPath()

            ctx.setStrokeColor(isMain
                ? lerpRGBA(32, 105, 58, 1.0, 96, 212, 248, 0.95, darkMode)
                : lerpRGBA(48, 118, 68, 0.95, 72, 178, 214, 0.85, darkMode))
            ctx.setLineWidth(isMain ? 2.2 : 1.6)
            ctx.setLineJoin(.round)
            ctx.addPath(pPath)
            ctx.strokePath()

            if cam.pxPerKm < 2.2 && (poly.name == "父島" || poly.name == "母島" || poly.name == "聟島" || poly.name == "西之島") {
                let r = (poly.name == "父島") ? 6.0 : 4.5
                let fade = clamp((2.2 - cam.pxPerKm) / 1.2)
                ctx.setFillColor(lerpRGBA(182, 224, 152, fade, 56, 189, 248, fade, darkMode))
                ctx.fillEllipse(in: CGRect(x: Double(cPt.x) - r, y: Double(cPt.y) - r, width: r * 2, height: r * 2))
            }
            ctx.restoreGState()
        }

        // =====================================================================
        // ACT 1 SPECIFIC OVERLAYS (0.0s .. 22.4s): Route, Archipelago, Left Panel
        // =====================================================================
        let act1Vis = 1.0 - easeInOutCubic(progress(t, 21.4, 22.5))
        if act1Vis > 0.01 {
            // Ferry Route Arrow
            if t >= 2.4 {
                let routeAppear = clamp((t - 2.4) / 0.4) * act1Vis
                let maxIdx = max(1, routeIdx)
                let routePath = CGMutablePath()
                for i in 0...maxIdx {
                    let s = ROUTE_SAMPLES[i]
                    let pt = cam.toScreenXY(s.wx, s.wy)
                    if i == 0 { routePath.move(to: pt) } else { routePath.addLine(to: pt) }
                }

                ctx.saveGState()
                ctx.setStrokeColor(rgba(255, 255, 255, 0.95 * routeAppear))
                ctx.setLineWidth(13.0)
                ctx.setLineCap(.round)
                ctx.setLineJoin(.round)
                ctx.addPath(routePath)
                ctx.strokePath()

                ctx.setStrokeColor(rgba(228, 78, 52, 0.98 * routeAppear))
                ctx.setLineWidth(7.5)
                ctx.setLineCap(.round)
                ctx.setLineJoin(.round)
                ctx.addPath(routePath)
                ctx.strokePath()
                ctx.restoreGState()

                let milestoneFade = (1.0 - archZoom) * act1Vis
                if milestoneFade > 0.05 {
                    for kmMark in [200.0, 400.0, 600.0, 800.0] {
                        if curSample.distKm >= kmMark + 15.0 {
                            let (_, mSample) = sampleRoute(at: kmMark / 1000.0)
                            let mPt = cam.toScreenXY(mSample.wx, mSample.wy)
                            if mPt.y > 60 && mPt.y < H - 60 {
                                ctx.saveGState()
                                ctx.setFillColor(rgba(255, 255, 255, 0.95 * milestoneFade))
                                ctx.fillEllipse(in: CGRect(x: Double(mPt.x) - 5.5, y: Double(mPt.y) - 5.5, width: 11, height: 11))
                                ctx.setStrokeColor(rgba(228, 78, 52, 0.95 * milestoneFade))
                                ctx.setLineWidth(2.2)
                                ctx.strokeEllipse(in: CGRect(x: Double(mPt.x) - 5.5, y: Double(mPt.y) - 5.5, width: 11, height: 11))
                                ctx.restoreGState()
                                drawText(ctx, "\(Int(kmMark))km", x: Double(mPt.x) + 16, y: Double(mPt.y),
                                         font: makeFont(size: 16, bold: true), color: rgba(195, 58, 36, 0.90 * milestoneFade), align: .left,
                                         strokeColor: rgba(255, 255, 255, 0.92 * milestoneFade), strokeWidth: 4.0)
                            }
                        }
                    }
                }

                let tipPt = cam.toScreenXY(curSample.wx, curSample.wy)
                let prevIdx = max(0, maxIdx - 6)
                let prevPt = cam.toScreenXY(ROUTE_SAMPLES[prevIdx].wx, ROUTE_SAMPLES[prevIdx].wy)
                let screenAng = (maxIdx > 2) ? atan2(Double(tipPt.y - prevPt.y), Double(tipPt.x - prevPt.x)) : (Double.pi * 0.5)

                ctx.saveGState()
                ctx.translateBy(x: tipPt.x, y: tipPt.y)
                ctx.rotate(by: CGFloat(screenAng))
                let arrowHead = CGMutablePath()
                arrowHead.move(to: CGPoint(x: 16, y: 0))
                arrowHead.addLine(to: CGPoint(x: -13, y: -13))
                arrowHead.addLine(to: CGPoint(x: -7, y: 0))
                arrowHead.addLine(to: CGPoint(x: -13, y: 13))
                arrowHead.closeSubpath()
                ctx.setStrokeColor(rgba(255, 255, 255, 0.98 * routeAppear))
                ctx.setLineWidth(5.5)
                ctx.setLineJoin(.round)
                ctx.addPath(arrowHead)
                ctx.strokePath()
                ctx.setFillColor(rgba(228, 78, 52, 1.0 * routeAppear))
                ctx.addPath(arrowHead)
                ctx.fillPath()
                ctx.restoreGState()
            }

            // Tokyo Bay Departure Marker
            let tokyoPt = cam.toScreen(GeoPoint(lat: 35.65, lon: 139.76))
            if tokyoPt.y > -80 && tokyoPt.y < H + 80 {
                let pinPop = easeOutBack(progress(t, 0.4, 1.1)) * act1Vis
                if pinPop > 0.01 {
                    let pulse = (sin(t * 4.0) * 0.5 + 0.5)
                    let pR = (14.0 + pulse * 10.0) * pinPop
                    ctx.saveGState()
                    ctx.setFillColor(rgba(228, 78, 52, 0.22 * act1Vis))
                    ctx.fillEllipse(in: CGRect(x: Double(tokyoPt.x) - pR, y: Double(tokyoPt.y) - pR, width: pR * 2, height: pR * 2))
                    let dotR = 8.5 * pinPop
                    ctx.setFillColor(rgba(228, 78, 52, act1Vis))
                    ctx.fillEllipse(in: CGRect(x: Double(tokyoPt.x) - dotR, y: Double(tokyoPt.y) - dotR, width: dotR * 2, height: dotR * 2))
                    ctx.setStrokeColor(rgba(255, 255, 255, act1Vis))
                    ctx.setLineWidth(3.0)
                    ctx.strokeEllipse(in: CGRect(x: Double(tokyoPt.x) - dotR, y: Double(tokyoPt.y) - dotR, width: dotR * 2, height: dotR * 2))
                    ctx.restoreGState()

                    let boxW = 240.0, boxH = 68.0
                    let bx = Double(tokyoPt.x) - boxW - 26.0
                    let by = Double(tokyoPt.y) - boxH - 16.0
                    ctx.saveGState()
                    ctx.setStrokeColor(rgba(228, 78, 52, 0.90 * clamp(pinPop)))
                    ctx.setLineWidth(2.4)
                    ctx.move(to: CGPoint(x: bx + boxW - 14, y: by + boxH))
                    ctx.addLine(to: CGPoint(x: Double(tokyoPt.x) - 6, y: Double(tokyoPt.y) - 5))
                    ctx.strokePath()
                    ctx.restoreGState()

                    fillRoundedRect(ctx, rect: CGRect(x: bx, y: by, width: boxW, height: boxH), radius: 14,
                                    fill: rgba(255, 255, 255, 0.95 * clamp(pinPop)),
                                    stroke: rgba(228, 78, 52, 0.85 * clamp(pinPop)), lineWidth: 2.2, shadowAlpha: 0.14 * clamp(pinPop))
                    drawText(ctx, "出発：東京湾", x: bx + 18, y: by + 24, font: makeHeavyFont(size: 22), color: rgba(205, 58, 35, clamp(pinPop)), align: .left)
                    drawText(ctx, "東京都港区 竹芝ふ頭", x: bx + 18, y: by + 50, font: makeFont(size: 14, bold: true), color: rgba(85, 100, 118, clamp(pinPop)), align: .left)
                }
            }

            // Chichijima Arrival & Archipelago Cluster Annotations (13.6s -> 22.0s)
            if t >= 13.6 {
                let chichiPt = cam.toScreen(GeoPoint(lat: 27.08, lon: 142.19))
                let arrPop = easeOutBack(progress(t, 13.6, 14.3)) * act1Vis
                let ringT = progress(t, 13.6, 15.2)
                if ringT < 1.0 {
                    let r1 = 12.0 + ringT * 58.0
                    ctx.saveGState()
                    ctx.setStrokeColor(rgba(228, 78, 52, (1.0 - ringT) * 0.85 * act1Vis))
                    ctx.setLineWidth(3.0)
                    ctx.strokeEllipse(in: CGRect(x: Double(chichiPt.x) - r1, y: Double(chichiPt.y) - r1, width: r1 * 2, height: r1 * 2))
                    ctx.restoreGState()
                }
                let dotR = 8.0 * clamp(arrPop)
                ctx.saveGState()
                ctx.setFillColor(rgba(228, 78, 52, act1Vis))
                ctx.fillEllipse(in: CGRect(x: Double(chichiPt.x) - dotR, y: Double(chichiPt.y) - dotR, width: dotR * 2, height: dotR * 2))
                ctx.setStrokeColor(rgba(255, 255, 255, act1Vis))
                ctx.setLineWidth(2.8)
                ctx.strokeEllipse(in: CGRect(x: Double(chichiPt.x) - dotR, y: Double(chichiPt.y) - dotR, width: dotR * 2, height: dotR * 2))
                ctx.restoreGState()

                if archZoom < 0.85 {
                    let preFade = (1.0 - archZoom / 0.85) * clamp(arrPop)
                    drawText(ctx, "到着：父島", x: Double(chichiPt.x) + 20, y: Double(chichiPt.y) - 4,
                             font: makeHeavyFont(size: 26), color: rgba(195, 48, 28, preFade), align: .left,
                             strokeColor: rgba(255, 255, 255, 0.96 * preFade), strokeWidth: 5.0)
                }
            }

            if t >= 16.0 {
                let clusterAlpha = easeOutCubic(progress(t, 16.0, 17.5)) * act1Vis
                for (gp, rxKm, ryKm, groupTitle, groupSub) in groupCenters {
                    let c = cam.toScreen(gp)
                    let rx = rxKm * cam.pxPerKm * 1.15
                    let ry = ryKm * cam.pxPerKm * 1.08
                    ctx.saveGState()
                    ctx.setStrokeColor(rgba(22, 112, 155, 0.55 * clusterAlpha))
                    ctx.setLineWidth(2.0)
                    ctx.setLineDash(phase: 0, lengths: [7, 5])
                    ctx.strokeEllipse(in: CGRect(x: Double(c.x) - rx, y: Double(c.y) - ry, width: rx * 2, height: ry * 2))
                    ctx.restoreGState()

                    let lx = Double(c.x) + rx + 18.0
                    let ly = Double(c.y)
                    drawText(ctx, groupTitle, x: lx, y: ly - 11, font: makeHeavyFont(size: 22), color: rgba(18, 65, 98, clusterAlpha), align: .left, strokeColor: rgba(255, 255, 255, 0.95 * clusterAlpha), strokeWidth: 4.5)
                    drawText(ctx, groupSub, x: lx, y: ly + 14, font: makeFont(size: 15, bold: true), color: rgba(48, 92, 122, clusterAlpha), align: .left, strokeColor: rgba(255, 255, 255, 0.92 * clusterAlpha), strokeWidth: 4.0)
                }

                let chichiMainPt = cam.toScreen(GeoPoint(lat: 27.065, lon: 142.21))
                let cbW = 248.0, cbH = 72.0
                let cbx = Double(chichiMainPt.x) - cbW - 38.0
                let cby = Double(chichiMainPt.y) - cbH * 0.5 + 8.0
                ctx.saveGState()
                ctx.setStrokeColor(rgba(228, 78, 52, 0.9 * clusterAlpha))
                ctx.setLineWidth(2.5)
                ctx.move(to: CGPoint(x: cbx + cbW, y: cby + cbH * 0.5))
                ctx.addLine(to: CGPoint(x: Double(chichiMainPt.x) - 10, y: Double(chichiMainPt.y)))
                ctx.strokePath()
                ctx.restoreGState()

                fillRoundedRect(ctx, rect: CGRect(x: cbx, y: cby, width: cbW, height: cbH), radius: 13,
                                fill: rgba(255, 255, 255, 0.96 * clusterAlpha), stroke: rgba(228, 78, 52, 0.90 * clusterAlpha), lineWidth: 2.4, shadowAlpha: 0.15 * clusterAlpha)
                drawText(ctx, "父島（ちちじま）", x: cbx + 16, y: cby + 24, font: makeHeavyFont(size: 22), color: rgba(202, 52, 32, clusterAlpha), align: .left)
                drawText(ctx, "定期船の発着港がある中心の島", x: cbx + 16, y: cby + 50, font: makeFont(size: 14.5, bold: true), color: rgba(65, 82, 98, clusterAlpha), align: .left)

                let hahaPt = cam.toScreen(GeoPoint(lat: 26.66, lon: 142.16))
                drawText(ctx, "母島（ははじま）", x: Double(hahaPt.x) - 22, y: Double(hahaPt.y) - 8, font: makeHeavyFont(size: 20), color: rgba(24, 72, 52, clusterAlpha), align: .right, strokeColor: rgba(255, 255, 255, 0.95 * clusterAlpha), strokeWidth: 4.5)

                let nishiPt = cam.toScreen(GeoPoint(lat: 27.25, lon: 140.88))
                drawText(ctx, "西之島", x: Double(nishiPt.x), y: Double(nishiPt.y) - 22, font: makeHeavyFont(size: 20), color: rgba(28, 58, 78, clusterAlpha), align: .center, strokeColor: rgba(255, 255, 255, 0.95 * clusterAlpha), strokeWidth: 4.5)
                drawText(ctx, "（火山噴火で成長した新島）", x: Double(nishiPt.x), y: Double(nishiPt.y) + 22, font: makeFont(size: 14, bold: true), color: rgba(58, 88, 105, clusterAlpha), align: .center, strokeColor: rgba(255, 255, 255, 0.92 * clusterAlpha), strokeWidth: 3.8)
            }

            // Left Overview Panel (slides in at 0.5s, slides cleanly out at 21.4s..22.5s)
            let leftAppear = easeOutCubic(progress(t, 0.5, 1.4)) * act1Vis
            if leftAppear > 0.01 {
                let panelX = 44.0 + (1.0 - leftAppear) * (-48.0)
                let panelY = 42.0
                let panelW = 396.0
                let panelH = H - 84.0

                fillRoundedRect(ctx, rect: CGRect(x: panelX, y: panelY, width: panelW, height: panelH), radius: 22,
                                fill: rgba(255, 255, 255, 0.94 * leftAppear), stroke: rgba(190, 214, 232, 0.95 * leftAppear),
                                lineWidth: 2.0, shadowAlpha: 0.14 * leftAppear, shadowBlur: 22.0)

                drawText(ctx, "日本の本州との位置関係", x: panelX + 26, y: panelY + 34, font: makeFont(size: 15, bold: true), color: rgba(55, 112, 156, leftAppear), align: .left, tracking: 1.0)
                drawText(ctx, "東京湾から南へ 1,000km", x: panelX + 26, y: panelY + 64, font: makeHeavyFont(size: 24), color: rgba(22, 40, 62, leftAppear), align: .left)

                let miniX = panelX + 22.0, miniY = panelY + 92.0, miniW = panelW - 44.0, miniH = 580.0
                fillRoundedRect(ctx, rect: CGRect(x: miniX, y: miniY, width: miniW, height: miniH), radius: 14,
                                fill: rgba(205, 233, 248, leftAppear), stroke: rgba(170, 204, 226, leftAppear), lineWidth: 1.5)

                ctx.saveGState()
                ctx.clip(to: CGRect(x: miniX, y: miniY, width: miniW, height: miniH))
                let miniCam = Camera(centerWX: -32.0, centerWY: 345.0, pxPerKm: 0.355, screenCenterX: miniX + miniW * 0.50, screenCenterY: miniY + miniH * 0.50)
                func buildMiniPath(_ coords: [(Double, Double)]) -> CGPath {
                    let p = CGMutablePath()
                    for (i, c) in coords.enumerated() {
                        let pt = miniCam.toScreen(GeoPoint(lat: c.0, lon: c.1))
                        if i == 0 { p.move(to: pt) } else { p.addLine(to: pt) }
                    }
                    p.closeSubpath()
                    return p
                }
                for mp in [buildMiniPath(honshuLand), buildMiniPath(shikokuLand), buildMiniPath(kyushuLand), buildMiniPath(awajiLand), buildMiniPath(sadoLand)] {
                    ctx.setFillColor(rgba(242, 238, 222, leftAppear))
                    ctx.addPath(mp); ctx.fillPath()
                    ctx.setStrokeColor(rgba(120, 140, 126, 0.9 * leftAppear))
                    ctx.setLineWidth(1.0); ctx.addPath(mp); ctx.strokePath()
                }
                let mHonshuLbl = miniCam.toScreen(GeoPoint(lat: 36.25, lon: 138.35))
                drawText(ctx, "本州", x: Double(mHonshuLbl.x), y: Double(mHonshuLbl.y), font: makeFont(size: 14, bold: true), color: rgba(92, 104, 98, leftAppear), align: .center)

                let miniIslands: [(String, GeoPoint, Bool)] = [
                    ("伊豆大島", GeoPoint(lat: 34.73, lon: 139.40), true),
                    ("八丈島", GeoPoint(lat: 33.11, lon: 139.80), true),
                    ("鳥島", GeoPoint(lat: 30.48, lon: 140.30), true),
                    ("西之島", GeoPoint(lat: 27.25, lon: 140.88), false),
                    ("父島", GeoPoint(lat: 27.08, lon: 142.19), true)
                ]
                for (nm, gp, showLbl) in miniIslands {
                    let p = miniCam.toScreen(gp)
                    let r = (nm == "父島") ? 4.2 : 3.0
                    ctx.setFillColor(rgba(182, 224, 152, leftAppear))
                    ctx.fillEllipse(in: CGRect(x: Double(p.x) - r, y: Double(p.y) - r, width: r * 2, height: r * 2))
                    ctx.setStrokeColor(rgba(40, 110, 62, leftAppear))
                    ctx.setLineWidth(1.2)
                    ctx.strokeEllipse(in: CGRect(x: Double(p.x) - r, y: Double(p.y) - r, width: r * 2, height: r * 2))
                    if showLbl && nm != "父島" {
                        drawText(ctx, nm, x: Double(p.x) - 8, y: Double(p.y), font: makeFont(size: 12.5, bold: true), color: rgba(35, 65, 88, 0.9 * leftAppear), align: .right, strokeColor: rgba(255, 255, 255, 0.85 * leftAppear), strokeWidth: 3.0)
                    }
                }
                if t >= 2.4 {
                    let mPath = CGMutablePath()
                    let maxI = max(1, routeIdx)
                    for i in 0...maxI {
                        let s = ROUTE_SAMPLES[i]
                        let p = miniCam.toScreenXY(s.wx, s.wy)
                        if i == 0 { mPath.move(to: p) } else { mPath.addLine(to: p) }
                    }
                    ctx.setStrokeColor(rgba(255, 255, 255, 0.95 * leftAppear)); ctx.setLineWidth(6.0); ctx.setLineCap(.round); ctx.addPath(mPath); ctx.strokePath()
                    ctx.setStrokeColor(rgba(228, 78, 52, 0.98 * leftAppear)); ctx.setLineWidth(3.5); ctx.setLineCap(.round); ctx.addPath(mPath); ctx.strokePath()
                    let mTip = miniCam.toScreenXY(curSample.wx, curSample.wy)
                    ctx.setFillColor(rgba(228, 78, 52, leftAppear))
                    ctx.fillEllipse(in: CGRect(x: Double(mTip.x) - 5, y: Double(mTip.y) - 5, width: 10, height: 10))
                }
                let mTokyo = miniCam.toScreen(GeoPoint(lat: 35.65, lon: 139.76))
                ctx.setFillColor(rgba(228, 78, 52, leftAppear))
                ctx.fillEllipse(in: CGRect(x: Double(mTokyo.x) - 4.5, y: Double(mTokyo.y) - 4.5, width: 9, height: 9))
                drawText(ctx, "東京湾", x: Double(mTokyo.x) + 9, y: Double(mTokyo.y) - 2, font: makeFont(size: 13.5, bold: true), color: rgba(195, 48, 28, leftAppear), align: .left, strokeColor: rgba(255, 255, 255, 0.9 * leftAppear), strokeWidth: 3.5)

                if t >= 13.6 {
                    let mChichi = miniCam.toScreen(GeoPoint(lat: 27.08, lon: 142.19))
                    drawText(ctx, "小笠原諸島", x: Double(mChichi.x) - 10, y: Double(mChichi.y) + 16, font: makeFont(size: 13, bold: true), color: rgba(195, 48, 28, leftAppear), align: .right, strokeColor: rgba(255, 255, 255, 0.94 * leftAppear), strokeWidth: 3.5)
                }
                ctx.restoreGState()

                // Distance Counter
                let distBoxY = miniY + miniH + 18.0, distBoxH = 122.0
                fillRoundedRect(ctx, rect: CGRect(x: miniX, y: distBoxY, width: miniW, height: distBoxH), radius: 14,
                                fill: rgba(245, 249, 253, leftAppear), stroke: rgba(208, 224, 238, leftAppear), lineWidth: 1.5)
                drawText(ctx, "東京湾からの航路距離", x: miniX + 20, y: distBoxY + 28, font: makeFont(size: 15, bold: true), color: rgba(78, 98, 118, leftAppear), align: .left)
                let shownKm = Int((curSample.distKm / 10.0).rounded() * 10.0)
                let distStr = (t < 2.6) ? "0 km" : (shownKm >= 990 ? "約 1,000 km" : "約 \(shownKm) km")
                drawText(ctx, distStr, x: miniX + miniW - 20, y: distBoxY + 78, font: makeHeavyFont(size: 40), color: rgba(208, 58, 36, leftAppear), align: .right)

                let barX = miniX + 20.0, barY = distBoxY + 104.0, barW = miniW - 40.0
                fillRoundedRect(ctx, rect: CGRect(x: barX, y: barY, width: barW, height: 7), radius: 3.5, fill: rgba(215, 228, 238, leftAppear))
                if routeFrac > 0.005 {
                    fillRoundedRect(ctx, rect: CGRect(x: barX, y: barY, width: max(8.0, barW * routeFrac), height: 7), radius: 3.5, fill: rgba(228, 78, 52, leftAppear))
                }

                let shipPop = easeOutBack(progress(t, 5.0, 5.9)) * leftAppear
                if shipPop > 0.01 {
                    let shipBoxY = distBoxY + distBoxH + 16.0, shipBoxH = 138.0
                    let sAlpha = clamp(shipPop)
                    fillRoundedRect(ctx, rect: CGRect(x: miniX, y: shipBoxY, width: miniW, height: shipBoxH), radius: 14,
                                    fill: rgba(24, 98, 152, sAlpha), stroke: rgba(18, 78, 126, sAlpha), lineWidth: 1.5, shadowAlpha: 0.14 * sAlpha)
                    drawText(ctx, "船で 24時間", x: miniX + 30, y: shipBoxY + 44, font: makeHeavyFont(size: 34), color: rgba(255, 255, 255, sAlpha), align: .left)
                    drawText(ctx, "空港はなく、東京湾（竹芝）から", x: miniX + 24, y: shipBoxY + 90, font: makeFont(size: 15, bold: true), color: rgba(224, 242, 254, sAlpha), align: .left)
                    drawText(ctx, "定期船で丸1日かけて渡る海洋島", x: miniX + 24, y: shipBoxY + 114, font: makeFont(size: 15, bold: true), color: rgba(224, 242, 254, sAlpha), align: .left)
                }
            }

            // Act 1 Summary Card: 小笠原諸島 (17.5s -> 22.0s)
            if t >= 17.5 {
                let titlePop = easeOutCubic(progress(t, 17.5, 18.4)) * act1Vis
                let cardX = 480.0, cardY = 44.0 + (1.0 - titlePop) * (-16.0)
                let cardW = 656.0, cardH = 212.0
                fillRoundedRect(ctx, rect: CGRect(x: cardX, y: cardY, width: cardW, height: cardH), radius: 20,
                                fill: rgba(255, 255, 255, 0.96 * titlePop), stroke: rgba(24, 98, 152, 0.85 * titlePop),
                                lineWidth: 2.5, shadowAlpha: 0.18 * titlePop, shadowBlur: 24.0)
                fillRoundedRect(ctx, rect: CGRect(x: cardX + 24, y: cardY + 26, width: 8, height: cardH - 52), radius: 4, fill: rgba(228, 78, 52, titlePop))
                drawText(ctx, "東京都 小笠原村  |  OGASAWARA ISLANDS", x: cardX + 50, y: cardY + 38, font: makeFont(size: 15.5, bold: true), color: rgba(32, 98, 148, titlePop), align: .left, tracking: 1.5)
                drawText(ctx, "小笠原諸島", x: cardX + 48, y: cardY + 92, font: makeHeavyFont(size: 54), color: rgba(18, 36, 56, titlePop), align: .left, tracking: 4.0)
                drawText(ctx, "・同じ東京都でありながら 南へ約1,000km（船で片道24時間）", x: cardX + 50, y: cardY + 148, font: makeFont(size: 18, bold: true), color: rgba(45, 65, 86, titlePop), align: .left)
                drawText(ctx, "・父島や母島、火山島の西之島などからなる世界自然遺産の群島", x: cardX + 50, y: cardY + 180, font: makeFont(size: 18, bold: true), color: rgba(45, 65, 86, titlePop), align: .left)
            }
        }

        // =====================================================================
        // ACT 2 OVERLAYS (23.2s .. 35.2s): SOS Distress Call & Sudden Blackout
        // =====================================================================
        if t >= 23.2 && t < 35.8 {
            let act2Fade = min(easeOutCubic(progress(t, 23.2, 24.4)), 1.0 - easeInOutCubic(progress(t, 34.0, 35.4)))
            let chichiPt = cam.toScreen(GeoPoint(lat: 27.08, lon: 142.19))
            drawText(ctx, "父島", x: Double(chichiPt.x) + 32, y: Double(chichiPt.y) - 4,
                     font: makeHeavyFont(size: 20), color: rgba(186, 230, 253, 0.90 * act2Fade), align: .left,
                     strokeColor: rgba(5, 15, 28, 0.92 * act2Fade), strokeWidth: 4.0)

            let hahaPt = cam.toScreen(GeoPoint(lat: 26.66, lon: 142.16))
            drawText(ctx, "母島", x: Double(hahaPt.x) + 18, y: Double(hahaPt.y),
                     font: makeFont(size: 17, bold: true), color: rgba(148, 205, 232, 0.78 * act2Fade), align: .left,
                     strokeColor: rgba(5, 15, 28, 0.90 * act2Fade), strokeWidth: 3.5)

            // Civilian Vessel Position: Southwest of Chichijima (26.89°N, 141.91°E)
            let shipGP = GeoPoint(lat: 26.89, lon: 141.91)
            let shipPt = cam.toScreen(shipGP)
            let sx = Double(shipPt.x), sy = Double(shipPt.y)

            if t < BLACKOUT_TIME {
                // Active SOS Transmission!
                let sosOn = isSOSBeepOn(at: t)
                // Expanding distress radar rings every 0.85s during 24.8s .. 29.82s
                if t >= 24.6 {
                    for off in [0.0, 0.42] {
                        let ph = ((t - 24.6 + off).truncatingRemainder(dividingBy: 0.85)) / 0.85
                        let r = 12.0 + ph * 96.0
                        ctx.saveGState()
                        ctx.setStrokeColor(rgba(248, 82, 82, (1.0 - ph) * 0.82 * act2Fade))
                        ctx.setLineWidth(2.6)
                        ctx.strokeEllipse(in: CGRect(x: sx - r, y: sy - r, width: r * 2, height: r * 2))
                        ctx.restoreGState()
                    }
                }

                // Glowing red/amber vessel beacon pulsing tightly with Morse SOS!
                let glowR = sosOn ? 28.0 : 14.0
                ctx.saveGState()
                ctx.setFillColor(rgba(239, 68, 68, (sosOn ? 0.48 : 0.18) * act2Fade))
                ctx.fillEllipse(in: CGRect(x: sx - glowR, y: sy - glowR, width: glowR * 2, height: glowR * 2))

                let coreR = sosOn ? 8.5 : 6.0
                ctx.setFillColor(sosOn ? rgba(254, 226, 226, act2Fade) : rgba(248, 113, 113, act2Fade))
                ctx.fillEllipse(in: CGRect(x: sx - coreR, y: sy - coreR, width: coreR * 2, height: coreR * 2))
                ctx.setStrokeColor(rgba(239, 68, 68, act2Fade))
                ctx.setLineWidth(2.4)
                ctx.strokeEllipse(in: CGRect(x: sx - 12, y: sy - 12, width: 24, height: 24))
                ctx.restoreGState()

                if t >= 24.7 {
                    let bAlpha = easeOutCubic(progress(t, 24.7, 25.3)) * act2Fade
                    let bx = sx - 320.0, by = sy - 42.0
                    fillRoundedRect(ctx, rect: CGRect(x: bx, y: by, width: 288, height: 78), radius: 12,
                                    fill: rgba(48, 12, 18, 0.92 * bAlpha), stroke: rgba(248, 113, 113, 0.90 * bAlpha), lineWidth: 1.8)
                    drawText(ctx, "▲ 救難信号（SOS）受信", x: bx + 18, y: by + 26, font: makeHeavyFont(size: 19), color: rgba(254, 202, 202, bAlpha), align: .left)
                    drawText(ctx, "小笠原・父島南西沖 航行中の民間船", x: bx + 18, y: by + 54, font: makeFont(size: 14, bold: true), color: rgba(252, 165, 165, bAlpha), align: .left)
                }
            } else {
                // t >= BLACKOUT_TIME (29.82s): Sudden Electrical Glitch -> Signal Lost!
                let sinceCut = t - BLACKOUT_TIME
                if sinceCut < 0.22 {
                    // Brief electrical horizontal snap flash as power dies
                    let flash = 1.0 - sinceCut / 0.22
                    ctx.saveGState()
                    ctx.setStrokeColor(rgba(255, 255, 255, 0.90 * flash))
                    ctx.setLineWidth(3.0)
                    ctx.move(to: CGPoint(x: sx - 48 * flash, y: sy))
                    ctx.addLine(to: CGPoint(x: sx + 48 * flash, y: sy))
                    ctx.strokePath()
                    ctx.restoreGState()
                }

                // Dead dashed last-known-position ring & greyed X
                ctx.saveGState()
                ctx.setStrokeColor(rgba(148, 163, 184, 0.72 * act2Fade))
                ctx.setLineWidth(1.8)
                ctx.setLineDash(phase: 0, lengths: [5, 5])
                ctx.strokeEllipse(in: CGRect(x: sx - 16, y: sy - 16, width: 32, height: 32))
                ctx.restoreGState()

                ctx.saveGState()
                ctx.setStrokeColor(rgba(248, 113, 113, 0.85 * act2Fade))
                ctx.setLineWidth(2.4)
                ctx.move(to: CGPoint(x: sx - 6, y: sy - 6)); ctx.addLine(to: CGPoint(x: sx + 6, y: sy + 6))
                ctx.move(to: CGPoint(x: sx + 6, y: sy - 6)); ctx.addLine(to: CGPoint(x: sx - 6, y: sy + 6))
                ctx.strokePath()
                ctx.restoreGState()

                let lostAlpha = easeOutCubic(progress(t, BLACKOUT_TIME + 0.08, BLACKOUT_TIME + 0.55)) * act2Fade
                let bx = sx - 336.0, by = sy - 42.0
                fillRoundedRect(ctx, rect: CGRect(x: bx, y: by, width: 304, height: 78), radius: 12,
                                fill: rgba(15, 23, 38, 0.94 * lostAlpha), stroke: rgba(148, 163, 184, 0.80 * lostAlpha), lineWidth: 1.8)
                drawText(ctx, "✕ SIGNAL LOST — 通信途絶", x: bx + 18, y: by + 26, font: makeHeavyFont(size: 18.5), color: rgba(226, 232, 240, lostAlpha), align: .left)
                drawText(ctx, "全電源喪失・船舶識別信号 ロスト", x: bx + 18, y: by + 54, font: makeFont(size: 14, bold: true), color: rgba(248, 113, 113, lostAlpha), align: .left)
            }
        }

        // =====================================================================
        // ACT 3 OVERLAYS (35.6s .. 46.5s): 1,000km Soundwave Connecting Ogasawara & Tokyo HQ!
        // =====================================================================
        if t >= 35.6 {
            let act3Alpha = easeOutCubic(progress(t, 35.6, 36.6))
            let tokyoGP = GeoPoint(lat: 35.67, lon: 139.75) // Kasumigaseki HQ
            let chichiGP = GeoPoint(lat: 27.08, lon: 142.19) // Chichijima Branch
            let pNorth = cam.toScreen(tokyoGP)
            let pSouth = cam.toScreen(chichiGP)

            // 1. Acoustic Soundwave Link (launches from Ogasawara at 36.8s -> reaches Tokyo HQ at 38.8s!)
            if t >= 36.8 {
                let linkProg = easeInOutCubic(progress(t, 36.8, 38.8))
                let dx = Double(pNorth.x - pSouth.x)
                let dy = Double(pNorth.y - pSouth.y)
                let len = max(1.0, hypot(dx, dy))
                let nx = -dy / len
                let ny = dx / len

                // Subtle straight baseline axis
                let endX = Double(pSouth.x) + dx * linkProg
                let endY = Double(pSouth.y) + dy * linkProg
                ctx.saveGState()
                ctx.setStrokeColor(rgba(56, 189, 248, 0.30 * act3Alpha))
                ctx.setLineWidth(2.0)
                ctx.setLineDash(phase: 0, lengths: [6, 6])
                ctx.move(to: pSouth)
                ctx.addLine(to: CGPoint(x: endX, y: endY))
                ctx.strokePath()
                ctx.restoreGState()

                // Live Oscillating Multi-Harmonic Soundwave bridging the 1,000km ocean!
                let steps = 220
                let wavePath = CGMutablePath()
                for i in 0...steps {
                    let s = Double(i) / Double(steps)
                    let u = s * linkProg
                    let bx = Double(pSouth.x) + dx * u
                    let by = Double(pSouth.y) + dy * u

                    // Taper cleanly to 0 at both endpoints so the waveform anchors right into both command centers!
                    let endTaper = sin(clamp(u / max(0.001, linkProg)) * Double.pi)
                    let packet = 0.38 + 0.62 * (0.5 + 0.5 * sin(u * 14.0 - t * 6.5))
                    let rawWave = sin(u * 76.0 - t * 24.0) * 0.62 + sin(u * 128.0 + t * 17.0) * 0.38
                    let amp = 26.0 * endTaper * packet
                    let wxPt = bx + nx * rawWave * amp
                    let wyPt = by + ny * rawWave * amp
                    if i == 0 { wavePath.move(to: CGPoint(x: wxPt, y: wyPt)) }
                    else { wavePath.addLine(to: CGPoint(x: wxPt, y: wyPt)) }
                }

                // Outer cyan acoustic glow
                ctx.saveGState()
                ctx.setStrokeColor(rgba(56, 189, 248, 0.38 * act3Alpha))
                ctx.setLineWidth(9.0)
                ctx.setLineCap(.round)
                ctx.setLineJoin(.round)
                ctx.addPath(wavePath)
                ctx.strokePath()

                // Mid sky-cyan body
                ctx.setStrokeColor(rgba(125, 211, 252, 0.85 * act3Alpha))
                ctx.setLineWidth(3.6)
                ctx.addPath(wavePath)
                ctx.strokePath()

                // Crisp white-cyan core
                ctx.setStrokeColor(rgba(240, 249, 255, 0.96 * act3Alpha))
                ctx.setLineWidth(1.6)
                ctx.addPath(wavePath)
                ctx.strokePath()
                ctx.restoreGState()
            }

            // 2. Ogasawara Field Branch Node & Callout Card
            let southPulse = 0.5 + 0.5 * sin(t * 4.5)
            ctx.saveGState()
            ctx.setFillColor(rgba(52, 211, 153, 0.28 * act3Alpha))
            let sr = 16.0 + southPulse * 10.0
            ctx.fillEllipse(in: CGRect(x: Double(pSouth.x) - sr, y: Double(pSouth.y) - sr, width: sr * 2, height: sr * 2))
            ctx.setFillColor(rgba(110, 231, 183, act3Alpha))
            ctx.fillEllipse(in: CGRect(x: Double(pSouth.x) - 7.5, y: Double(pSouth.y) - 7.5, width: 15, height: 15))
            ctx.setStrokeColor(rgba(255, 255, 255, act3Alpha))
            ctx.setLineWidth(2.5)
            ctx.strokeEllipse(in: CGRect(x: Double(pSouth.x) - 7.5, y: Double(pSouth.y) - 7.5, width: 15, height: 15))
            ctx.restoreGState()

            let sCardX = Double(pSouth.x) + 34.0, sCardY = Double(pSouth.y) - 38.0
            fillRoundedRect(ctx, rect: CGRect(x: sCardX, y: sCardY, width: 324, height: 76), radius: 13,
                            fill: rgba(8, 28, 42, 0.94 * act3Alpha), stroke: rgba(52, 211, 153, 0.88 * act3Alpha), lineWidth: 1.8)
            drawText(ctx, "小笠原・父島 支部会議室", x: sCardX + 18, y: sCardY + 25, font: makeHeavyFont(size: 19), color: rgba(167, 243, 208, act3Alpha), align: .left)
            drawText(ctx, "海上保安庁 小笠原現地チーム", x: sCardX + 18, y: sCardY + 52, font: makeFont(size: 14, bold: true), color: rgba(209, 250, 229, 0.90 * act3Alpha), align: .left)

            // 3. Tokyo Kasumigaseki HQ Node & Callout Card
            let northLock = easeOutCubic(progress(t, 36.1, 37.0))
            if northLock > 0.01 {
                let northPulse = 0.5 + 0.5 * sin(t * 4.5 + 1.2)
                ctx.saveGState()
                ctx.setFillColor(rgba(56, 189, 248, 0.30 * northLock))
                let nr = 16.0 + northPulse * 10.0
                ctx.fillEllipse(in: CGRect(x: Double(pNorth.x) - nr, y: Double(pNorth.y) - nr, width: nr * 2, height: nr * 2))
                ctx.setFillColor(rgba(125, 211, 252, northLock))
                ctx.fillEllipse(in: CGRect(x: Double(pNorth.x) - 7.5, y: Double(pNorth.y) - 7.5, width: 15, height: 15))
                ctx.setStrokeColor(rgba(255, 255, 255, northLock))
                ctx.setLineWidth(2.5)
                ctx.strokeEllipse(in: CGRect(x: Double(pNorth.x) - 7.5, y: Double(pNorth.y) - 7.5, width: 15, height: 15))
                ctx.restoreGState()

                let nCardX = Double(pNorth.x) + 64.0, nCardY = Double(pNorth.y) - 42.0
                ctx.saveGState()
                ctx.setStrokeColor(rgba(56, 189, 248, 0.85 * northLock))
                ctx.setLineWidth(2.0)
                ctx.move(to: CGPoint(x: Double(pNorth.x) + 10, y: Double(pNorth.y) - 2))
                ctx.addLine(to: CGPoint(x: nCardX, y: nCardY + 38))
                ctx.strokePath()
                ctx.restoreGState()

                fillRoundedRect(ctx, rect: CGRect(x: nCardX, y: nCardY, width: 324, height: 76), radius: 13,
                                fill: rgba(8, 24, 42, 0.94 * northLock), stroke: rgba(56, 189, 248, 0.88 * northLock), lineWidth: 1.8)
                drawText(ctx, "東京・霞が関 本部会議室", x: nCardX + 18, y: nCardY + 25, font: makeHeavyFont(size: 19), color: rgba(186, 230, 253, northLock), align: .left)
                drawText(ctx, "海上保安庁 東京本部チーム", x: nCardX + 18, y: nCardY + 52, font: makeFont(size: 14, bold: true), color: rgba(224, 242, 254, 0.90 * northLock), align: .left)
            }

            // 4. Mid-Ocean "緊急合同対策本部 開設" Link Status Card (38.6s .. 45.8s)
            if t >= 38.5 {
                let badgeA = easeOutCubic(progress(t, 38.5, 39.4))
                let midX = Double(pNorth.x + pSouth.x) * 0.5 + 68.0
                let midY = Double(pNorth.y + pSouth.y) * 0.5 - 42.0
                fillRoundedRect(ctx, rect: CGRect(x: midX, y: midY, width: 416, height: 84), radius: 14,
                                fill: rgba(6, 20, 36, 0.94 * badgeA), stroke: rgba(103, 232, 249, 0.85 * badgeA),
                                lineWidth: 2.0, shadowAlpha: 0.25 * badgeA)
                drawText(ctx, "緊急合同対策本部 開設", x: midX + 22, y: midY + 28, font: makeHeavyFont(size: 21), color: rgba(240, 249, 255, badgeA), align: .left, tracking: 1.0)
                drawText(ctx, "約1,000km 常時通信接続（東京本部 ⇔ 小笠原現地）", x: midX + 22, y: midY + 58, font: makeFont(size: 14.5, bold: true), color: rgba(125, 211, 252, badgeA), align: .left)
            }
        }

        // Compass & Scale Bar (fades gracefully during Act 2 -> Act 3 transition as needed)
        if dayAlpha > 0.05 {
            let cx = W - 78.0, cy = 84.0
            ctx.saveGState()
            ctx.setFillColor(rgba(255, 255, 255, 0.90 * dayAlpha))
            ctx.fillEllipse(in: CGRect(x: cx - 34, y: cy - 34, width: 68, height: 68))
            ctx.setStrokeColor(rgba(160, 192, 214, 0.95 * dayAlpha))
            ctx.setLineWidth(1.6)
            ctx.strokeEllipse(in: CGRect(x: cx - 34, y: cy - 34, width: 68, height: 68))
            let northTri = CGMutablePath()
            northTri.move(to: CGPoint(x: cx, y: cy - 24))
            northTri.addLine(to: CGPoint(x: cx - 7, y: cy + 2))
            northTri.addLine(to: CGPoint(x: cx + 7, y: cy + 2))
            northTri.closeSubpath()
            ctx.setFillColor(rgba(228, 78, 52, 0.95 * dayAlpha))
            ctx.addPath(northTri); ctx.fillPath()
            let southTri = CGMutablePath()
            southTri.move(to: CGPoint(x: cx, y: cy + 24))
            southTri.addLine(to: CGPoint(x: cx - 7, y: cy + 2))
            southTri.addLine(to: CGPoint(x: cx + 7, y: cy + 2))
            southTri.closeSubpath()
            ctx.setFillColor(rgba(145, 168, 188, 0.85 * dayAlpha))
            ctx.addPath(southTri); ctx.fillPath()
            ctx.restoreGState()
            drawText(ctx, "N", x: cx, y: cy - 46, font: makeHeavyFont(size: 15), color: rgba(35, 65, 92, 0.92 * dayAlpha), align: .center)
        }

        // Narrative Subtitle Captions Across Acts 1–3 (0.8s .. 45.2s)
        var caption = ""
        var capAlpha = 0.0
        var cxCenter = W * 0.5
        if t >= 0.8 && t < 4.6 {
            caption = "東京湾（竹芝）を出発し、太平洋をまっすぐ南へ——"
            capAlpha = min(progress(t, 0.8, 1.4), 1.0 - progress(t, 4.1, 4.6))
            cxCenter = 440.0 + (W - 440.0) * 0.5
        } else if t >= 4.7 && t < 9.8 {
            caption = "伊豆大島・三宅島・八丈島・青ヶ島……いくつもの島々を通り過ぎます"
            capAlpha = min(progress(t, 4.7, 5.3), 1.0 - progress(t, 9.3, 9.8))
            cxCenter = 440.0 + (W - 440.0) * 0.5
        } else if t >= 9.9 && t < 13.7 {
            caption = "鳥島を越えてさらに大海原へ——東京から約1,000km・船で24時間の航海"
            capAlpha = min(progress(t, 9.9, 10.4), 1.0 - progress(t, 13.2, 13.7))
            cxCenter = 440.0 + (W - 440.0) * 0.5
        } else if t >= 13.8 && t < 17.6 {
            caption = "父島へ到着。同じ東京都でありながら、遥か絶海に浮かぶ小笠原諸島"
            capAlpha = min(progress(t, 13.8, 14.3), 1.0 - progress(t, 17.0, 17.6))
            cxCenter = 440.0 + (W - 440.0) * 0.5
        } else if t >= 23.6 && t < 29.6 {
            caption = "その小笠原・父島の南西沖にて、航行中の民間船から突如 救難信号を受信——"
            capAlpha = min(progress(t, 23.6, 24.3), 1.0 - progress(t, 29.1, 29.6))
        } else if t >= 30.1 && t < 34.2 {
            caption = "直後に船は全電源を喪失し、洋上で完全に通信が途絶した"
            capAlpha = min(progress(t, 30.1, 30.6), 1.0 - progress(t, 33.6, 34.2))
        } else if t >= 36.2 && t < 45.2 {
            caption = "救難信号を受け、小笠原現地と1,000km離れた東京本部を緊急通信の『声』が繋ぐ"
            capAlpha = min(progress(t, 36.2, 37.0), 1.0 - progress(t, 44.4, 45.2))
        }

        if capAlpha > 0.01 {
            let capFont = makeFont(size: 21, bold: true)
            let measured = measureText(caption, font: capFont)
            let cw = Double(measured.width) + 56.0
            let ch = 56.0
            fillRoundedRect(ctx, rect: CGRect(x: cxCenter - cw * 0.5, y: H - 92.0, width: cw, height: ch), radius: 28,
                            fill: rgba(10, 24, 40, 0.88 * capAlpha), stroke: rgba(125, 211, 252, 0.40 * capAlpha),
                            lineWidth: 1.5, shadowAlpha: 0.18 * capAlpha)
            drawText(ctx, caption, x: cxCenter, y: H - 64.0, font: capFont, color: rgba(248, 252, 255, capAlpha), align: .center)
        }
    }

    // =========================================================================
    // ACT 4: DEEP-SEA ABYSS & PULSING CRIMSON DOT (45.6s .. 56.5s, ZERO TEXT!)
    // =========================================================================
    if t >= 45.6 && t < 57.2 {
        let abyssIn = easeInOutCubic(progress(t, 45.6, 47.4))
        ctx.saveGState()
        let abGrad = CGGradient(
            colorsSpace: colorSpace,
            colors: [
                rgba(4, 10, 20, abyssIn),
                rgba(2, 6, 13, abyssIn),
                rgba(1, 3, 8, abyssIn)
            ] as CFArray,
            locations: [0.0, 0.55, 1.0]
        )!
        ctx.drawLinearGradient(abGrad, start: CGPoint(x: W * 0.5, y: 0), end: CGPoint(x: W * 0.5, y: H), options: [])
        ctx.restoreGState()

        // Nameless Crimson Point deep beneath the ocean (center X = 960, Y = 615 matching KV horizon!)
        let px = W * 0.5
        let py = 615.0

        // Sum contribution of the 3 ominous deep-sea pulses (47.8s, 50.6s, 53.4s)
        var coreEnergy = 0.0
        if t >= 47.4 {
            let baseBreath = 0.14 * clamp((t - 47.4) / 0.6)
            coreEnergy = baseBreath
            for ptTime in ABYSS_PULSE_TIMES {
                if t >= ptTime {
                    let dt = t - ptTime
                    // Fast visceral flare (0.18s) + heavy lingering abyssal decay (2.3s)
                    let env = (dt < 0.18) ? easeOutCubic(dt / 0.18) : exp(-(dt - 0.18) * 1.35)
                    coreEnergy = max(coreEnergy, env)

                    // Slow, heavy underwater crimson shockwave ring!
                    let ringProg = progress(dt, 0.0, 2.5)
                    if ringProg < 1.0 {
                        let ringR = 10.0 + easeOutCubic(ringProg) * 260.0
                        let ringA = pow(1.0 - ringProg, 1.5) * 0.52 * abyssIn
                        ctx.saveGState()
                        ctx.setStrokeColor(rgba(225, 38, 62, ringA))
                        ctx.setLineWidth(2.6)
                        ctx.strokeEllipse(in: CGRect(x: px - ringR, y: py - ringR * 0.68, width: ringR * 2, height: ringR * 1.36))
                        ctx.restoreGState()
                    }
                }
            }

            // Deep crimson radial glow in the pitch-black water
            let haloR = 36.0 + coreEnergy * 155.0
            ctx.saveGState()
            let redGlow = CGGradient(
                colorsSpace: colorSpace,
                colors: [
                    rgba(255, 62, 82, 0.88 * coreEnergy * abyssIn),
                    rgba(215, 28, 52, 0.42 * coreEnergy * abyssIn),
                    rgba(120, 10, 24, 0.0)
                ] as CFArray,
                locations: [0.0, 0.36, 1.0]
            )!
            ctx.drawRadialGradient(redGlow, startCenter: CGPoint(x: px, y: py), startRadius: 0,
                                   endCenter: CGPoint(x: px, y: py), endRadius: CGFloat(haloR), options: [])

            // On Pulse 3 (t >= 53.4s), spread a wide crimson horizon glow that melts directly into the Key Visual's burning sea!
            if t >= 53.4 {
                let horizSpread = easeInOutCubic(progress(t, 53.4, 55.4))
                ctx.saveGState()
                ctx.translateBy(x: CGFloat(px), y: CGFloat(py))
                ctx.scaleBy(x: 4.5, y: 0.85)
                let hGrad = CGGradient(
                    colorsSpace: colorSpace,
                    colors: [
                        rgba(245, 78, 66, 0.50 * horizSpread),
                        rgba(190, 42, 68, 0.22 * horizSpread),
                        rgba(60, 12, 32, 0.0)
                    ] as CFArray,
                    locations: [0.0, 0.45, 1.0]
                )!
                ctx.drawRadialGradient(hGrad, startCenter: .zero, startRadius: 0, endCenter: .zero, endRadius: 210, options: [])
                ctx.restoreGState()
            }

            // Crimson core dot
            let dotR = 4.5 + coreEnergy * 8.5
            ctx.setFillColor(rgba(255, 195, 202, (0.35 + 0.65 * coreEnergy) * abyssIn))
            ctx.fillEllipse(in: CGRect(x: px - dotR * 0.55, y: py - dotR * 0.55, width: dotR * 1.1, height: dotR * 1.1))
            ctx.setStrokeColor(rgba(244, 63, 94, (0.45 + 0.55 * coreEnergy) * abyssIn))
            ctx.setLineWidth(2.2)
            ctx.strokeEllipse(in: CGRect(x: px - dotR, y: py - dotR, width: dotR * 2, height: dotR * 2))
            ctx.restoreGState()
        }
    }

    // =========================================================================
    // ACT 5: KEY VISUAL EMERGENCE, SOUNDWAVE & EXTRACTED TITLE LOGO (54.8s .. 68.0s)
    // =========================================================================
    if t >= 54.8 {
        let kvFadeIn = easeInOutCubic(progress(t, 54.8, 57.0))

        // Vertical camera tilt-up from dark churning sunset waves (cropY = 980) up to rocky horizon & twilight sky (cropY = 420)
        let tiltProgress = easeInOutCubic(progress(t, 54.8, 60.8))
        let gentleBreath = progress(t, 60.8, 68.0) * 16.0
        let cropY = lerp(980.0, 424.0, tiltProgress) - gentleBreath

        let bgFullH = Double(KV_BG_IMAGE.height) // 2738 at 1920w
        drawImageTopDown(
            ctx,
            KV_BG_IMAGE,
            rect: CGRect(x: 0, y: -cropY, width: W, height: bgFullH),
            alpha: kvFadeIn
        )

        // Animated White Acoustic Waveform across the twilight sky (59.3s .. 68.0s)
        if t >= 59.3 {
            let waveSweep = easeInOutCubic(progress(t, 59.3, 61.8))
            let waveAlpha = clamp((t - 59.3) / 0.5) * kvFadeIn
            let xLeft = 110.0
            let xRight = W - 110.0
            let baseLineY = 334.0

            let totalSteps = 320
            let maxStep = max(1, Int(Double(totalSteps) * waveSweep))
            let wPath = CGMutablePath()
            var tipX = xLeft, tipY = baseLineY

            for i in 0...maxStep {
                let u = Double(i) / Double(totalSteps)
                let xx = lerp(xLeft, xRight, u)
                // Gentle living shimmer right after sweep, settling into the iconic KV still waveform
                let liveBreath = (1.0 - progress(t, 61.5, 63.8)) * sin(u * 42.0 - t * 14.0) * 6.0
                let yy = baseLineY + kvWaveformOffsetY(normU: u) + liveBreath * sin(u * Double.pi)
                if i == 0 { wPath.move(to: CGPoint(x: xx, y: yy)) }
                else { wPath.addLine(to: CGPoint(x: xx, y: yy)) }
                tipX = xx; tipY = yy
            }

            ctx.saveGState()
            // Soft outer atmospheric wave glow
            ctx.setStrokeColor(rgba(255, 240, 252, 0.16 * waveAlpha))
            ctx.setLineWidth(7.5)
            ctx.setLineCap(.round)
            ctx.setLineJoin(.round)
            ctx.addPath(wPath)
            ctx.strokePath()

            // Translucent white KV waveform line
            ctx.setStrokeColor(rgba(255, 250, 255, 0.36 * waveAlpha))
            ctx.setLineWidth(2.6)
            ctx.addPath(wPath)
            ctx.strokePath()

            // Leading spark while sweeping across sky
            if waveSweep < 0.99 {
                ctx.setFillColor(rgba(255, 255, 255, 0.85 * waveAlpha))
                ctx.fillEllipse(in: CGRect(x: tipX - 4.5, y: tipY - 4.5, width: 9, height: 9))
            }
            ctx.restoreGState()
        }

        // Extracted Custom Calligraphy Title Reveal: 『燃える海を渡る声』 (60.8s .. 68.0s)
        if t >= 60.8 {
            let logoProgress = easeOutCubic(progress(t, 60.8, 63.5))
            let riseOffset = (1.0 - logoProgress) * 18.0

            let scaleLogo = 0.80
            let logoW = Double(KV_LOGO_IMAGE.width) * scaleLogo   // 1119.2
            let logoH = Double(KV_LOGO_IMAGE.height) * scaleLogo  // 532.8
            let logoX = (W - logoW) * 0.5
            let logoY = 64.0 + riseOffset
            let logoRect = CGRect(x: logoX, y: logoY, width: logoW, height: logoH)

            // Ethereal luminous bloom peaking gently as the title materializes
            let bloomBell = sin(progress(t, 60.8, 64.8) * Double.pi)
            let bloomAlpha = (0.28 + 0.42 * bloomBell) * logoProgress
            drawImageTopDown(
                ctx,
                KV_LOGO_IMAGE,
                rect: logoRect,
                alpha: logoProgress * 0.98,
                shadowColor: rgba(255, 215, 235, bloomAlpha),
                shadowBlur: 28.0,
                shadowOffsetY: 0.0
            )

            // Crisp pure-white foreground pass with subtle KV dark drop shadow for razor legibility
            drawImageTopDown(
                ctx,
                KV_LOGO_IMAGE,
                rect: logoRect,
                alpha: logoProgress,
                shadowColor: rgba(22, 10, 34, 0.46 * logoProgress),
                shadowBlur: 9.0,
                shadowOffsetY: 4.0
            )
        }
    }

    // Smooth Fade-In (0.0 -> 0.6s) & Final Fade-Out to Black (66.6s -> 68.0s)
    if t < 0.6 {
        let fade = 1.0 - (t / 0.6)
        ctx.saveGState()
        ctx.setFillColor(rgba(235, 246, 252, fade))
        ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))
        ctx.restoreGState()
    } else if t > 66.6 {
        let outFade = easeInOutCubic(progress(t, 66.6, DURATION))
        ctx.saveGState()
        ctx.setFillColor(rgba(2, 3, 8, outFade))
        ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))
        ctx.restoreGState()
    }
}

// MARK: - Procedural Stereo Soundscape & SFX Synthesizer (48kHz Stereo Float32)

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
    var rngL = AudioRNG(state: 10001)
    var rngR = AudioRNG(state: 20002)

    // Precompute island pass chime timestamps & pentatonic-oceanic frequencies (Hz)
    let islandChimes: [(Double, Double, Double)] = [
        (0.55, 523.25, -0.15),                                       // Departure Tokyo Bay: C5
        (timeForRouteProgress(0.115), 587.33, -0.10),                // Izu Oshima: D5
        (timeForRouteProgress(0.185), 659.25, -0.05),                // Miyakejima: E5
        (timeForRouteProgress(0.295), 783.99,  0.00),                // Hachijojima: G5
        (timeForRouteProgress(0.368), 880.00, +0.06),                // Aogashima: A5
        (timeForRouteProgress(0.585), 1046.50, +0.12),               // Torishima: C6
        (13.62, 523.25, +0.15),                                      // Chichijima Arrival Root: C5
        (13.68, 783.99, +0.18),                                      // Chichijima Arrival Fifth: G5
        (13.75, 1174.66, +0.12),                                     // Chichijima Arrival Ninth: D6
        (17.55, 659.25,  0.00),                                      // Archipelago Card Shimmer: E5
        (17.63, 987.77, +0.08)                                       // Archipelago Card Shimmer: B5
    ]

    // State variables for smooth ocean surf low-pass filters
    var lpSurfL1 = 0.0, lpSurfL2 = 0.0
    var lpSurfR1 = 0.0, lpSurfR2 = 0.0
    var lpRumbleL = 0.0, lpRumbleR = 0.0

    // Phase accumulators for continuous sweeps
    var linkCarrierPhase = 0.0
    var blackoutSweepPhase = 0.0

    for i in 0..<TOTAL_AUDIO_FRAMES {
        let t = Double(i) / SAMPLE_RATE
        let wL = rngL.nextWhite()
        let wR = rngR.nextWhite()

        var outL = 0.0
        var outR = 0.0

        // 1. OCEAN WAVES & ATMOSPHERIC WIND BED
        // Smoothly morphs: Gentle Pacific surf (0..22s) -> Stormy dark wind/waves (22..34s) -> Quiet HQ/Ocean bed (34..45.6s) -> Silence in Abyss (46.5..55s) -> Twilight surf (55..68s)
        let surfCutoff: Double
        if t < 22.0 {
            let swell = 0.5 + 0.5 * sin(t * 0.85)
            surfCutoff = 0.018 + 0.022 * swell
        } else if t < 35.0 {
            let stormSwell = 0.5 + 0.5 * sin(t * 1.35 + 0.7)
            surfCutoff = 0.012 + 0.018 * stormSwell
        } else {
            let duskSwell = 0.5 + 0.5 * sin(t * 0.72)
            surfCutoff = 0.014 + 0.018 * duskSwell
        }

        lpSurfL1 += surfCutoff * (wL - lpSurfL1)
        lpSurfL2 += surfCutoff * (lpSurfL1 - lpSurfL2)
        lpSurfR1 += surfCutoff * (wR - lpSurfR1)
        lpSurfR2 += surfCutoff * (lpSurfR1 - lpSurfR2)

        var oceanGain = 0.0
        if t < 22.0 {
            oceanGain = 0.095 * clamp(t / 1.2) * (0.72 + 0.28 * sin(t * 0.85))
        } else if t < 34.5 {
            // Darker, slightly tenser wind-swell before blackout, eerie quiet right after blackout
            let preCut = (t < BLACKOUT_TIME) ? 0.115 : lerp(0.055, 0.080, progress(t, BLACKOUT_TIME + 0.4, 34.0))
            oceanGain = preCut * (0.75 + 0.25 * sin(t * 1.35))
        } else if t < 46.5 {
            oceanGain = 0.045 * (1.0 - progress(t, 45.2, 46.5))
        } else if t >= 54.8 {
            let duskIn = easeInOutCubic(progress(t, 54.8, 58.0))
            let duskOut = 1.0 - easeInOutCubic(progress(t, 66.2, DURATION))
            oceanGain = 0.085 * duskIn * duskOut * (0.68 + 0.32 * sin(t * 0.72))
        }
        outL += lpSurfL2 * oceanGain
        outR += lpSurfR2 * oceanGain

        // 2. ACT 1 CRYSTALLINE ISLAND TRANSIT CHIMES
        if t < 21.5 {
            for (cTime, freq, pan) in islandChimes {
                let dt = t - cTime
                if dt >= 0.0 && dt < 1.8 {
                    let attack = clamp(dt / 0.012)
                    let decay = exp(-dt * 3.4)
                    let tone = sin(2.0 * Double.pi * freq * dt) * 0.75
                             + sin(2.0 * Double.pi * freq * 2.0 * dt) * 0.25 * exp(-dt * 6.0)
                    let amp = 0.11 * attack * decay
                    outL += tone * amp * (0.5 - 0.35 * pan)
                    outR += tone * amp * (0.5 + 0.35 * pan)
                }
            }
        }

        // 3. ACT 2 MARITIME SOS DISTRESS RADIO & SUDDEN POWER BLACKOUT (24.80s .. 30.35s)
        if t >= 24.75 && t < BLACKOUT_TIME {
            // Subtle VHF marine radio carrier hiss
            let hiss = (lpSurfL1 - lpSurfL2) * 0.025
            outL += hiss; outR += hiss

            for (a, b) in SOS_INTERVALS {
                if t >= a && t <= b {
                    let envIn = clamp((t - a) / 0.006)
                    // Note: last interval (29.42..29.82) does NOT fade out smoothly—it snaps off abruptly at BLACKOUT_TIME!
                    let envOut = (b >= BLACKOUT_TIME - 0.001) ? 1.0 : clamp((b - t) / 0.008)
                    let dt = t - a
                    // Urgent 880Hz + 1760Hz marine distress beacon tone
                    let beep = sin(2.0 * Double.pi * 880.0 * dt) * 0.82
                             + sin(2.0 * Double.pi * 1760.0 * dt) * 0.18
                    let sig = beep * 0.165 * envIn * envOut
                    outL += sig * 0.92
                    outR += sig * 1.00
                }
            }
        }
        if t >= BLACKOUT_TIME && t < BLACKOUT_TIME + 0.55 {
            let dt = t - BLACKOUT_TIME
            // Crisp electrical power-down pitch drop (420Hz -> 48Hz in 0.18s) + brief radio static cut ("プツッ…ザーッ")
            if dt < 0.18 {
                let dropFreq = lerp(420.0, 48.0, easeOutCubic(dt / 0.18))
                blackoutSweepPhase += 2.0 * Double.pi * dropFreq / SAMPLE_RATE
                let pop = sin(blackoutSweepPhase) * (1.0 - dt / 0.18) * 0.24
                outL += pop; outR += pop
            }
            let staticEnv = (dt < 0.05) ? 0.22 : (0.12 * exp(-(dt - 0.05) * 8.5))
            outL += wL * staticEnv
            outR += wR * staticEnv
        }

        // 4. ACT 3: 1,000km SOUNDWAVE CONNECTION (Ogasawara Field <-> Tokyo HQ, 35.8s .. 45.6s)
        if t >= 35.8 && t < 45.8 {
            // Node lock telemetry pings (Ogasawara at 35.8s, Tokyo at 36.25s)
            for (pTime, pFreq, pan) in [(35.80, 659.25, +0.25), (36.25, 880.0, -0.25), (38.75, 1046.50, 0.0)] {
                let dt = t - pTime
                if dt >= 0 && dt < 0.9 {
                    let ping = sin(2.0 * Double.pi * pFreq * dt) * clamp(dt / 0.008) * exp(-dt * 5.5) * 0.11
                    outL += ping * (0.5 - 0.35 * pan)
                    outR += ping * (0.5 + 0.35 * pan)
                }
            }

            // Rising harmonic soundwave sweep shooting 1,000km from Ogasawara -> Tokyo (36.8s .. 38.8s)
            if t >= 36.8 && t <= 39.2 {
                let u = progress(t, 36.8, 38.8)
                let env = sin(progress(t, 36.8, 39.2) * Double.pi)
                let sweepFreq = lerp(293.66, 587.33, easeInOutCubic(u))
                linkCarrierPhase += 2.0 * Double.pi * sweepFreq / SAMPLE_RATE
                let shimmer = sin(linkCarrierPhase) * 0.65 + sin(linkCarrierPhase * 1.5) * 0.35
                let pan = lerp(0.30, -0.20, u)
                outL += shimmer * env * 0.085 * (0.5 - 0.4 * pan)
                outR += shimmer * env * 0.085 * (0.5 + 0.4 * pan)
            }

            // Steady warm tactical link resonance while 1,000km waveform vibrates (38.5s .. 45.5s)
            if t >= 38.5 {
                let holdEnv = min(progress(t, 38.5, 39.3), 1.0 - progress(t, 44.5, 45.6))
                let hum = (sin(2.0 * Double.pi * 146.83 * t) * 0.45
                         + sin(2.0 * Double.pi * 220.00 * t) * 0.35
                         + sin(2.0 * Double.pi * 293.66 * t) * (0.20 + 0.10 * sin(t * 6.5))) * 0.055 * holdEnv
                outL += hum; outR += hum
            }
        }

        // 5. ACT 4: NAMELESS DEEP-SEA RED DOT & CHEST-RATTLING SUB-BASS THROBS (47.4s .. 56.2s)
        if t >= 47.2 && t < 56.8 {
            // Low-pass filtered underwater pressure rumble
            lpRumbleL += 0.0045 * (wL - lpRumbleL)
            lpRumbleR += 0.0045 * (wR - lpRumbleR)

            var subTotal = 0.0
            var rumbleEnv = 0.0
            for (idx, ptTime) in ABYSS_PULSE_TIMES.enumerated() {
                let dt = t - ptTime
                if dt >= 0.0 && dt < 2.75 {
                    let attack = clamp(dt / 0.045)
                    let decay = exp(-dt * 1.45)
                    let env = attack * decay * (1.0 + Double(idx) * 0.12) // Each pulse slightly deeper & weightier!

                    // Slight downward pitch bend on impact (46Hz -> 36Hz) for authentic underwater seismic weight,
                    // paired with 72Hz & 108Hz warm harmonics so laptop/phone speakers reproduce the heavy throb clearly!
                    let f0 = 36.0 + 10.0 * exp(-dt * 7.0)
                    let subWave = sin(2.0 * Double.pi * f0 * dt) * 0.56
                                + sin(2.0 * Double.pi * (f0 * 1.5) * dt) * 0.22
                                + sin(2.0 * Double.pi * (f0 * 2.0) * dt) * 0.26
                                + sin(2.0 * Double.pi * (f0 * 3.0) * dt) * 0.10 * exp(-dt * 2.5)
                    subTotal += tanh(subWave * 1.45) * env * 0.38
                    rumbleEnv = max(rumbleEnv, env)
                }
            }
            outL += subTotal + lpRumbleL * rumbleEnv * 0.28
            outR += subTotal + lpRumbleR * rumbleEnv * 0.28
        }

        // 6. ACT 5: KEY VISUAL SOUNDWAVE SWEEP & CINEMATIC TITLE CHORD (58.8s .. 68.0s)
        if t >= 58.8 {
            // Crystalline acoustic trace as the white waveform sweeps across the twilight sky (59.3s .. 61.9s)
            if t >= 59.3 && t <= 62.4 {
                let wEnv = sin(progress(t, 59.3, 62.4) * Double.pi)
                let pan = lerp(-0.45, +0.45, progress(t, 59.3, 61.8))
                let bell = (sin(2.0 * Double.pi * 1174.66 * t) * 0.55 + sin(2.0 * Double.pi * 1760.0 * t) * 0.45) * 0.042 * wEnv
                outL += bell * (0.5 - 0.5 * pan)
                outR += bell * (0.5 + 0.5 * pan)
            }

            // Hauntingly beautiful D-minor-add9 resonant ocean-choir pad as 『燃える海を渡る声』 floats up!
            if t >= 60.4 {
                let padIn = easeInOutCubic(progress(t, 60.4, 63.2))
                let padOut = 1.0 - easeInOutCubic(progress(t, 65.8, DURATION))
                let padEnv = padIn * padOut
                // D2 (73.42), A2 (110.0), D3 (146.83), E3 (164.81), F3 (174.61), A3 (220.0), D4 (293.66)
                let slowChorus = sin(t * 1.4) * 0.0018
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

                outL += cL * 0.175 * padEnv
                outR += cR * 0.175 * padEnv
            }
        }

        // Soft master limiter so zero clipping ever occurs
        stereo[i * 2]     = Float(tanh(outL * 1.15) * 0.92)
        stereo[i * 2 + 1] = Float(tanh(outR * 1.15) * 0.92)
    }
    return stereo
}

// MARK: - PNG Preview Export & Interleaved Audio+Video MP4 Encoder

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

    // 1. Video Input (1920x1080 30fps H.264 High Profile)
    let videoSettings: [String: Any] = [
        AVVideoCodecKey: AVVideoCodecType.h264,
        AVVideoWidthKey: Int(W),
        AVVideoHeightKey: Int(H),
        AVVideoCompressionPropertiesKey: [
            AVVideoAverageBitRateKey: 1_080_000,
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

    // 2. Stereo Audio Input (48kHz Stereo AAC 128kbps)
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

    print("Synthesizing 68s stereo soundscape & sound effects ...")
    fflush(stdout)
    let stereoSamples = synthesizeStereoAudio()
    print("Audio synthesized (\(TOTAL_AUDIO_FRAMES) frames). Starting MP4 muxing ...")
    fflush(stdout)

    guard writer.startWriting() else {
        throw writer.error ?? NSError(domain: "VideoGen", code: 11)
    }
    writer.startSession(atSourceTime: .zero)

    let (ctx, rawData, srcBytesPerRow) = createBitmapContext()
    defer { rawData.deallocate() }

    var vFrame = 0
    var aFrame = 0
    let audioChunkFrames = 4800 // 0.1s chunks
    var videoMarkedDone = false
    var audioMarkedDone = false
    var idleCycles = 0
    let maxIdleCycles = 12_000 // 60s at 5ms per cycle

    while !videoMarkedDone || !audioMarkedDone {
        if writer.status == .failed || writer.status == .cancelled {
            throw writer.error ?? NSError(
                domain: "VideoGen",
                code: 17,
                userInfo: [NSLocalizedDescriptionKey: "AVAssetWriter stopped unexpectedly (status=\(writer.status.rawValue))"]
            )
        }

        let vReady = !videoMarkedDone && videoInput.isReadyForMoreMediaData
        let aReady = !audioMarkedDone && audioInput.isReadyForMoreMediaData

        if !vReady && !aReady {
            idleCycles += 1
            if idleCycles >= maxIdleCycles {
                throw NSError(
                    domain: "VideoGen",
                    code: 18,
                    userInfo: [NSLocalizedDescriptionKey: "Encoder stalled at vFrame=\(vFrame)/\(TOTAL_FRAMES), aFrame=\(aFrame)/\(TOTAL_AUDIO_FRAMES), writerStatus=\(writer.status.rawValue), error=\(String(describing: writer.error))"]
                )
            }
            Thread.sleep(forTimeInterval: 0.005)
            continue
        }
        idleCycles = 0

        let vTime = videoMarkedDone ? Double.greatestFiniteMagnitude : (Double(vFrame) / Double(FPS))
        let aTime = audioMarkedDone ? Double.greatestFiniteMagnitude : (Double(aFrame) / SAMPLE_RATE)

        let feedVideo: Bool
        if vReady && aReady {
            feedVideo = (vTime <= aTime)
        } else {
            feedVideo = vReady
        }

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
            if vFrame % 120 == 0 || vFrame == TOTAL_FRAMES {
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

    let sampleTimes: [Double] = [8.5, 19.5, 27.5, 31.5, 41.0, 50.8, 57.5, 64.5]
    for (i, t) in sampleTimes.enumerated() {
        ctx.saveGState()
        renderFrame(ctx, time: t)
        ctx.restoreGState()
        let out = dirURL.appendingPathComponent(String(format: "opening_%02d_t%.1fs.png", i + 1, t))
        try savePNG(ctx, to: out)
        print("Saved preview: \(out.path)")
    }
} else {
    let outPath: String
    if let idx = args.firstIndex(of: "--output"), idx + 1 < args.count {
        outPath = args[idx + 1]
    } else {
        outPath = "assets/scenarios/project-deep-sea/releases/videos/ogasawara_geography_intro.mp4"
    }
    print("Encoding 1920x1080 30fps MP4 (with 48kHz stereo audio) to \(outPath) ...")
    try encodeMP4(to: URL(fileURLWithPath: outPath))
    print("Done: \(outPath)")
}
