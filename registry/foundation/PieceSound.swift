// SwiftPieces sound foundation: the one source of the library's sounds.
// version: 1.0.0
//
// Pieces never import this file. `npm run motion:sync` copies it into a "Piece sound" block at the end of every
// piece that names `PieceSound`, so every piece still stands alone, and `registry:build` fails if a copy drifts from
// this source. Everything here is `private`, so two pieces installed in one app never collide.
//
// The voice is Detent: short, dry clicks like a watch crown, rendered from code the first time each one plays. A
// piece ships no audio files and nothing in it is sampled or licensed. Each sound sits beside a haptic the piece
// already fires, so sound never adds a moment of its own. The web previews play the same recipes
// (components/previews/piece-sound.ts); change both together.
//
// Keep to Swift 6.0 syntax (no `nonisolated` types, no @Animatable): people build pieces with Xcode 16.

import AVFoundation

// swiftpieces-sound-section: sound
// provides: PieceSound
import AVFoundation

/// The piece's sounds, in the SwiftPieces Detent voice. Each plays beside the haptic for the same moment.
///
/// They are on by default and stay polite: they follow the ringer switch, mix under whatever else is playing, and
/// never change an audio session the app has already set up. Turn every piece's sounds off with
/// `UserDefaults.standard.set(true, forKey: "SwiftPiecesSoundsOff")` (bind a settings toggle to
/// `@AppStorage("SwiftPiecesSoundsOff")`), or one piece's with its style's `sounds`.
@MainActor
private enum PieceSound {
    /// What happened. `tick` steps a value; its number picks the pitch, so scrubbing rises and falls with the value.
    enum Cue: Hashable {
        case tap, tick(Int), on, off, open, close, success, confirm
    }

    /// Plays `cue` now, unless `enabled` is false or the app turned sounds off.
    static func play(_ cue: Cue, if enabled: Bool = true) {
        guard enabled, !UserDefaults.standard.bool(forKey: "SwiftPiecesSoundsOff") else { return }
        prepareSession()
        let key = normalized(cue)
        var pool = players[key] ?? []
        if let idle = pool.first(where: { !$0.isPlaying }) {
            idle.currentTime = 0
            idle.play()
            return
        }
        // A cue still ringing gets a second voice, up to three, so fast ticks overlap instead of cutting each other off.
        guard pool.count < 3, let player = try? AVAudioPlayer(data: render(key)) else { return }
        player.prepareToPlay()
        player.play()
        pool.append(player)
        players[key] = pool
    }

    private static var players: [Cue: [AVAudioPlayer]] = [:]
    private static var sessionReady = false

    /// An app that never chose an audio category gets ambient sound: silent with the ringer off, and music keeps playing.
    private static func prepareSession() {
        guard !sessionReady else { return }
        sessionReady = true
        let session = AVAudioSession.sharedInstance()
        if session.category == .soloAmbient { try? session.setCategory(.ambient, options: [.mixWithOthers]) }
    }

    /// Ticks wrap at three octaves, so a long scrub never climbs out of range.
    private static func normalized(_ cue: Cue) -> Cue {
        if case .tick(let step) = cue { return .tick(((step % 15) + 15) % 15) }
        return cue
    }

    /// A step of the pentatonic scale, in semitones: 0, 2, 4, 7, 9, then the next octave.
    private static func scale(_ step: Int) -> Double {
        let degrees = [0.0, 2, 4, 7, 9]
        return degrees[step % 5] + 12 * Double(step / 5)
    }

    /// The Detent recipes. A note is a semitone count above D5.
    private static func render(_ cue: Cue) -> Data {
        var s = PieceSynth()
        func note(_ semitones: Double) -> Double { 587.33 * pow(2, semitones / 12) }
        switch cue {
        case .tap:
            s.click(0, 3000)
            s.tone(0, 170, 0.7, 0.018, to: 120, glide: 0.02)
            return s.wav(peak: 0.5, seconds: 0.12)
        case .tick(let step):
            s.click(0, 3000 * pow(2, scale(step) / 30))
            return s.wav(peak: 0.3, seconds: 0.05)
        case .on:
            s.click(0, 2500, 0.9)
            s.tone(0, 150, 0.4, 0.012)
            s.click(0.045, 4200)
            return s.wav(peak: 0.45, seconds: 0.16)
        case .off:
            s.click(0, 4200, 0.8)
            s.click(0.04, 2300)
            s.tone(0.04, 140, 0.4, 0.012)
            return s.wav(peak: 0.36, seconds: 0.15)
        case .open:
            for (i, at) in [0, 0.03, 0.054, 0.072, 0.086].enumerated() { s.click(at, 2200 + Double(i) * 500, 0.6 + Double(i) * 0.1) }
            s.noise(0, 0.11, 0.08, frequency: 3000, q: 0.7, highPass: true, attack: 0.04)
            return s.wav(peak: 0.38, seconds: 0.22)
        case .close:
            for (i, at) in [0, 0.014, 0.032, 0.056, 0.086].enumerated() { s.click(at, 4200 - Double(i) * 500, 1 - Double(i) * 0.1) }
            s.noise(0, 0.09, 0.08, frequency: 3000, q: 0.7, highPass: true, attack: 0.005)
            return s.wav(peak: 0.36, seconds: 0.2)
        case .success:
            s.click(0, 3200, 0.8)
            s.tone(0.02, note(12), 0.7, 0.12)
            s.tone(0.1, note(19), 0.8, 0.26)
            return s.wav(peak: 0.48, seconds: 1)
        case .confirm:
            s.tone(0, 120, 1, 0.05, to: 78, glide: 0.05)
            s.click(0, 2500)
            s.tone(0.05, note(19), 0.6, 0.3)
            s.tone(0.05, note(12), 0.35, 0.22)
            return s.wav(peak: 0.6, seconds: 1.1)
        }
    }
}

/// A tiny synthesizer for `PieceSound`: clicks, decaying tones and filtered noise summed into one mono buffer, then
/// written out as 16-bit WAV for `AVAudioPlayer`.
private struct PieceSynth {
    static let rate = 48_000.0
    private var samples = [Float](repeating: 0, count: 57_600)
    private var seed: UInt32 = 7

    /// A sine that starts `at` seconds in and dies away with time constant `decay`, gliding to `target` if given.
    mutating func tone(_ at: Double, _ frequency: Double, _ amp: Double, _ decay: Double, to target: Double? = nil, glide: Double = 0.06, attack: Double = 0.0015) {
        let start = Int(at * Self.rate)
        let length = min(samples.count - start, Int((attack + decay * 7) * Self.rate))
        guard length > 0 else { return }
        var phase = 0.0
        for i in 0..<length {
            let t = Double(i) / Self.rate
            var f = frequency
            if let target {
                let k = min(t / glide, 1)
                f = frequency * pow(target / frequency, 1 - (1 - k) * (1 - k))
            }
            phase += 2 * .pi * f / Self.rate
            let envelope = t < attack ? t / attack : exp(-(t - attack) / decay)
            samples[start + i] += Float(sin(phase) * amp * envelope)
        }
    }

    /// White noise through a band-pass (or high-pass) filter.
    mutating func noise(_ at: Double, _ duration: Double, _ amp: Double, frequency: Double, q: Double, highPass: Bool = false, attack: Double = 0.001, decay: Double? = nil) {
        let start = Int(at * Self.rate)
        let length = min(samples.count - start, Int(duration * Self.rate))
        guard length > 0 else { return }
        let w = 2 * Double.pi * min(frequency, Self.rate * 0.45) / Self.rate
        let c = cos(w), alpha = sin(w) / (2 * q), a0 = 1 + alpha
        let b0 = (highPass ? (1 + c) / 2 : alpha) / a0
        let b1 = (highPass ? -(1 + c) : 0) / a0
        let b2 = (highPass ? (1 + c) / 2 : -alpha) / a0
        let a1 = -2 * c / a0, a2 = (1 - alpha) / a0
        var x1 = 0.0, x2 = 0.0, y1 = 0.0, y2 = 0.0
        for i in 0..<length {
            seed = seed &* 1_664_525 &+ 1_013_904_223
            let x = Double(seed) / 2_147_483_648 - 1
            let y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
            x2 = x1; x1 = x; y2 = y1; y1 = y
            let t = Double(i) / Self.rate
            var envelope = 1.0
            if t < attack { envelope = t / attack } else if let decay { envelope = exp(-(t - attack) / decay) }
            envelope *= min(1, (duration - t) / 0.008)
            samples[start + i] += Float(y * amp * envelope)
        }
    }

    /// One detent: a few milliseconds of tuned noise over a short body.
    mutating func click(_ at: Double, _ frequency: Double, _ amp: Double = 1) {
        noise(at, 0.008, amp, frequency: frequency, q: 4, attack: 0.0003, decay: 0.0016)
        tone(at, frequency * 0.5, amp * 0.25, 0.005)
    }

    /// The first `seconds` as WAV, levelled to `peak` through a soft limiter, with clickless edges.
    func wav(peak: Double, seconds: Double) -> Data {
        let count = min(samples.count, Int(seconds * Self.rate))
        let loudest = samples[0..<count].reduce(Float(0)) { max($0, abs($1)) }
        let gain = loudest > 0 ? 1.25 / Double(loudest) : 1, knee = tanh(1.25)
        let fadeIn = Int(0.0005 * Self.rate), fadeOut = Int(0.006 * Self.rate)
        var data = Data(capacity: 44 + count * 2)
        func put<T: FixedWidthInteger>(_ value: T) { withUnsafeBytes(of: value.littleEndian) { data.append(contentsOf: $0) } }
        data.append(contentsOf: Array("RIFF".utf8)); put(UInt32(36 + count * 2))
        data.append(contentsOf: Array("WAVEfmt ".utf8)); put(UInt32(16)); put(UInt16(1)); put(UInt16(1))
        put(UInt32(Self.rate)); put(UInt32(Self.rate * 2)); put(UInt16(2)); put(UInt16(16))
        data.append(contentsOf: Array("data".utf8)); put(UInt32(count * 2))
        for i in 0..<count {
            var v = tanh(Double(samples[i]) * gain) / knee * peak
            if i < fadeIn { v *= Double(i) / Double(fadeIn) }
            if i > count - fadeOut { v *= Double(count - i) / Double(fadeOut) }
            put(Int16((max(-1, min(1, v)) * 32_767).rounded()))
        }
        return data
    }
}
