// swiftpieces:
// title: Touch Grid
// description: A Canvas dot grid that swells and warms into the brand red or another house block under the finger, springs back on release, and sends one dissipating ripple out from a tap. Content only, so it carries no glass.
// category: backgrounds
// minIOSVersion: "17.0"
// version: "2.2.0"
// tags: [background, grid, interactive, canvas, haptics, palette]

import SwiftUI

/// Interactive dot grid. Resting dots are a tonal ramp on `Style.dot` (`.primary` by default, so both color schemes work);
/// under the finger they swell and take on `Style.highlight`, a solid house block. It is a surface for content and glass
/// controls to sit on, so it draws no glass and no text of its own.
///
/// - Parameters:
///   - spacing: Distance between dots.
///   - dotSize: Resting dot diameter.
///   - radius: Influence radius of the touch.
///   - baseOpacity: Opacity of resting dots on `.primary`.
///   - ripples: Whether a tap emits a ripple ring. Under Reduce Motion a tap blooms in place instead of sending a ring out.
///   - probe: Optional programmatic touch point for previews and onboarding hints. Setting it back to `nil` triggers the release spring; a probe held under 0.3 s emits a ripple like a tap.
///   - style: Resting dot color and the block color dots take on under the finger. `.standard` (default) warms into Foundation Light blush, `#FFC1D6`, and only the dots right under the finger reach the accent red; `.sky`, `.lilac`, `.sage` and `.butter` warm into the other soft shader tones; `.mono` keeps the original single-tone ramp.
public struct TouchGrid: View {
    /// Dot colors.
    public struct Style: Sendable {
        /// Resting dot color; `baseOpacity` is applied on top.
        public var dot: Color
        /// Color the dots blend into as they lift under the finger and in ripples.
        public var highlight: Color
        /// Optional color only the highest dots reach, right under the finger: it comes in with the cube of the lift,
        /// so the field stays `highlight` and only its peak warms. `nil` keeps every lifted dot `highlight`.
        public var peak: Color?

        public init(dot: Color = .primary, highlight: Color, peak: Color? = nil) {
            self.dot = dot
            self.highlight = highlight
            self.peak = peak
        }

        /// Blush, `#FFC1D6`, under the finger (the Foundation Light shader's soft pink), and only the dots right under
        /// it reach the accent red, `#FF0000`.
        public static let standard = Style(highlight: touchGridColor(0xFFC1D6), peak: touchGridColor(0xFF0000))
        /// Mist, `#D8E4F3`, under the finger.
        public static let sky = Style(highlight: touchGridColor(0xD8E4F3))
        /// Lilac, `#D4A0E6`, under the finger.
        public static let lilac = Style(highlight: touchGridColor(0xD4A0E6))
        /// Teal, `#C4F6EE`, under the finger.
        public static let sage = Style(highlight: touchGridColor(0xC4F6EE))
        /// Cream, `#F4EAD2`, under the finger.
        public static let butter = Style(highlight: touchGridColor(0xF4EAD2))
        /// The single-tone ramp on `.primary`.
        public static let mono = Style(highlight: .primary)
    }

    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    @State private var touch: CGPoint? = nil
    @State private var touchStart: Date? = nil
    @State private var releases: [Release] = []
    @State private var ripples: [Ripple] = []
    @State private var cell = -1
    @State private var lastTick = Date.distantPast
    @State private var settleToken = 0
    @GestureState private var touching = false     // resets when the system cancels a touch, which skips onEnded

    private let spacing: CGFloat
    private let dotSize: CGFloat
    private let radius: CGFloat
    private let baseOpacity: Double
    private let ripplesEnabled: Bool
    private let probe: CGPoint?
    private let style: Style

    /// A tap's ring, or under Reduce Motion its in-place bloom.
    private struct Ripple: Identifiable { let id = UUID(); let center: CGPoint; let date: Date; let bloom: Bool }

    private let rippleDuration: TimeInterval = 1.1
    private let bloomDuration: TimeInterval = 0.45

    public init(
        spacing: CGFloat = 24,
        dotSize: CGFloat = 3,
        radius: CGFloat = 120,
        baseOpacity: Double = 0.18,
        ripples: Bool = true,
        probe: CGPoint? = nil,
        style: Style = .standard
    ) {
        self.style = style
        self.spacing = spacing
        self.dotSize = dotSize
        self.radius = radius
        self.baseOpacity = baseOpacity
        self.ripplesEnabled = ripples
        self.probe = probe
    }

    private var active: Bool { touch != nil || !releases.isEmpty || !ripples.isEmpty }

    public var body: some View {
        TimelineView(.animation(paused: !active)) { context in
            let now = context.date
            Canvas(rendersAsynchronously: true) { graphics, size in
                draw(in: &graphics, size: size, now: now)
            }
        }
        .contentShape(Rectangle())
        .gesture(drag)
        .sensoryFeedback(.selection, trigger: cell) { old, new in old >= 0 && new >= 0 }
        .onChange(of: probe) { _, point in
            // A probe held under 0.3 s counts as a tap, mirroring the finger rule.
            if let point { press(at: point) } else if touch != nil { lift(tapped: touchStart.map { Date().timeIntervalSince($0) < 0.3 } ?? false) }
        }
        .onAppear { if let probe { press(at: probe) } }
        // A touch the system cancelled (a scroll took over, an alert) never ran onEnded, so let go here. After a normal
        // lift onEnded has already cleared the touch, so this does nothing.
        .onChange(of: touching) { _, isTouching in
            if !isTouching, touch != nil { lift(tapped: false) }
        }
        // Once the last spring and ripple have played out, clear them so the timeline can pause. Every release settles
        // well inside a ripple's run.
        .task(id: settleToken) {
            try? await Task.sleep(for: .seconds(rippleDuration + 0.1))
            guard !Task.isCancelled else { return }
            releases.removeAll()
            ripples.removeAll()
        }
        .accessibilityHidden(true)
    }

    // MARK: Input

    private var drag: some Gesture {
        DragGesture(minimumDistance: 0)
            .updating($touching) { _, touching, _ in touching = true }
            .onChanged { value in
                // The field sits on the finger at every frame; only its strength eases in.
                press(at: value.location)
                // Low-rate tick when the finger crosses into another grid cell, at most about eight a second: it is a
                // texture, not a ruler.
                let index = Int(value.location.x / spacing) + Int(value.location.y / spacing) * 4096
                if index != cell, Date().timeIntervalSince(lastTick) > 0.12 {
                    cell = index
                    lastTick = Date()
                }
            }
            .onEnded { value in
                let moved = hypot(value.translation.width, value.translation.height)
                let held = touchStart.map { Date().timeIntervalSince($0) } ?? 0
                lift(tapped: moved < 8 && held < 0.3, velocity: value.velocity)
            }
    }

    /// Moves the finger's field. A field still springing back from an earlier lift keeps playing out where it was,
    /// so a quick second touch never makes it jump.
    private func press(at point: CGPoint) {
        if touch == nil { touchStart = Date() }
        touch = point
    }

    /// Lets go: the field springs back from the strength it had reached and coasts on along `velocity` (pt/s).
    /// Probe releases pass none.
    private func lift(tapped: Bool, velocity: CGSize = .zero) {
        guard let point = touch else { return }
        let now = Date()
        let swell = Self.swell(after: touchStart.map { now.timeIntervalSince($0) } ?? 1)
        // Spent fields go, and at most four play out at once; the oldest has all but settled by then.
        releases.removeAll { now.timeIntervalSince($0.date) >= $0.duration }
        releases.append(Release(
            point: point, date: now, from: swell.level, speed: swell.speed,
            drift: reduceMotion ? .zero : coast(velocity),
            // The expressive tier, dipping below rest into the -0.12 clamp: the grid is decoration with nothing to read,
            // so it springs back with the give it had before. Under Reduce Motion a short settle, with no dip.
            spring: reduceMotion ? Spring(duration: 0.25, bounce: 0) : PieceMotion.expressive
        ))
        if releases.count > 4 { releases.removeFirst() }
        if tapped, ripplesEnabled {
            // Under Reduce Motion a tap blooms in place instead of sending a ring across the grid.
            ripples.append(Ripple(center: point, date: now, bloom: reduceMotion))
            if ripples.count > 3 { ripples.removeFirst() }
        }
        touch = nil
        touchStart = nil
        cell = -1
        settleToken += 1
    }

    /// How far a lifted field coasts: the finger's projected travel, eased toward half the radius, so a flick leaves
    /// a short wake and the effect stays near where the finger was.
    private func coast(_ velocity: CGSize) -> CGSize {
        let rate = Release.coastRate
        let travel = CGSize(
            width: PieceMotion.project(0, velocity: velocity.width, decelerationRate: rate),
            height: PieceMotion.project(0, velocity: velocity.height, decelerationRate: rate)
        )
        let length = hypot(travel.width, travel.height)
        guard length > 0.5 else { return .zero }
        let reach = radius * 0.5
        let scale = reach * CGFloat(tanh(Double(length / reach))) / length
        return CGSize(width: travel.width * scale, height: travel.height * scale)
    }

    // MARK: Drawing

    /// The finger's field swells in on the press spring, about 90% in 90ms with no overshoot, so the dots rise under
    /// the finger instead of appearing at full size. Strength and its rate per second, `t` seconds after touch-down.
    private static func swell(after t: TimeInterval) -> (level: Double, speed: Double) {
        let t = max(t, 0)
        return (PieceMotion.tight.value(target: 1.0, time: t), PieceMotion.tight.velocity(target: 1.0, time: t))
    }

    /// Every field on the grid at `now`: each lifted one springing back as it coasts, and the finger's, swelling in.
    /// They add, like dents in one membrane, and are clamped per dot.
    private func fields(now: Date) -> [(center: CGPoint, strength: CGFloat)] {
        var live: [(center: CGPoint, strength: CGFloat)] = releases.compactMap { release in
            let t = max(now.timeIntervalSince(release.date), 0)
            return t < release.duration ? release.field(at: t) : nil
        }
        if let touch {
            live.append((touch, CGFloat(touchStart.map { Self.swell(after: now.timeIntervalSince($0)).level } ?? 1)))
        }
        return live
    }

    private func draw(in graphics: inout GraphicsContext, size: CGSize, now: Date) {
        let fields = fields(now: now)
        let liveRipples: [(center: CGPoint, progress: CGFloat, bloom: Bool)] = ripples.compactMap { ripple in
            let t = max(now.timeIntervalSince(ripple.date), 0) / (ripple.bloom ? bloomDuration : rippleDuration)
            return t < 1 ? (ripple.center, CGFloat(t), ripple.bloom) : nil
        }
        let rippleReach = radius * 2.4
        let bloomReach = radius * 1.6
        let cols = Int(size.width / spacing) + 1
        let rows = Int(size.height / spacing) + 1

        for row in 0..<rows {
            for col in 0..<cols {
                let p = CGPoint(x: CGFloat(col) * spacing + spacing / 2, y: CGFloat(row) * spacing + spacing / 2)
                var lift: CGFloat = 0
                // Color only: a bloom warms the dots without moving them.
                var glow: CGFloat = 0

                for field in fields {
                    let d = hypot(p.x - field.center.x, p.y - field.center.y)
                    let falloff = max(0, 1 - d / radius)
                    lift += falloff * falloff * (3 - 2 * falloff) * field.strength
                }
                for ripple in liveRipples {
                    let d = hypot(p.x - ripple.center.x, p.y - ripple.center.y)
                    if ripple.bloom {
                        // Warms in over the first 75ms, then fades out, all in place.
                        let falloff = max(0, 1 - d / bloomReach)
                        let envelope = min(ripple.progress * 6, 1) * (1 - ripple.progress) * (1 - ripple.progress)
                        glow += falloff * falloff * (3 - 2 * falloff) * envelope * 0.8
                        continue
                    }
                    // Ring front eases outward; the band fades and widens as it travels.
                    let eased = 1 - pow(1 - ripple.progress, 3)
                    let front = eased * rippleReach
                    let band = spacing * (1.2 + eased * 2)
                    let wave = exp(-pow((d - front) / band, 2)) * (1 - ripple.progress)
                    lift += wave * 0.7
                }

                lift = min(max(lift, -0.12), 1)
                let s = dotSize * (1 + lift * 2.2)
                let rise = min(max(lift, 0) + glow, 1)
                let rect = CGRect(x: p.x - s / 2, y: p.y - s / 2, width: s, height: s)
                let dot = Path(ellipseIn: rect)
                // Resting ink fades out as the block color fades in, so a lifted dot reads as solid highlight.
                graphics.fill(dot, with: .color(style.dot.opacity(baseOpacity * (1 - rise))))
                if rise > 0.01 {
                    let alpha = min(1, 0.25 + rise * 0.9)
                    graphics.fill(dot, with: .color(style.highlight.opacity(alpha)))
                    // The peak colour lies over the highlight with the cube of the rise, so only the top of the field warms.
                    if let peak = style.peak {
                        graphics.fill(dot, with: .color(peak.opacity(alpha * rise * rise * rise)))
                    }
                }
            }
        }
    }

    /// A lifted field. It springs back from the strength it had, carrying on a moment if a quick tap was still
    /// swelling, and coasts along the finger's last direction. It runs on the timeline's clock, so it plays out where
    /// it was let go even while a new touch lands.
    private struct Release {
        /// The deceleration `PieceMotion.project` uses for a detent: the coast lands where the projection said.
        static let coastRate: CGFloat = 0.99

        let point: CGPoint
        let date: Date
        let from: Double
        let speed: Double
        let drift: CGSize
        let spring: Spring
        /// Seconds until the field is within half a percent of rest.
        let duration: TimeInterval

        init(point: CGPoint, date: Date, from: Double, speed: Double, drift: CGSize, spring: Spring) {
            self.point = point
            self.date = date
            self.from = from
            // Capped as `PieceMotion` caps a settle, so a quick tap adds give, not a jolt.
            let cap = 2 * Double.pi / spring.duration * 1.5 * from
            self.speed = min(max(speed, -cap), cap)
            self.drift = drift
            self.spring = spring
            duration = from > 0 ? spring.settlingDuration(target: -from, initialVelocity: self.speed, epsilon: 0.005) : 0
        }

        /// Centre and strength `t` seconds after the lift.
        func field(at t: TimeInterval) -> (center: CGPoint, strength: CGFloat) {
            let level = from + spring.value(target: -from, initialVelocity: speed, time: t)
            let coasted = 1 - pow(Self.coastRate, CGFloat(t * 1000))
            return (CGPoint(x: point.x + drift.width * coasted, y: point.y + drift.height * coasted), CGFloat(level))
        }
    }
}

/// A solid sRGB color from a hex value.
private func touchGridColor(_ hex: UInt32) -> Color {
    Color(uiColor: touchGridUIColor(hex))
}

/// A color that resolves to `light` or `dark` with the current appearance.
private func touchGridColor(light: UInt32, dark: UInt32) -> Color {
    let l = touchGridUIColor(light), d = touchGridUIColor(dark)
    return Color(uiColor: UIColor { @Sendable traits in traits.userInterfaceStyle == .dark ? d : l })
}

private func touchGridUIColor(_ hex: UInt32) -> UIColor {
    UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
}

// MARK: - Example

/// The grid, full bleed on the house ground, with nothing on top. Touch it: the dots swell and warm into soft blush under the finger, red only at the peak,
/// spring back on release, and a tap sends one ripple out.
private struct TouchGridExample: View {
    /// A programmatic finger for demos; nil leaves the grid to real touches.
    var probe: CGPoint? = nil

    var body: some View {
        ZStack {
            touchGridColor(light: 0xF5F5F5, dark: 0x121212)
            TouchGrid(spacing: 26, dotSize: 4, radius: 130, probe: probe)
        }
        .ignoresSafeArea()
    }
}

#Preview("Light") {
    TouchGridExample().preferredColorScheme(.light)
}

#Preview("Dark") {
    TouchGridExample().preferredColorScheme(.dark)
}

// MARK: - Piece motion
//
// The SwiftPieces motion language: shared spring tokens and gesture physics, with the same values in every
// piece. Each piece carries a copy of only the parts it uses, so this file stands alone. Generated from
// registry/foundation/PieceMotion.swift in the SwiftPieces repo; edit it there, not here.
// swiftpieces-motion: 1.1.0 (core, momentum)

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
    /// Where a flick at `velocity` (pt/s) coasts to. 0.998 coasts like a scroll view; 0.99 suits detents.
    nonisolated static func project(_ position: CGFloat, velocity: CGFloat, decelerationRate: CGFloat = 0.99) -> CGFloat {
        position + velocity / 1000 * decelerationRate / (1 - decelerationRate)
    }

    /// The candidate closest to `value`.
    nonisolated static func nearest(_ value: CGFloat, in candidates: [CGFloat]) -> CGFloat {
        candidates.min { abs($0 - value) < abs($1 - value) } ?? value
    }

    /// A settle that leaves at the finger's speed (pt/s). One per axis, each on its own `.offset(x:)` / `.offset(y:)`:
    /// a spring takes one velocity. SwiftUI's own velocity carry-over is unreliable; this always carries it.
    func settle(velocity: CGFloat, from current: CGFloat, to target: CGFloat, spring: Spring = PieceMotion.elastic) -> Animation {
        let spring = reduceMotion ? Spring(duration: 0.25, bounce: 0) : spring
        let distance = target - current
        guard abs(distance) >= 1 else { return .spring(spring) }
        // In whole distances per second, capped near the spring's frequency: a hard flick adds give, not a slingshot.
        // At exactly the frequency a critically damped spring cannot pass its target, so Reduce Motion stops there.
        let cap = 2 * Double.pi / spring.duration * (reduceMotion ? 1 : 1.5)
        let relative = min(max(Double(velocity / distance), -cap), cap)
        return .interpolatingSpring(spring, initialVelocity: relative)
    }
}

// swiftpieces-motion: end
