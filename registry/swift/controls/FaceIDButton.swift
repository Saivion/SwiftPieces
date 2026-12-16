// swiftpieces:
// title: Face ID Button
// description: "A sign-in or pay button that shows the check happening. Tap it and the Face ID frame on the button is scanned by a thin line while the system asks; when it passes, the face fades, the frame's corners close in and a check draws itself as the label morphs to say you're in. A failure shakes and offers to try again. Wraps LocalAuthentication with the passcode as fallback."
// category: controls
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-12-18"
// tags: [face-id, biometrics, sign-in, auth, login, pay, localauthentication, button, check, security]

import LocalAuthentication
import SwiftUI
import UIKit

/// Labels and colors of a `FaceIDButton`. `.standard` is the house palette.
public struct FaceIDButtonStyle: Sendable {
    /// The label while the system checks.
    public var checking: String
    /// The label once it passed.
    public var success: String
    /// The label after a failure or cancel.
    public var failure: String
    /// The button's fill.
    public var fill: Color
    /// The label and the face on the fill.
    public var ink: Color
    /// The scan line and the check. Defaults to the label color on the ink fill.
    public var accent: Color

    /// Pass only what you want to change; `nil` keeps the house value.
    public init(checking: String = "Checking", success: String = "You're in", failure: String = "Try again", fill: Color? = nil, ink: Color? = nil, accent: Color? = nil) {
        self.checking = checking
        self.success = success
        self.failure = failure
        self.fill = fill ?? faceIDButtonColor(light: 0x0A0A0A, dark: 0xFAFAFA)
        self.ink = ink ?? faceIDButtonColor(light: 0xFAFAFA, dark: 0x0A0A0A)
        self.accent = accent ?? faceIDButtonColor(light: 0xFAFAFA, dark: 0x0A0A0A)
    }

    public static let standard = FaceIDButtonStyle()
}

/// A button that runs Face ID (or Touch ID, or the passcode) and draws the check on itself as it happens.
///
/// ```swift
/// FaceIDButton("Sign in with Face ID", reason: "Sign in to your account") { passed in
///     if passed { session.unlock() }
/// }
/// ```
///
/// Add `NSFaceIDUsageDescription` to your Info.plist. The button stays in its passed state; give it a new
/// `.id` to reset it, for example after signing out.
///
/// - Parameters:
///   - title: The label at rest.
///   - reason: Why you are asking, shown by the system under Touch ID and the passcode.
///   - style: Labels and colors. Defaults to the SwiftPieces house palette, adapting to light and dark.
///   - completion: Runs once the check ends, with whether it passed.
///   - authenticate: Replaces the system check, for previews, tests or your own flow. Return whether it passed.
public struct FaceIDButton: View {
    public typealias Style = FaceIDButtonStyle

    private enum Phase: Equatable { case idle, checking, passed, failed }

    private let title: String
    private let reason: String
    private let style: Style
    private let authenticate: (@MainActor () async -> Bool)?
    private let completion: (Bool) -> Void

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var phase = Phase.idle
    @State private var scanning = false
    @State private var shakes = 0

    public init(_ title: String, reason: String, style: Style = .standard, completion: @escaping (Bool) -> Void = { _ in }, authenticate: (@MainActor () async -> Bool)? = nil) {
        self.title = title
        self.reason = reason
        self.style = style
        self.authenticate = authenticate
        self.completion = completion
    }

    private var motion: PieceMotion { PieceMotion(reduceMotion: reduceMotion) }

    private var label: String {
        switch phase {
        case .idle: title
        case .checking: style.checking
        case .passed: style.success
        case .failed: style.failure
        }
    }

    public var body: some View {
        Button(action: run) {
            HStack(spacing: 10) {
                glyph
                    .frame(width: 24, height: 24)
                PieceMorphText(text: label, font: .system(size: 16, weight: .medium))
                    .foregroundStyle(style.ink)
            }
            .padding(.horizontal, 26)
            .frame(height: 54)
            .background(style.fill, in: PieceSquircle())
            .contentShape(PieceSquircle())
        }
        .buttonStyle(PiecePressStyle())
        .disabled(phase == .checking || phase == .passed)
        .modifier(FaceIDShake(trigger: shakes, reduceMotion: reduceMotion))
        .fontWeight(.medium)
        .animation(motion.morph, value: phase)
        .sensoryFeedback(trigger: phase) { (_: Phase, now: Phase) -> SensoryFeedback? in
            switch now {
            case .passed: .success
            case .failed: .error
            default: nil
            }
        }
        .accessibilityLabel(label)
    }

    /// The Face ID frame and face, the scan line while checking, and the check once passed.
    private var glyph: some View {
        let passed = phase == .passed
        return ZStack {
            FaceIDCorners()
                .trim(from: 0, to: passed ? 0 : 1)
                .stroke(style.ink, style: StrokeStyle(lineWidth: 1.9, lineCap: .round))
                .animation(.easeIn(duration: 0.3), value: passed)
            FaceIDFeatures()
                .stroke(style.ink, style: StrokeStyle(lineWidth: 1.9, lineCap: .round, lineJoin: .round))
                .opacity(passed ? 0 : 1)
                .animation(.easeOut(duration: 0.2), value: passed)
            Capsule()
                .fill(style.accent)
                .frame(width: 16, height: 1.6)
                .offset(y: scanning ? 7 : -7)
                .opacity(phase == .checking ? 1 : 0)
            FaceIDCheck()
                .trim(from: 0, to: passed ? 1 : 0)
                .stroke(style.accent, style: StrokeStyle(lineWidth: 2.6, lineCap: .round, lineJoin: .round))
                .animation(passed ? .spring(duration: 0.4, bounce: 0).delay(0.22) : .easeOut(duration: 0.1), value: passed)
        }
        .accessibilityHidden(true)
    }

    private func run() {
        guard phase == .idle || phase == .failed else { return }
        phase = .checking
        if !reduceMotion {
            withAnimation(.easeInOut(duration: 0.55).repeatForever(autoreverses: true)) { scanning = true }
        }
        Task { @MainActor in
            let started = Date.now
            let passed: Bool
            if let authenticate {
                passed = await authenticate()
            } else {
                passed = await Self.systemCheck(reason: reason)
            }
            // Let the scan read even when the system answers at once.
            let shown = Date.now.timeIntervalSince(started)
            if shown < 0.6 { try? await Task.sleep(for: .seconds(0.6 - shown)) }
            withAnimation(.linear(duration: 0.01)) { scanning = false }
            phase = passed ? .passed : .failed
            if !passed { shakes += 1 }
            completion(passed)
        }
    }

    /// Face ID or Touch ID, falling back to the device passcode.
    nonisolated private static func systemCheck(reason: String) async -> Bool {
        let context = LAContext()
        var error: NSError?
        guard context.canEvaluatePolicy(.deviceOwnerAuthentication, error: &error) else { return false }
        do {
            return try await context.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: reason)
        } catch {
            return false
        }
    }
}

/// A short side-to-side shake each time `trigger` changes. Still under Reduce Motion.
private struct FaceIDShake: ViewModifier {
    let trigger: Int
    let reduceMotion: Bool

    func body(content: Content) -> some View {
        content.keyframeAnimator(initialValue: CGFloat(0), trigger: trigger) { view, x in
            view.offset(x: reduceMotion ? 0 : x)
        } keyframes: { _ in
            KeyframeTrack {
                LinearKeyframe(-8, duration: 0.06)
                LinearKeyframe(7, duration: 0.08)
                LinearKeyframe(-5, duration: 0.08)
                LinearKeyframe(3, duration: 0.08)
                SpringKeyframe(0, duration: 0.2)
            }
        }
    }
}

/// The four corner brackets of the Face ID frame, drawn on a 24-point grid and scaled to fit.
private struct FaceIDCorners: Shape {
    func path(in rect: CGRect) -> Path {
        let s = min(rect.width, rect.height) / 24
        func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: rect.minX + x * s, y: rect.minY + y * s) }
        var path = Path()
        path.move(to: p(2, 8)); path.addLine(to: p(2, 5)); path.addQuadCurve(to: p(5, 2), control: p(2, 2)); path.addLine(to: p(8, 2))
        path.move(to: p(16, 2)); path.addLine(to: p(19, 2)); path.addQuadCurve(to: p(22, 5), control: p(22, 2)); path.addLine(to: p(22, 8))
        path.move(to: p(22, 16)); path.addLine(to: p(22, 19)); path.addQuadCurve(to: p(19, 22), control: p(22, 22)); path.addLine(to: p(16, 22))
        path.move(to: p(8, 22)); path.addLine(to: p(5, 22)); path.addQuadCurve(to: p(2, 19), control: p(2, 22)); path.addLine(to: p(2, 16))
        return path
    }
}

/// Eyes, nose and smile inside the frame.
private struct FaceIDFeatures: Shape {
    func path(in rect: CGRect) -> Path {
        let s = min(rect.width, rect.height) / 24
        func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: rect.minX + x * s, y: rect.minY + y * s) }
        var path = Path()
        path.move(to: p(8.5, 8.5)); path.addLine(to: p(8.5, 10))
        path.move(to: p(15.5, 8.5)); path.addLine(to: p(15.5, 10))
        path.move(to: p(12, 8.5)); path.addLine(to: p(12, 13)); path.addLine(to: p(11, 13))
        path.move(to: p(8.8, 16)); path.addQuadCurve(to: p(15.2, 16), control: p(12, 18.4))
        return path
    }
}

/// The check that replaces the face.
private struct FaceIDCheck: Shape {
    func path(in rect: CGRect) -> Path {
        let s = min(rect.width, rect.height) / 24
        func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: rect.minX + x * s, y: rect.minY + y * s) }
        var path = Path()
        path.move(to: p(6, 12.5)); path.addLine(to: p(10, 16.5)); path.addLine(to: p(18, 8))
        return path
    }
}

/// A house-palette colour that follows the interface style.
private func faceIDButtonColor(light: UInt32, dark: UInt32) -> Color {
    Color(uiColor: UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: - Example

/// A sign-in screen's button, with a stand-in check that passes after a moment so the preview runs without Face ID.
private struct FaceIDButtonExample: View {
    @State private var attempt = 0

    var body: some View {
        VStack(spacing: 8) {
            Text("Welcome back")
                .font(.title2)
            Text("maya@studio.co")
                .font(.subheadline)
                .foregroundStyle(.secondary)
            FaceIDButton("Sign in with Face ID", reason: "Sign in to Studio", authenticate: {
                try? await Task.sleep(for: .seconds(1.1))
                return true
            })
            .id(attempt)
            .padding(.top, 40)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(faceIDButtonColor(light: 0xF5F5F5, dark: 0x121212))
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(4))
                attempt += 1
            }
        }
    }
}

#Preview("Light") {
    FaceIDButtonExample()
}

#Preview("Dark") {
    FaceIDButtonExample()
        .preferredColorScheme(.dark)
}

// MARK: - Squircle

/// A continuous rounded rectangle whose corners are 42% of its shorter side: the house squircle for controls
/// (Clear glass look), used where a capsule used to be.
private struct PieceSquircle: InsettableShape {
    var insetAmount: CGFloat = 0

    nonisolated func path(in rect: CGRect) -> Path {
        let r = rect.insetBy(dx: insetAmount, dy: insetAmount)
        return RoundedRectangle(cornerRadius: Swift.max(Swift.min(r.width, r.height), 0) * 0.42, style: .continuous).path(in: r)
    }

    nonisolated func inset(by amount: CGFloat) -> PieceSquircle {
        var shape = self
        shape.insetAmount += amount
        return shape
    }
}

// MARK: - Piece motion
//
// The SwiftPieces motion language: shared spring tokens and gesture physics, with the same values in every
// piece. Each piece carries a copy of only the parts it uses, so this file stands alone. Generated from
// registry/foundation/PieceMotion.swift in the SwiftPieces repo; edit it there, not here.
// swiftpieces-motion: 1.1.0 (core, pressMath, press, pressStyle)

/// The SwiftPieces motion language: five spring tiers, and a named role for every moment a piece moves,
/// each with its Reduce Motion substitute.
///
/// Build one from the environment, `PieceMotion(reduceMotion: reduceMotion)`, and pick the role that names
/// what just happened. Never animate the tracking of a finger: set gesture state directly in `onChanged`, so the
/// surface stays under the finger, and spring only the release.
private struct PieceMotion {
    var reduceMotion = false

    // Tiers. Overshoot and settle times are measured from rest with SwiftUI's Spring.
    /// No overshoot, 90% in about 90ms. A press arriving under the finger.
    static var tight: Spring { Spring(duration: 0.14, bounce: 0) }
    /// About 2.8% overshoot, 90% in about 140ms. Snapping to a detent, page or segment.
    static var responsive: Spring { Spring(duration: 0.32, bounce: 0.25) }
    /// About 8.4% overshoot. Visible give: a release, a return from past an edge, a drag settling home.
    static var elastic: Spring { Spring(duration: 0.42, bounce: 0.38) }
    /// About 15% overshoot. A resolved action landing. At most once per interaction.
    static var expressive: Spring { Spring(duration: 0.48, bounce: 0.48) }
    /// About 1.5% overshoot, unhurried. Opening large surfaces and ambient change.
    static var calm: Spring { Spring(duration: 0.5, bounce: 0.2) }

    /// Reduce Motion: settles become this short spring with no overshoot.
    private static var still: Animation { .spring(duration: 0.25, bounce: 0) }

    // Roles.
    /// Touch-down. Starts on the same frame and never bounces under the finger.
    var press: Animation { .spring(Self.tight) }
    /// The finger lifts off a pressed surface, which springs back through rest.
    var release: Animation { reduceMotion ? Self.still : .spring(Self.elastic) }
    /// A dragged thing comes to rest. With a gesture's velocity, use `settle(velocity:from:to:)` instead.
    var settle: Animation { reduceMotion ? Self.still : .spring(Self.elastic) }
    /// Lands on a detent, page or segment.
    var snap: Animation { reduceMotion ? Self.still : .spring(Self.responsive) }
    /// A number, a chart value or anything else people read moves to its new value. Never overshoots, so it
    /// never shows a value that isn't true.
    var value: Animation { reduceMotion ? Self.still : .spring(duration: 0.35, bounce: 0) }
    /// Comes back from past a limit: a pull beyond the edge, a value pushed against its bound.
    var rebound: Animation { reduceMotion ? Self.still : .spring(Self.elastic) }
    /// A shape or container changes size, corner radius or form, with a little give at the end.
    var morph: Animation { reduceMotion ? Self.still : .spring(duration: 0.4, bounce: 0.2) }
    /// Something appears, opens or expands. Opening is a little slower than closing.
    var reveal: Animation { reduceMotion ? .easeOut(duration: 0.2) : .spring(Self.calm) }
    /// Something leaves, closes or collapses. Quick and firm, out of the way.
    var dismiss: Animation { reduceMotion ? .easeIn(duration: 0.18) : .spring(duration: 0.3, bounce: 0.08) }
    /// A resolved action lands: a check, a sent state, a reaction.
    var success: Animation { reduceMotion ? .easeOut(duration: 0.24) : .spring(Self.expressive) }
    /// A refused action. Firm, no wobble; `pieceShake` adds the movement.
    var error: Animation { reduceMotion ? .easeOut(duration: 0.2) : .spring(Self.responsive) }
    /// Slow ambient change. Loops themselves stop under Reduce Motion: check `allowsAmbient`.
    var ambient: Animation { reduceMotion ? .easeInOut(duration: 0.3) : .spring(Self.calm) }

    /// Loops, drifts, idle breathing and parallax run only when this is true.
    var allowsAmbient: Bool { !reduceMotion }

    /// A moving transition, or a plain fade under Reduce Motion.
    func transition(_ transition: AnyTransition) -> AnyTransition {
        reduceMotion ? .opacity : transition
    }

    /// For content replaced inside a container that stays put (a label, a glyph, a count): the old content
    /// blurs out as the new one sharpens in. A fade under Reduce Motion.
    @MainActor var swap: AnyTransition {
        reduceMotion ? .opacity : AnyTransition(.blurReplace)
    }
}

extension PieceMotion {
    /// About `depth` points per edge, not a fixed percentage: an icon sinks to 0.92, a pill 0.95, a card 0.985.
    nonisolated static func pressScale(for size: CGSize, depth: CGFloat = 2.5) -> CGFloat {
        let side = (max(size.width, 1) * max(size.height, 1)).squareRoot()
        return min(max(1 - depth * 2 / side, 0.92), 0.985)
    }

    /// An anchor partway from the center toward the touch, so the press leans into the finger without tipping.
    nonisolated static func pressAnchor(touch: CGPoint?, in size: CGSize, lean: CGFloat = 0.6) -> UnitPoint {
        guard let touch, size.width > 0, size.height > 0 else { return .center }
        let x = min(max(touch.x / size.width, 0), 1)
        let y = min(max(touch.y / size.height, 0), 1)
        return UnitPoint(x: 0.5 + (x - 0.5) * lean, y: 0.5 + (y - 0.5) * lean)
    }
}

/// Sinks on touch-down, leaning toward the touch if given, and springs back from the same lean. Under Reduce
/// Motion it shades instead of moving (darker in light mode, lighter in dark), without turning transparent.
private struct PiecePress: ViewModifier {
    let pressed: Bool
    var touch: CGPoint?
    var depth: CGFloat = 2.5
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.colorScheme) private var colorScheme
    @State private var size: CGSize = .zero
    @State private var anchor: UnitPoint = .center

    func body(content: Content) -> some View {
        let motion = PieceMotion(reduceMotion: reduceMotion)
        let scale = pressed && !reduceMotion ? PieceMotion.pressScale(for: size, depth: depth) : 1
        content
            .onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }
            .brightness(pressed && reduceMotion ? (colorScheme == .dark ? 0.1 : -0.08) : 0)
            .scaleEffect(scale, anchor: anchor)
            .animation(pressed ? motion.press : motion.release, value: pressed)
            .onChange(of: pressed) { _, isPressed in
                if isPressed { anchor = PieceMotion.pressAnchor(touch: touch, in: size) }
            }
            .onChange(of: touch) { _, touch in
                if pressed, let touch { anchor = PieceMotion.pressAnchor(touch: touch, in: size) }
            }
    }
}

private extension View {
    /// Sinks this view while `pressed`, leaning toward `touch` (in this view's coordinates) when given.
    func piecePress(_ pressed: Bool, touch: CGPoint? = nil, depth: CGFloat = 2.5) -> some View {
        modifier(PiecePress(pressed: pressed, touch: touch, depth: depth))
    }
}

/// Only the press, centered: for chips, rows and tiles, and anything in scrolling content.
private struct PiecePressStyle: ButtonStyle {
    var depth: CGFloat = 2.5

    func makeBody(configuration: Configuration) -> some View {
        configuration.label.piecePress(configuration.isPressed, depth: depth)
    }
}

// swiftpieces-motion: end

// MARK: - Piece liquid
//
// The SwiftPieces liquid glass language: glass shapes that merge through a neck, bubbles that bud out of
// and melt back into each other, and the frosted fallback before iOS 26. Each piece carries a copy of only
// the parts it uses, so this file stands alone. Generated from registry/foundation/PieceLiquid.swift in the
// SwiftPieces repo; edit it there, not here. The rules are in LIQUID_GLASS.md.
// swiftpieces-liquid: 1.9.0 (squircle, morphText)

/// The control shape of the Clear glass look: a continuous rounded rectangle whose corners are about 42% of its
/// short side, in place of a capsule. A square one is a circle (a dot, a thumb), and the corner eases from round to
/// 42% as the shape stretches to one and a half times as long as it is high, so a dot that grows into a pill never
/// jumps. Insettable, so `strokeBorder` works as it does on `Capsule`.
private struct PieceSquircle: InsettableShape {
    var insetAmount: CGFloat = 0

    func path(in rect: CGRect) -> Path {
        let r = rect.insetBy(dx: insetAmount, dy: insetAmount)
        let short = min(r.width, r.height)
        guard short > 0 else { return Path(r) }
        let stretch = min(max((max(r.width, r.height) / short - 1) / 0.5, 0), 1)
        return RoundedRectangle(cornerRadius: short * (0.5 - 0.08 * stretch), style: .continuous).path(in: r)
    }

    func inset(by amount: CGFloat) -> PieceSquircle {
        PieceSquircle(insetAmount: insetAmount + amount)
    }
}

/// A label that changes letter by letter: letters both strings share hold still, the rest blur out and the new ones
/// blur in a few milliseconds apart. Under Reduce Motion it cross-fades. VoiceOver reads the whole string.
///
/// Only text whose letters stand on their own is cut into letters: Latin, Greek, Cyrillic, CJK, digits and symbols.
/// Those letters are laid out left to right whatever the layout direction, the order they read in, so "1.5×" stays
/// "1.5×" in an Arabic or Hebrew interface instead of coming out backwards. Text in a right-to-left script, or in one
/// whose letters join or reorder (Arabic, Hebrew, Devanagari, Thai and their neighbours), can't be cut apart without
/// breaking it, so it changes as one: the old string blurs out where it stood while the new one blurs in.
private struct PieceMorphText: View {
    var text: String
    var font: Font = .body.weight(.medium)
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        // The morphing label at its full size when it fits. When it doesn't (a long label at an accessibility text
        // size, a narrow screen), the same words wrap onto a second line and shrink a little instead of running past
        // the screen's edge; that one changes as a whole rather than letter by letter. A single word never splits
        // across lines: it stays on one and shrinks further.
        let oneWord = !text.contains(where: \.isWhitespace)
        ViewThatFits(in: .horizontal) {
            morphing.fixedSize()
            Text(text)
                .lineLimit(oneWord ? 1 : 2)
                .multilineTextAlignment(.center)
                .minimumScaleFactor(oneWord ? 0.5 : 0.75)
                .fixedSize(horizontal: false, vertical: true)
                .id(text)
                .transition(transition(0, scale: 0.9))
        }
        .font(font)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(text)
    }

    @ViewBuilder private var morphing: some View {
        if Self.splits(text) {
            let glyphs = Array(text)
            HStack(spacing: 0) {
                ForEach(glyphs.indices, id: \.self) { i in
                    Text(String(glyphs[i]))
                        .id("\(i)\(glyphs[i])")
                        .transition(transition(i, scale: 0.6))
                }
            }
            // The letters' reading order, not the layout's: an HStack lays its children out backwards under a
            // right-to-left layout.
            .environment(\.layoutDirection, .leftToRight)
        } else {
            ZStack(alignment: .leading) {
                Text(text)
                    .id(text)
                    .transition(transition(0, scale: 0.9))
            }
        }
    }

    private func transition(_ i: Int, scale: CGFloat) -> AnyTransition {
        guard !reduceMotion else { return .opacity }
        return AnyTransition(.blurReplace(.downUp)).combined(with: .scale(scale: scale, anchor: .bottom))
            .animation(.spring(duration: 0.42, bounce: 0.3).delay(Double(i) * 0.022))
    }

    /// Whether `text` can be cut into letters that each read left to right on their own: no right-to-left script, no
    /// script that joins or reorders its letters, and no bidirectional control characters.
    private static func splits(_ text: String) -> Bool {
        !text.unicodeScalars.contains { scalar in
            switch scalar.value {
            case 0x0590...0x08FF, // Hebrew, Arabic, Syriac, Thaana, NKo, Samaritan, Mandaic
                 0x0900...0x0DFF, // Devanagari to Sinhala
                 0x0E00...0x0FFF, // Thai, Lao, Tibetan
                 0x1000...0x109F, // Myanmar
                 0x1780...0x17FF, // Khmer
                 0xA8E0...0xA8FF, // Devanagari Extended
                 0xFB1D...0xFDFF, // Hebrew and Arabic presentation forms
                 0xFE70...0xFEFF, // Arabic presentation forms B
                 0x200E...0x200F, 0x202A...0x202E, 0x2066...0x2069, // bidirectional marks, embeddings and isolates
                 0x10800...0x10FFF, // historic right-to-left scripts
                 0x1E800...0x1EFFF: // Adlam and other right-to-left scripts
                return true
            default:
                return false
            }
        }
    }
}

// swiftpieces-liquid: end
