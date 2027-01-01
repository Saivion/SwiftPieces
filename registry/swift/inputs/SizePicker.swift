// swiftpieces:
// title: Size Picker
// description: "A glass row of sizes with a brighter glass lens that flows to the one you tap, its leading edge reaching the new size first. Sold out sizes are struck through and shake when tapped, and a short note under the row says what is left: in stock, only two left, or that a size is sold out. For clothes, shoes, cup sizes and plan tiers. VoiceOver reads each size with its note, and sold out sizes as dimmed."
// category: inputs
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-11-08"
// tags: [size, picker, shop, stock, selection, glass, haptics]

import SwiftUI

/// Colors for `SizePicker`. `.standard` is the house palette.
public struct SizePickerStyle: Sendable {
    /// The pill on the chosen size: a brighter glass lens by default.
    public var accent: Color
    /// The chosen size's label: the accent red by default.
    public var onAccent: Color
    /// Available sizes.
    public var label: Color
    /// Sold out sizes and their strike.
    public var unavailable: Color
    /// The note under the row.
    public var note: Color

    public init(
        accent: Color = SizePickerStyle.adaptive(light: 0xFFFFFF, dark: 0x3A3A3C),
        onAccent: Color = Color(red: 1, green: 0, blue: 0),
        label: Color = SizePickerStyle.adaptive(light: 0x0A0A0A, dark: 0xFAFAFA),
        unavailable: Color = SizePickerStyle.adaptive(light: 0xA8A8A8, dark: 0x5E5E5E),
        note: Color = SizePickerStyle.adaptive(light: 0x404040, dark: 0xA6A49F)
    ) {
        self.accent = accent
        self.onAccent = onAccent
        self.label = label
        self.unavailable = unavailable
        self.note = note
    }

    public static let standard = SizePickerStyle()

    /// A color that follows the appearance, from two 0xRRGGBB values.
    public static func adaptive(light: UInt32, dark: UInt32) -> Color {
        Color(UIColor { @Sendable traits in
            let hex = traits.userInterfaceStyle == .dark ? dark : light
            return UIColor(red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
        })
    }
}

/// A glass row of sizes with a flowing selection pill and a stock note.
///
/// - Parameters:
///   - selection: The chosen size.
///   - sizes: The sizes, in order.
///   - unavailable: Sizes that are sold out. They can't be chosen; tapping one shakes the row and says so.
///   - style: Colors. Defaults to the house palette, adapting to light and dark.
///   - note: The line under the row for a chosen size, such as "Only 2 left". Return `nil` for "In stock".
public struct SizePicker: View {
    public typealias Style = SizePickerStyle

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.isEnabled) private var isEnabled
    @ScaledMetric(relativeTo: .subheadline) private var cell: CGFloat = 44
    @Binding private var selection: String
    @State private var lower: CGFloat
    @State private var upper: CGFloat
    /// A sold out size the person just tapped: the note says so until the next pick.
    @State private var refused: String?
    @State private var shakes = 0
    @State private var picks = 0

    private let sizes: [String]
    private let unavailable: Set<String>
    private let style: Style
    private let note: (String) -> String?
    private let gap: CGFloat = 4
    private let inset: CGFloat = 5

    public init(selection: Binding<String>, sizes: [String], unavailable: Set<String> = [], style: Style = .standard, note: @escaping (String) -> String? = { _ in nil }) {
        self._selection = selection
        self.sizes = sizes
        self.unavailable = unavailable
        self.style = style
        self.note = note
        let index = CGFloat(sizes.firstIndex(of: selection.wrappedValue) ?? 0)
        self._lower = State(initialValue: index)
        self._upper = State(initialValue: index + 1)
    }

    private var noteText: String {
        if let refused { return "\(refused) is sold out" }
        return note(selection) ?? "In stock"
    }

    public var body: some View {
        let motion = PieceMotion(reduceMotion: reduceMotion)
        VStack(alignment: .leading, spacing: 10) {
            ViewThatFits(in: .horizontal) {
                row
                ScrollView(.horizontal, showsIndicators: false) { row }
            }
            .pieceShake(trigger: shakes)
            Text(noteText)
                .font(.footnote)
                .foregroundStyle(style.note)
                .id(noteText)
                .transition(motion.swap)
                .animation(motion.value, value: noteText)
                .accessibilityAddTraits(.updatesFrequently)
        }
        .fontWeight(.medium)
        .opacity(isEnabled ? 1 : 0.45)
        .sensoryFeedback(.selection, trigger: picks)
        .sensoryFeedback(.error, trigger: shakes)
        .onChange(of: selection) { _, new in
            guard let index = sizes.firstIndex(of: new) else { return }
            flow(to: index)
        }
    }

    private var row: some View {
        HStack(spacing: gap) {
            ForEach(sizes, id: \.self) { size in
                Button { pick(size) } label: { label(size) }
                    .buttonStyle(PiecePressStyle(depth: 2))
                    .accessibilityLabel(size)
                    .accessibilityValue(unavailable.contains(size) ? "Sold out" : (size == selection ? noteText : ""))
                    .accessibilityAddTraits(size == selection ? .isSelected : [])
            }
        }
        .background(alignment: .leading) { pill }
        .padding(inset)
        .background { PieceLiquidGroup { Color.clear.pieceLiquid(RoundedRectangle(cornerRadius: (cell + inset * 2) * 0.42, style: .continuous), interactive: false) } }
    }

    private func label(_ size: String) -> some View {
        let out = unavailable.contains(size), chosen = size == selection
        return Text(size)
            .font(.subheadline)
            .lineLimit(1)
            .minimumScaleFactor(0.7)
            .foregroundStyle(chosen ? style.onAccent : out ? style.unavailable : style.label)
            .fontWeight(chosen ? Font.Weight.medium : .regular)
            .animation(.easeOut(duration: 0.2), value: chosen)
            .frame(width: cell, height: cell)
            .overlay {
                if out {
                    Capsule()
                        .fill(style.unavailable)
                        .frame(width: cell * 0.62, height: 1.5)
                        .rotationEffect(.degrees(-35))
                }
            }
            .contentShape(.rect)
    }

    /// The pill, between its two edges. Stretched across two sizes it is wide; at rest it covers one.
    private var pill: some View {
        let pitch = cell + gap
        return SizePickerEdge(value: lower) { lower in
            SizePickerEdge(value: upper) { upper in
                RoundedRectangle(cornerRadius: cell * 0.42, style: .continuous)
                    .fill(style.accent)
                    .overlay {
                        RoundedRectangle(cornerRadius: cell * 0.42, style: .continuous)
                            .strokeBorder(Color.primary.opacity(0.08), lineWidth: 0.5)
                    }
                    .shadow(color: .black.opacity(0.08), radius: 6, y: 2)
                    .frame(width: max((upper - lower) * pitch - gap, cell * 0.6), height: cell)
                    .offset(x: lower * pitch)
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    // MARK: Selection

    private func pick(_ size: String) {
        if unavailable.contains(size) {
            refused = size
            shakes += 1
            return
        }
        refused = nil
        guard size != selection else { return }
        picks += 1
        selection = size
    }

    /// The edge facing the new size leads on the tight spring and the far edge follows on the responsive one, so the
    /// pill reaches across and gathers in. Under Reduce Motion both share one short spring.
    private func flow(to index: Int) {
        let newLower = CGFloat(index), newUpper = newLower + 1
        guard !reduceMotion else {
            withAnimation(PieceMotion(reduceMotion: true).snap) {
                lower = newLower
                upper = newUpper
            }
            return
        }
        let forward = newLower > lower
        withAnimation(.spring(forward ? PieceMotion.tight : PieceMotion.responsive)) { upper = newUpper }
        withAnimation(.spring(forward ? PieceMotion.responsive : PieceMotion.tight)) { lower = newLower }
    }
}

/// One edge of the pill, animated on its own: two nested give the two edges separate springs.
private struct SizePickerEdge<Content: View>: View, Animatable {
    var value: CGFloat
    @ViewBuilder let content: (CGFloat) -> Content

    nonisolated var animatableData: CGFloat {
        get { value }
        set { value = newValue }
    }

    var body: some View { content(value) }
}

// MARK: - Example

/// A shirt's sizes, with two sold out and one running low.
private struct SizePickerExample: View {
    @State private var size = "M"

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                HStack(spacing: 4) {
                    Text("Size").foregroundStyle(.secondary)
                    Text(size)
                }
                Spacer()
                Text("Size guide").foregroundStyle(.tertiary)
            }
            .font(.subheadline.weight(.medium))
            SizePicker(selection: $size, sizes: ["XS", "S", "M", "L", "XL", "XXL"], unavailable: ["XS", "XXL"]) { size in
                if size == "L" { return "Only 2 left" }
                if size == "S" { return "Runs small, try a size up" }
                return nil
            }
        }
        .frame(width: 320)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(SizePickerStyle.adaptive(light: 0xF5F5F5, dark: 0x121212))
    }
}

#Preview("Light") {
    SizePickerExample()
}

#Preview("Dark") {
    SizePickerExample()
        .preferredColorScheme(.dark)
}

// MARK: - Piece motion
//
// The SwiftPieces motion language: shared spring tokens and gesture physics, with the same values in every
// piece. Each piece carries a copy of only the parts it uses, so this file stands alone. Generated from
// registry/foundation/PieceMotion.swift in the SwiftPieces repo; edit it there, not here.
// swiftpieces-motion: 1.1.0 (core, pressMath, press, pressStyle, shake)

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

/// A short decaying side-to-side shake for refused input, each time `trigger` changes. Under Reduce Motion it stays
/// still (same view, no identity change): pair it with a color or message change and the error haptic.
private struct PieceShake: ViewModifier {
    let trigger: AnyHashable
    var distance: CGFloat = 8
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        let distance = reduceMotion ? 0 : distance
        content.keyframeAnimator(initialValue: CGFloat(0), trigger: trigger) { view, x in
            view.offset(x: x)
        } keyframes: { _ in
            KeyframeTrack {
                CubicKeyframe(-distance, duration: 0.06)
                CubicKeyframe(distance * 0.75, duration: 0.07)
                CubicKeyframe(-distance * 0.5, duration: 0.07)
                CubicKeyframe(distance * 0.25, duration: 0.06)
                SpringKeyframe(0, duration: 0.12, spring: Spring(duration: 0.18, bounce: 0))
            }
        }
    }
}

private extension View {
    /// Shakes this view side to side once each time `trigger` changes, for input that was refused.
    func pieceShake(trigger: some Hashable & Sendable, distance: CGFloat = 8) -> some View {
        modifier(PieceShake(trigger: AnyHashable(trigger), distance: distance))
    }
}

// swiftpieces-motion: end

// MARK: - Piece liquid
//
// The SwiftPieces liquid glass language: glass shapes that merge through a neck, bubbles that bud out of
// and melt back into each other, and the frosted fallback before iOS 26. Each piece carries a copy of only
// the parts it uses, so this file stands alone. Generated from registry/foundation/PieceLiquid.swift in the
// SwiftPieces repo; edit it there, not here. The rules are in LIQUID_GLASS.md.
// swiftpieces-liquid: 1.9.0 (liquid)

/// The liquid glass language: one merge distance, two rest gaps, and the springs a bubble leaves and comes home on.
///
/// Glass shapes inside one `PieceLiquidGroup` melt into each other through a neck when they come within `merge`
/// points. Parts of one control rest `joined`, inside that distance, so the neck holds; separate actions rest
/// `apart`, outside it, so they only goo while one buds out of, or melts back into, another.
private enum PieceLiquid {
    /// Glass shapes closer than this share a neck.
    static let merge: CGFloat = 20
    /// The gap between parts of one control (a stepper's buttons, a progress pill and its stop): the neck holds,
    /// short and smooth, about two thirds of the shapes' height at its waist. Joined parts read best at one height.
    static let joined: CGFloat = 4
    /// The gap between separate actions (menu items, confirm and cancel, chips): they rest as their own bubbles.
    static let apart: CGFloat = 26
    /// How far a bubble shrinks while it is home inside its parent.
    static let homeScale: CGFloat = 0.72

    /// A bubble leaving its parent: slow enough that the neck's stretch and snap read.
    static func split(reduceMotion: Bool) -> Animation {
        reduceMotion ? .easeOut(duration: 0.2) : .spring(duration: 0.62, bounce: 0.22)
    }

    /// A bubble going home. No bounce: a bounce would carry it out through the far side of its parent.
    static func home(reduceMotion: Bool) -> Animation {
        reduceMotion ? .easeIn(duration: 0.18) : .spring(duration: 0.5, bounce: 0)
    }
}

/// A group of glass shapes that merge into one liquid surface. On iOS 26 it is a `GlassEffectContainer`; before
/// that, and under Reduce Transparency, the shapes draw on their own and simply don't merge. `lift` adds the soft
/// shadow liquid glass floats on in light mode.
private struct PieceLiquidGroup<Content: View>: View {
    var spacing: CGFloat = PieceLiquid.merge
    var lift = true
    @ViewBuilder var content: Content
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        // The one soft shadow (Clear glass). Only on iOS 26 glass: before that each shape draws its own, so the
        // group adds none and shadows never stack.
        container
            .shadow(color: .black.opacity(lift && glassed && colorScheme == .light ? 0.08 : 0), radius: 14, y: 8)
    }

    private var glassed: Bool {
        #if compiler(>=6.2)
        if #available(iOS 26, *), !reduceTransparency { return true }
        #endif
        return false
    }

    @ViewBuilder private var container: some View {
        #if compiler(>=6.2)
        if #available(iOS 26, *), !reduceTransparency {
            GlassEffectContainer(spacing: spacing) { content }
        } else {
            content
        }
        #else
        content
        #endif
    }
}

/// One liquid glass shape: Liquid Glass on iOS 26, carrying `tint` as a solid colour and swelling under a press when
/// `interactive`; before that a clear glass fill (white in light, graphite in dark) over a Material, a 0.5 pt
/// hairline and one soft shadow; a solid fill under Reduce Transparency.
///
/// The tint is painted inside clear glass rather than tinting the glass. Tinted glass in a group bleeds its colour
/// through every neck as a smear, so a red button would glow into the white pill it is joined to; painted inside,
/// the colour stays crisp to the shape's edge, the necks between shapes are clear glass, and a tint change animates
/// like any colour (tinted glass snaps).
private struct PieceLiquidSurface<S: Shape>: ViewModifier {
    var shape: S
    var tint: Color?
    var interactive: Bool
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.pieceLiquidScale) private var scale

    func body(content: Content) -> some View {
        #if compiler(>=6.2)
        if #available(iOS 26, *), !reduceTransparency {
            // Scaled as two parts, content and outline, about the same centre. A scaleEffect on a glass view inside a
            // GlassEffectContainer shrinks the glass but leaves what it carries full size, pinned to its corner.
            content
                .background { shape.fill(tint ?? .clear) }
                .scaleEffect(scale)
                .glassEffect(glass, in: shape.scale(scale))
        } else {
            fallback(content).scaleEffect(scale)
        }
        #else
        fallback(content).scaleEffect(scale)
        #endif
    }

    #if compiler(>=6.2)
    @available(iOS 26, *)
    private var glass: Glass {
        interactive ? Glass.regular.interactive() : .regular
    }
    #endif

    private func fallback(_ content: Content) -> some View {
        let dark = colorScheme == .dark
        return content
            .background {
                if reduceTransparency {
                    shape.fill(tint ?? (dark ? Color(white: 0.16) : Color.white))
                } else {
                    ZStack {
                        shape.fill(.regularMaterial)
                        shape.fill(dark ? Color(white: 0.16).opacity(0.9) : Color.white.opacity(0.9))
                        if let tint { shape.fill(tint) }
                    }
                }
            }
            .overlay { shape.stroke(dark ? Color.white.opacity(0.1) : Color.black.opacity(0.1), lineWidth: 0.5) }
            .shadow(color: .black.opacity(dark ? 0.4 : 0.08), radius: 14, y: 8)
    }
}

private struct PieceLiquidScaleKey: EnvironmentKey {
    static let defaultValue: CGFloat = 1
}

private extension EnvironmentValues {
    /// How much the liquid shapes below are scaled, about their own centres. Nested scales multiply.
    var pieceLiquidScale: CGFloat {
        get { self[PieceLiquidScaleKey.self] }
        set { self[PieceLiquidScaleKey.self] = newValue }
    }
}

private extension View {
    /// Draws this view on a liquid glass `shape`. Put it inside a `PieceLiquidGroup` so it can merge with its neighbours.
    func pieceLiquid<S: Shape>(_ shape: S, tint: Color? = nil, interactive: Bool = true) -> some View {
        modifier(PieceLiquidSurface(shape: shape, tint: tint, interactive: interactive))
    }

    /// Scales the liquid glass shapes in this view, content and outline together, about their own centres. Use it
    /// instead of `scaleEffect` on a glass view (a press, a lift, a swell): inside a group a plain `scaleEffect` shrinks
    /// the glass but leaves its content full size and off centre. Animates like any other value.
    func pieceLiquidScale(_ scale: CGFloat) -> some View {
        transformEnvironment(\.pieceLiquidScale) { $0 *= scale }
    }
}

// swiftpieces-liquid: end
