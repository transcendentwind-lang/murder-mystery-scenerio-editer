import Foundation
import CoreGraphics
import ImageIO
import AVFoundation
import CoreMedia
import AudioToolbox
import UniformTypeIdentifiers

// MARK: - Constants & Math Helpers

let W: Double = 1920.0
let H: Double = 1080.0
let FPS: Int32 = 30
let DURATION: Double = 28.0
let TOTAL_FRAMES: Int = Int(DURATION * Double(FPS))
let SAMPLE_RATE: Double = 48_000.0
let TOTAL_AUDIO_FRAMES: Int = Int(DURATION * SAMPLE_RATE)

func clamp(_ x: Double, _ a: Double = 0.0, _ b: Double = 1.0) -> Double {
    return min(max(x, a), b)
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
    let fin = inEnd > inStart ? clamp((t - inStart) / (inEnd - inStart)) : 1.0
    let fout = outEnd > outStart ? 1.0 - clamp((t - outStart) / (outEnd - outStart)) : 1.0
    return clamp(fin * fout)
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

// MARK: - Exact Day 7 "last-mission" Whale Coda Timeline (Matching src/utils/wordAudio.ts)

struct WhaleClickEvent {
    let timeSec: Double
    let freqHz: Double
    let durationSec: Double
    let volume: Double
}

/// Builds the exact 4-word sequence repeated 5 times:
/// A: word-human-whale  (ド・ドーッカッカッ)
/// B: word-promise      (チ・トン・チ)
/// C: word-unknown-c    (ポ・ルル・トーン)
/// D: word-unknown-d    (タ・タン・ドーン)
func buildWhaleClickEvents() -> [WhaleClickEvent] {
    // Word definitions verbatim from src/utils/wordAudio.ts
    let wordA: [(Double, Double, Double, Double)] = [
        (0.000, 1650.0, 0.025, 0.85),
        (0.280, 1350.0, 0.042, 0.95),
        (0.470, 2350.0, 0.016, 0.88),
        (0.660, 2350.0, 0.016, 0.90),
    ] // durationMs = 660 + 350 = 1010ms

    let wordB: [(Double, Double, Double, Double)] = [
        (0.000, 2950.0, 0.016, 0.85),
        (0.190, 1750.0, 0.024, 0.90),
        (0.380, 2950.0, 0.016, 0.85),
    ] // durationMs = 380 + 350 = 730ms

    let wordC: [(Double, Double, Double, Double)] = [
        (0.000, 1950.0, 0.022, 0.88),
        (0.170, 2450.0, 0.016, 0.90),
        (0.270, 2650.0, 0.016, 0.92),
        (0.430, 2150.0, 0.042, 0.95),
    ] // durationMs = 430 + 350 = 780ms

    let wordD: [(Double, Double, Double, Double)] = [
        (0.000, 2550.0, 0.016, 0.88),
        (0.160, 2150.0, 0.022, 0.92),
        (0.360, 1380.0, 0.045, 0.96),
    ] // durationMs = 360 + 350 = 710ms

    // Exact buildAudioTimeline spacing: gap = 0.280s between words
    let wordOffsets: [(Double, [(Double, Double, Double, Double)])] = [
        (0.000, wordA),
        (1.010 + 0.280, wordB),                       // 1.290s
        (1.290 + 0.730 + 0.280, wordC),               // 2.300s
        (2.300 + 0.780 + 0.280, wordD),               // 3.360s (ends ~4.070s)
    ]

    // 5 full repetitions at rhythmic 5.40s intervals (starting at 0.90s -> finishes ~26.57s inside 28.0s)
    let repetitionStarts: [Double] = [0.90, 6.30, 11.70, 17.10, 22.50]

    var events: [WhaleClickEvent] = []
    for repStart in repetitionStarts {
        for (wOff, pulses) in wordOffsets {
            for (delay, freq, dur, vol) in pulses {
                events.append(WhaleClickEvent(
                    timeSec: repStart + wOff + delay,
                    freqHz: freq,
                    durationSec: dur,
                    volume: vol
                ))
            }
        }
    }
    return events
}

let WHALE_EVENTS: [WhaleClickEvent] = buildWhaleClickEvents()

// MARK: - Audio Synthesizer (Matching Web Audio API playSingleClick + Deep-Ocean Hydrophone Floor)

struct AudioRNG {
    var state: UInt64
    mutating func nextUniform() -> Double {
        state = state &* 6364136223846793005 &+ 1442695040888963407
        return Double(state >> 11) / Double(1 << 53) * 2.0 - 1.0
    }
}

/// Synthesizes a single click matching src/utils/audioSynth.ts playSingleClick:
/// - Sine oscillator sweeping exponentially from freqHz -> 120 Hz over durationSec
/// - 2nd-order Bandpass biquad filter at freqHz * 0.8, Q = 4.0
/// - Exponential gain decay from volume -> 0.0001
func addWhaleClick(_ monoClicks: inout [Double], event: WhaleClickEvent) {
    let f0 = event.freqHz
    let f1 = 120.0
    let dur = event.durationSec
    let tailSec = dur + 0.045 // allow biquad resonance ring-out cleanly
    let startIdx = max(0, Int(event.timeSec * SAMPLE_RATE))
    let sampleCount = Int(tailSec * SAMPLE_RATE)

    // RBJ Bandpass filter (constant 0 dB peak gain, matches Web Audio BiquadFilterNode "bandpass")
    let fc = clamp(f0 * 0.8, 120.0, SAMPLE_RATE * 0.42)
    let q = 4.0
    let w0 = 2.0 * Double.pi * fc / SAMPLE_RATE
    let alpha = sin(w0) / (2.0 * q)
    let b0 = alpha
    let b1 = 0.0
    let b2 = -alpha
    let a0 = 1.0 + alpha
    let a1 = -2.0 * cos(w0)
    let a2 = 1.0 - alpha

    let nb0 = b0 / a0
    let nb1 = b1 / a0
    let nb2 = b2 / a0
    let na1 = a1 / a0
    let na2 = a2 / a0

    var x1 = 0.0, x2 = 0.0, y1 = 0.0, y2 = 0.0
    let logRatio = log(f1 / f0)
    let kDecay = log(0.0001 / max(event.volume, 0.01))

    // Boost factor so bandpass-attenuated click hits full crisp volume matching Web Audio playback
    let gainBoost = 2.35

    for n in 0..<sampleCount {
        let idx = startIdx + n
        if idx >= TOTAL_AUDIO_FRAMES { break }
        let dt = Double(n) / SAMPLE_RATE

        let rawOsc: Double
        let env: Double
        if dt <= dur {
            // Exact integral of f0 * exp((dt/dur) * ln(f1/f0))
            let phase = 2.0 * Double.pi * f0 * (dur / logRatio) * (exp((dt / dur) * logRatio) - 1.0)
            let attack = min(1.0, dt / 0.0008)
            rawOsc = sin(phase) * attack
            env = event.volume * exp(kDecay * (dt / dur))
        } else {
            rawOsc = 0.0
            env = 0.0
        }

        // Biquad bandpass filter
        let y0 = nb0 * rawOsc + nb1 * x1 + nb2 * x2 - na1 * y1 - na2 * y2
        x2 = x1; x1 = rawOsc
        y2 = y1; y1 = y0

        let out = y0 * env * gainBoost
        monoClicks[idx] += out

        // Subtle underwater acoustic reflection (55ms & 115ms soft deep-sea tail)
        let echo1 = idx + Int(0.055 * SAMPLE_RATE)
        if echo1 < TOTAL_AUDIO_FRAMES {
            monoClicks[echo1] += out * 0.16
        }
        let echo2 = idx + Int(0.118 * SAMPLE_RATE)
        if echo2 < TOTAL_AUDIO_FRAMES {
            monoClicks[echo2] += out * 0.07
        }
    }
}

struct SynthesizedAudioData {
    let stereo: [Float]          // Interleaved 48kHz stereo for MP4 AAC
    let displayMono: [Float]     // Exact mono hydrophone signal (clicks + subtle ocean floor) driving the waveform!
}

func synthesizeAudio() -> SynthesizedAudioData {
    var clicksMono = [Double](repeating: 0.0, count: TOTAL_AUDIO_FRAMES)
    for ev in WHALE_EVENTS {
        addWhaleClick(&clicksMono, event: ev)
    }

    // Subtle deep-ocean pink-noise lowpass floor (matching toggleAmbient in audioSynth.ts)
    var rngL = AudioRNG(state: 31415926)
    var rngR = AudioRNG(state: 27182818)
    var b0L = 0.0, b1L = 0.0, b2L = 0.0, lpL = 0.0
    var b0R = 0.0, b1R = 0.0, b2R = 0.0, lpR = 0.0

    var stereo = [Float](repeating: 0.0, count: TOTAL_AUDIO_FRAMES * 2)
    var displayMono = [Float](repeating: 0.0, count: TOTAL_AUDIO_FRAMES)

    for i in 0..<TOTAL_AUDIO_FRAMES {
        let t = Double(i) / SAMPLE_RATE
        let masterEnv = fadeWindow(t, inStart: 0.0, inEnd: 0.55, outStart: DURATION - 0.9, outEnd: DURATION)

        let wL = rngL.nextUniform()
        b0L = 0.997 * b0L + wL * 0.03
        b1L = 0.985 * b1L + wL * 0.05
        b2L = 0.950 * b2L + wL * 0.08
        lpL = lpL * 0.982 + (b0L + b1L + b2L) * 0.018

        let wR = rngR.nextUniform()
        b0R = 0.997 * b0R + wR * 0.03
        b1R = 0.985 * b1R + wR * 0.05
        b2R = 0.950 * b2R + wR * 0.08
        lpR = lpR * 0.982 + (b0R + b1R + b2R) * 0.018

        let ambL = lpL * 0.14
        let ambR = lpR * 0.14

        // Gentle stereo spread on reflections while keeping clicks solidly centered
        let clickSample = clicksMono[i] * 0.85
        let outL = tanh((clickSample + ambL) * 1.15) * 0.92 * masterEnv
        let outR = tanh((clickSample + ambR) * 1.15) * 0.92 * masterEnv

        stereo[i * 2] = Float(outL)
        stereo[i * 2 + 1] = Float(outR)
        displayMono[i] = Float(clamp(clickSample * 1.18 + (ambL + ambR) * 0.12, -1.0, 1.0) * masterEnv)
    }

    return SynthesizedAudioData(stereo: stereo, displayMono: displayMono)
}

// MARK: - Zero-Text Minimalist Submarine Hydrophone Waveform Renderer

/// Renders a completely text-free, ultra-clean submarine hydrophone oscilloscope.
/// Driven directly from the synthesized audio buffer + exact click timings so every spike
/// erupts live at the capture head right when you hear it and glides smoothly leftward.
func renderFrame(_ ctx: CGContext, time: Double, audio: SynthesizedAudioData) {
    // 1. Deep Abyssal Submarine Monitor Background (ZERO text!)
    drawLinearGradient(
        ctx,
        rect: CGRect(x: 0, y: 0, width: W, height: H),
        colors: [rgba(2, 7, 16, 1.0), rgba(4, 16, 30, 1.0), rgba(2, 7, 16, 1.0)],
        locations: [0.0, 0.5, 1.0],
        start: CGPoint(x: 0, y: 0),
        end: CGPoint(x: 0, y: H)
    )

    let centerY = H * 0.5
    let frameRect = CGRect(x: 76, y: 92, width: W - 152, height: H - 184)
    let traceLeft = 96.0
    let playheadX = 1660.0
    let traceRight = W - 96.0
    let traceSpan = playheadX - traceLeft
    let windowSeconds = 4.6 // Fits one full 4-word phrase cleanly across the screen!

    // Subtle ambient glow behind center axis
    drawRadialGlow(ctx, cx: W * 0.5, cy: centerY, radius: 920, inner: rgba(14, 165, 233, 0.065), outer: rgba(2, 6, 14, 0.0))

    // Subtle oscilloscope frame
    ctx.saveGState()
    let borderPath = CGPath(roundedRect: frameRect, cornerWidth: 16, cornerHeight: 16, transform: nil)
    ctx.setFillColor(rgba(3, 10, 21, 0.72))
    ctx.addPath(borderPath)
    ctx.fillPath()
    ctx.setStrokeColor(rgba(56, 189, 248, 0.24))
    ctx.setLineWidth(1.5)
    ctx.addPath(borderPath)
    ctx.strokePath()
    ctx.restoreGState()

    // Clip everything inside oscilloscope monitor frame
    ctx.saveGState()
    ctx.addPath(borderPath)
    ctx.clip()

    // 2. Subtle Graticule Grid Lines (pure geometry, ZERO text/numbers)
    ctx.saveGState()
    ctx.setStrokeColor(rgba(56, 189, 248, 0.075))
    ctx.setLineWidth(1.0)
    // Vertical grid lines (scrolling gently leftward in lockstep with time!)
    let pxPerSec = traceSpan / windowSeconds
    let gridSpacingSec = 0.5
    let gridSpacingPx = gridSpacingSec * pxPerSec
    let phasePx = (time.truncatingRemainder(dividingBy: gridSpacingSec)) * pxPerSec
    var gx = playheadX - phasePx
    while gx >= traceLeft - 40 {
        ctx.move(to: CGPoint(x: gx, y: Double(frameRect.minY)))
        ctx.addLine(to: CGPoint(x: gx, y: Double(frameRect.maxY)))
        gx -= gridSpacingPx
    }
    var gxR = playheadX + gridSpacingPx - phasePx
    while gxR <= traceRight + 40 {
        ctx.move(to: CGPoint(x: gxR, y: Double(frameRect.minY)))
        ctx.addLine(to: CGPoint(x: gxR, y: Double(frameRect.maxY)))
        gxR += gridSpacingPx
    }
    // Horizontal grid lines
    for mult in [-3, -2, -1, 1, 2, 3] {
        let gy = centerY + Double(mult) * 112.0
        ctx.move(to: CGPoint(x: Double(frameRect.minX), y: gy))
        ctx.addLine(to: CGPoint(x: Double(frameRect.maxX), y: gy))
    }
    ctx.strokePath()

    // Center zero-axis line + subtle fine tick marks
    ctx.setStrokeColor(rgba(56, 189, 248, 0.22))
    ctx.setLineWidth(1.2)
    ctx.move(to: CGPoint(x: Double(frameRect.minX), y: centerY))
    ctx.addLine(to: CGPoint(x: Double(frameRect.maxX), y: centerY))
    ctx.strokePath()

    ctx.setStrokeColor(rgba(56, 189, 248, 0.18))
    ctx.setLineWidth(1.0)
    var tx = Double(frameRect.minX) + 32.0
    while tx < Double(frameRect.maxX) - 24.0 {
        ctx.move(to: CGPoint(x: tx, y: centerY - 6))
        ctx.addLine(to: CGPoint(x: tx, y: centerY + 6))
        tx += 32.0
    }
    ctx.strokePath()
    ctx.restoreGState()

    // Compute live impact intensity right at the playhead (for synchronized glow flare)
    var liveEnergy = 0.0
    for ev in WHALE_EVENTS {
        let dt = time - ev.timeSec
        if dt >= -0.015 && dt <= 0.22 {
            let env = dt < 0 ? (1.0 + dt / 0.015) : exp(-dt / 0.055)
            liveEnergy = max(liveEnergy, env * ev.volume)
        }
    }

    // 3. Real-Time Audio-Driven Scrolling Waveform (x = traceLeft .. playheadX)
    let columns = 780
    let colWidth = traceSpan / Double(columns)
    let maxAmpPx = 340.0

    var upperPoints = [CGPoint]()
    var lowerPoints = [CGPoint]()
    var tracePoints = [CGPoint]()
    upperPoints.reserveCapacity(columns + 1)
    lowerPoints.reserveCapacity(columns + 1)
    tracePoints.reserveCapacity(columns + 1)

    for c in 0...columns {
        let u = Double(c) / Double(columns) // 0.0 = oldest (left), 1.0 = live now (playhead)
        let x = traceLeft + u * traceSpan
        let sampleTime = time - (1.0 - u) * windowSeconds

        // Fade gently near left edge
        let edgeFade = clamp(u / 0.12)

        if sampleTime < 0.0 || sampleTime >= DURATION {
            upperPoints.append(CGPoint(x: x, y: centerY))
            lowerPoints.append(CGPoint(x: x, y: centerY))
            tracePoints.append(CGPoint(x: x, y: centerY))
            continue
        }

        // Gather real peak envelope from the actual synthesized audio around sampleTime
        let halfWinSec = (windowSeconds / Double(columns)) * 0.72
        let s0 = max(0, Int((sampleTime - halfWinSec) * SAMPLE_RATE))
        let s1 = min(TOTAL_AUDIO_FRAMES - 1, Int((sampleTime + halfWinSec) * SAMPLE_RATE))

        var peakPos = 0.0
        var peakNeg = 0.0
        var signedMax = 0.0
        var absMax = 0.0
        if s1 >= s0 {
            let step = max(1, (s1 - s0) / 28)
            var s = s0
            while s <= s1 {
                let v = Double(audio.displayMono[s])
                if v > peakPos { peakPos = v }
                if v < peakNeg { peakNeg = v }
                if abs(v) > absMax {
                    absMax = abs(v)
                    signedMax = v
                }
                s += step
            }
        }

        // Enhance visual readability of ultra-short 16ms clicks so every beat of
        // ド・ドーッカッカッ / チ・トン・チ / ポ・ルル・トーン / タ・タン・ドーン
        // reads crisply on screen without losing exact timing!
        var clickBoost = 0.0
        var clickOsc = 0.0
        for ev in WHALE_EVENTS {
            let dt = sampleTime - ev.timeSec
            if dt >= -0.010 && dt <= ev.durationSec * 2.6 + 0.045 {
                let widthScale = max(0.022, ev.durationSec * 1.15)
                let env: Double
                if dt < 0 {
                    env = exp(-pow(dt / 0.005, 2))
                } else {
                    env = exp(-dt / widthScale)
                }
                let amp = env * ev.volume
                if amp > clickBoost {
                    clickBoost = amp
                    // High-frequency visual carrier scaled by real pitch so high/low clicks look distinct!
                    let visualFreq = 18.0 + (ev.freqHz / 3200.0) * 34.0
                    clickOsc = sin(dt * 2.0 * Double.pi * visualFreq)
                }
            }
        }

        // Subtle alive underwater floor tremor
        let floorRipple = (sin(sampleTime * 19.0) * 0.45 + cos(sampleTime * 31.0) * 0.35 + sin(sampleTime * 53.0) * 0.20) * 0.014

        // Combine real audio peak + pitch-aware crisp click envelope
        let envMag = max(absMax, clickBoost * 0.92) * edgeFade
        let topH = (max(peakPos, envMag) * maxAmpPx) + abs(floorRipple) * maxAmpPx * edgeFade
        let botH = (max(-peakNeg, envMag) * maxAmpPx) + abs(floorRipple) * maxAmpPx * edgeFade

        // Crisp oscillating inner line
        let lineVal = (clickBoost > 0.04 ? (clickOsc * envMag) : (signedMax * 1.15 + floorRipple)) * edgeFade
        let lineY = centerY - lineVal * maxAmpPx

        upperPoints.append(CGPoint(x: x, y: centerY - topH))
        lowerPoints.append(CGPoint(x: x, y: centerY + botH))
        tracePoints.append(CGPoint(x: x, y: lineY))
    }

    // 3a. Soft Glowing Acoustic Ribbon Fill between upper & lower envelope
    if upperPoints.count > 1 {
        let ribbon = CGMutablePath()
        ribbon.move(to: upperPoints[0])
        for pt in upperPoints.dropFirst() { ribbon.addLine(to: pt) }
        for pt in lowerPoints.reversed() { ribbon.addLine(to: pt) }
        ribbon.closeSubpath()

        ctx.saveGState()
        ctx.setFillColor(rgba(14, 165, 233, 0.20))
        ctx.addPath(ribbon)
        ctx.fillPath()
        ctx.restoreGState()

        // Vertical luminous spectrum-like bars inside high-energy spikes
        ctx.saveGState()
        ctx.setLineWidth(CGFloat(max(1.5, colWidth * 0.82)))
        for c in stride(from: 0, to: columns, by: 2) {
            let u = Double(c) / Double(columns)
            let topY = Double(upperPoints[c].y)
            let botY = Double(lowerPoints[c].y)
            let h = botY - topY
            if h > 16.0 {
                let intensity = clamp((h - 16.0) / 360.0)
                let edgeFade = clamp(u / 0.14)
                let rC = Int(lerp(14.0, 125.0, intensity))
                let gC = Int(lerp(165.0, 235.0, intensity))
                let bC = Int(lerp(233.0, 255.0, intensity))
                ctx.setStrokeColor(rgba(rC, gC, bC, (0.28 + 0.55 * intensity) * edgeFade))
                ctx.move(to: CGPoint(x: Double(upperPoints[c].x), y: topY))
                ctx.addLine(to: CGPoint(x: Double(lowerPoints[c].x), y: botY))
                ctx.strokePath()
            }
        }
        ctx.restoreGState()

        // Outer glowing cyan envelope curves (upper & lower)
        ctx.saveGState()
        ctx.setShadow(offset: .zero, blur: 12, color: rgba(56, 189, 248, 0.72))
        ctx.setStrokeColor(rgba(56, 189, 248, 0.85))
        ctx.setLineWidth(2.4)
        ctx.beginPath()
        ctx.move(to: upperPoints[0])
        for pt in upperPoints.dropFirst() { ctx.addLine(to: pt) }
        ctx.strokePath()

        ctx.beginPath()
        ctx.move(to: lowerPoints[0])
        for pt in lowerPoints.dropFirst() { ctx.addLine(to: pt) }
        ctx.strokePath()
        ctx.restoreGState()

        // Crisp bright white-cyan oscillating oscilloscope core line
        ctx.saveGState()
        ctx.setShadow(offset: .zero, blur: 10, color: rgba(125, 211, 252, 0.9))
        ctx.setStrokeColor(rgba(224, 248, 255, 0.96))
        ctx.setLineWidth(2.2)
        ctx.beginPath()
        ctx.move(to: tracePoints[0])
        for pt in tracePoints.dropFirst() { ctx.addLine(to: pt) }
        ctx.strokePath()
        ctx.restoreGState()
    }

    // 4. Right-Side Incoming Baseline (quiet waiting line from playheadX -> traceRight)
    ctx.saveGState()
    ctx.setStrokeColor(rgba(56, 189, 248, 0.30))
    ctx.setLineWidth(1.6)
    ctx.setLineDash(phase: CGFloat(-time * 24.0), lengths: [6, 8])
    ctx.move(to: CGPoint(x: playheadX, y: centerY))
    ctx.addLine(to: CGPoint(x: traceRight, y: centerY))
    ctx.strokePath()
    ctx.setLineDash(phase: 0, lengths: [])
    ctx.restoreGState()

    // 5. Live Capture Playhead Scan Line & Audio-Reactive Pulse Halo
    let headGlowR = 38.0 + liveEnergy * 155.0
    drawRadialGlow(
        ctx, cx: playheadX, cy: centerY, radius: headGlowR,
        inner: rgba(125, 211, 252, 0.22 + 0.58 * liveEnergy),
        outer: rgba(14, 165, 233, 0.0)
    )

    // Subtle vertical capture hairline
    ctx.saveGState()
    ctx.setStrokeColor(rgba(125, 211, 252, 0.32 + 0.55 * liveEnergy))
    ctx.setLineWidth(CGFloat(1.8 + liveEnergy * 1.6))
    ctx.move(to: CGPoint(x: playheadX, y: Double(frameRect.minY) + 18))
    ctx.addLine(to: CGPoint(x: playheadX, y: Double(frameRect.maxY) - 18))
    ctx.strokePath()

    // Reactive acoustic ripple ring at the playhead when a click strikes
    if liveEnergy > 0.04 {
        let ringR = 12.0 + (1.0 - liveEnergy) * 78.0
        ctx.setStrokeColor(rgba(186, 230, 253, liveEnergy * 0.78))
        ctx.setLineWidth(2.4)
        ctx.addEllipse(in: CGRect(x: playheadX - ringR, y: centerY - ringR, width: ringR * 2, height: ringR * 2))
        ctx.strokePath()
    }

    // Center live capture dot
    let dotR = 5.5 + liveEnergy * 5.0
    ctx.setFillColor(rgba(240, 249, 255, 0.98))
    ctx.addEllipse(in: CGRect(x: playheadX - dotR, y: centerY - dotR, width: dotR * 2, height: dotR * 2))
    ctx.fillPath()
    ctx.restoreGState()

    ctx.restoreGState() // end frame clip

    // Smooth opening fade-in & closing fade-out
    let globalAlpha = fadeWindow(time, inStart: 0.0, inEnd: 0.45, outStart: DURATION - 0.75, outEnd: DURATION)
    if globalAlpha < 0.999 {
        ctx.setFillColor(rgba(2, 6, 14, 1.0 - globalAlpha))
        ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))
    }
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

func encodeMP4(to outputURL: URL, audio: SynthesizedAudioData) throws {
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
            AVVideoAverageBitRateKey: 1_800_000,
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
        AVEncoderBitRateKey: 160_000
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
                renderFrame(ctx, time: vTime, audio: audio)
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
                let sbuf = try makeAudioSampleBuffer(from: audio.stereo, startFrame: aFrame, frameCount: count, formatDesc: audioFormatDesc)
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

print("Synthesizing 28s Day 7 whale message audio (5 repetitions of 4-word coda) ...")
fflush(stdout)
let audioData = synthesizeAudio()

let args = CommandLine.arguments
if let idx = args.firstIndex(of: "--preview-frames"), idx + 1 < args.count {
    let dirURL = URL(fileURLWithPath: args[idx + 1])
    try FileManager.default.createDirectory(at: dirURL, withIntermediateDirectories: true)
    let (ctx, rawData, _) = createBitmapContext()
    defer { rawData.deallocate() }

    // Sample frames: quiet baseline, mid-phrase strike, full 4-word phrase visible, repetition #2 strike
    let sampleTimes: [Double] = [0.6, 2.38, 4.65, 10.05]
    for (i, t) in sampleTimes.enumerated() {
        ctx.saveGState()
        renderFrame(ctx, time: t, audio: audioData)
        ctx.restoreGState()
        let out = dirURL.appendingPathComponent(String(format: "day7_whale_preview_%02d_t%.2fs.png", i + 1, t))
        try savePNG(ctx, to: out)
        print("Saved preview: \(out.path)")
    }
} else {
    let outPath: String
    if let idx = args.firstIndex(of: "--output"), idx + 1 < args.count {
        outPath = args[idx + 1]
    } else {
        outPath = "assets/scenarios/project-deep-sea/releases/videos/day7_whale_message_waveform.mp4"
    }
    print("Encoding 1920x1080 30fps MP4 (28s, 48kHz stereo audio) to \(outPath) ...")
    try encodeMP4(to: URL(fileURLWithPath: outPath), audio: audioData)
    print("Done: \(outPath)")
}
