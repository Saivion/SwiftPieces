// swiftpieces:
// title: Pull to Search
// description: "Search that hides until you want it. Pull a list down and a drop of liquid glass forms at its top edge, swelling and stretching with your finger; past the line it ticks, and when you let go it becomes the search field, keyboard up. Typing filters through your binding, and Cancel drains the field back into the edge. VoiceOver gets a Search action."
// category: lists
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-12-08"
// tags: [search, pull, list, scroll, field, filter, liquid, glass, drop, gesture]

import SwiftUI
import UIKit

/// Text and colors of a `PullToSearch`. `.standard` is the house palette.
public struct PullToSearchStyle: Sendable {
    /// The field's placeholder.
    public var prompt: String
    /// The button that closes the field.
    public var cancel: String
    /// How far to pull, in points, before letting go opens search.
    public var threshold: CGFloat
    /// Text and glyphs on the glass.
    public var label: Color
    /// The placeholder and the magnifier.
    public var secondary: Color
    /// Cancel.
    public var accent: Color
    /// The text caret: the accent red by default.
    public var caret: Color

    /// Pass only what you want to change; `nil` keeps the house value.
    public init(prompt: String = "Search", cancel: String = "Cancel", threshold: CGFloat = 72, label: Color? = nil, secondary: Color? = nil, accent: Color? = nil, caret: Color? = nil) {
        self.prompt = prompt
        self.cancel = cancel
        self.threshold = threshold
        self.label = label ?? pullToSearchColor(light: 0x0A0A0A, dark: 0xFAFAFA)
        self.secondary = secondary ?? pullToSearchColor(light: 0x404040, dark: 0xA6A49F)
        self.accent = accent ?? Color.primary
        self.caret = caret ?? Color(red: 1, green: 0, blue: 0)
    }

    public static let standard = PullToSearchStyle()
}

/// A scrolling list with a search field that is pulled out of its top edge.
///
/// ```swift
/// @State private var query = ""
///
/// PullToSearch(text: $query) {
///     LazyVStack {
///         ForEach(lists.filter { query.isEmpty || $0.name.localizedCaseInsensitiveContains(query) }) { list in
///             ListRow(list)
///         }
///     }
/// }
/// ```
///
/// - Parameters:
///   - text: Two-way search text. Filter your rows with it. Cancel clears it.
///   - isSearching: Optional two-way flag, to open or close search from your code (a toolbar button, a shortcut).
///   - style: Prompt, threshold and colors. Defaults to the SwiftPieces house palette, adapting to light and dark.
///   - content: The list's rows. They scroll inside the piece.
public struct PullToSearch<Content: View>: View {
    public typealias Style = PullToSearchStyle

    @Binding private var text: String
    private let searchingBinding: Binding<Bool>?
    private let style: Style
    private let content: Content

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @FocusState private var focused: Bool
    @State private var ownSearching = false
    /// How far the list is pulled past its top, in points. Zero when resting or scrolled.
    @State private var pull: CGFloat = 0
    /// Set once the pull passes the threshold; letting go then opens search.
    @State private var armed = false

    public init(text: Binding<String>, isSearching: Binding<Bool>? = nil, style: Style = .standard, @ViewBuilder content: () -> Content) {
        _text = text
        self.searchingBinding = isSearching
        self.style = style
        self.content = content()
    }

    private var searching: Bool { searchingBinding?.wrappedValue ?? ownSearching }
    private var motion: PieceMotion { PieceMotion(reduceMotion: reduceMotion) }
    private let fieldHeight: CGFloat = 46

    private func setSearching(_ value: Bool) {
        withAnimation(value ? PieceLiquid.split(reduceMotion: reduceMotion) : PieceLiquid.home(reduceMotion: reduceMotion)) {
            if let searchingBinding { searchingBinding.wrappedValue = value } else { ownSearching = value }
        }
        if value {
            focused = true
        } else {
            focused = false
            text = ""
        }
    }

    private func track(_ offset: CGFloat) {
        let next = searching ? 0 : max(0, offset)
        pull = next
        if next >= style.threshold, !armed { armed = true }
        // The finger let go and the list sprang back: open on the way down if the pull passed the line.
        if armed, next < style.threshold * 0.35 {
            armed = false
            setSearching(true)
        }
    }

    public var body: some View {
        GeometryReader { proxy in
            ZStack(alignment: .top) {
                ScrollView {
                    VStack(spacing: 0) {
                        // Reads the pull: this marker's top in the scroll view's space is how far the list is pulled.
                        GeometryReader { marker in
                            let offset = marker.frame(in: .named("pullToSearch")).minY
                            Color.clear.onChange(of: offset) { _, offset in track(offset) }
                        }
                        .frame(height: 0)
                        Color.clear.frame(height: searching ? fieldHeight + 16 : 0)
                        content
                    }
                }
                .coordinateSpace(.named("pullToSearch"))

                PieceLiquidGroup(spacing: PieceLiquid.merge) {
                    glass(width: proxy.size.width)
                }
                .padding(.top, searching ? 8 : 0)
            }
        }
        .fontWeight(.medium)
        .sensoryFeedback(.impact(weight: .light), trigger: armed) { _, now in now }
        .accessibilityAction(named: style.prompt) { setSearching(true) }
    }

    /// The drop while pulling, and the field once searching: one glass shape whose frame springs between them.
    @ViewBuilder private func glass(width: CGFloat) -> some View {
        let progress = min(1, pull / style.threshold)
        let diameter = 10 + 34 * progress
        // The drop hangs from the edge and stretches with the pull, rounder again once it is armed.
        let stretch: CGFloat = reduceMotion ? 1 : 1 + 0.45 * sin(progress * .pi * 0.9)
        let dropHeight = diameter * stretch
        let fieldWidth = max(0, width - 32)
        HStack(spacing: 8) {
            Image(systemName: "magnifyingglass")
                .foregroundStyle(style.secondary)
            TextField(style.prompt, text: $text)
                .focused($focused)
                .submitLabel(.search)
                .tint(style.caret)
                .foregroundStyle(style.label)
            Button(style.cancel) { setSearching(false) }
                .foregroundStyle(style.accent)
                .buttonStyle(.plain)
        }
        .font(.system(size: 16, weight: .medium))
        .padding(.horizontal, 16)
        .opacity(searching ? 1 : 0)
        .blur(radius: searching ? 0 : 6)
        .animation(searching ? .easeOut(duration: 0.3).delay(0.15) : .easeOut(duration: 0.12), value: searching)
        .frame(width: searching ? fieldWidth : diameter, height: searching ? fieldHeight : dropHeight)
        .pieceLiquid(Capsule())
        .offset(y: searching ? 0 : pull * 0.2 - (pull == 0 ? diameter : 0))
        .opacity(searching || pull > 2 ? 1 : 0)
        .allowsHitTesting(searching)
        .accessibilityHidden(!searching)
    }
}

/// A house-palette colour that follows the interface style.
private func pullToSearchColor(light: UInt32, dark: UInt32) -> Color {
    Color(uiColor: UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: - Example

/// A few lists to pull down on and search through.
private struct PullToSearchExample: View {
    @State private var query = ""
    private struct Row: Identifiable {
        var name: String
        var count: Int
        var color: UInt32
        var dark: UInt32
        var id: String { name }
    }

    private let lists: [Row] = [
        // List dots in the subtle palette: pastels in light, deep muted tones in dark.
        Row(name: "Groceries", count: 12, color: 0xFFD9DC, dark: 0x4A2326), Row(name: "Side projects", count: 7, color: 0xD8E4F3, dark: 0x26303D),
        Row(name: "Trip to Lisbon", count: 4, color: 0xF4EAD2, dark: 0x3D3625), Row(name: "Reading list", count: 9, color: 0xD3EFE8, dark: 0x213A35),
        Row(name: "Workouts", count: 3, color: 0xEAD8F4, dark: 0x362A3E), Row(name: "Recipes", count: 21, color: 0xF9DFCF, dark: 0x3F2D24),
        Row(name: "Errands", count: 5, color: 0xFFD9DC, dark: 0x4A2326),
    ]

    var body: some View {
        PullToSearch(text: $query, style: .init(prompt: "Search lists")) {
            VStack(alignment: .leading, spacing: 0) {
                Text("Lists")
                    .font(.largeTitle)
                    .padding(.bottom, 12)
                let shown = lists.filter { query.isEmpty || $0.name.localizedCaseInsensitiveContains(query) }
                ForEach(shown) { list in
                    HStack(spacing: 12) {
                        Circle()
                            .fill(pullToSearchColor(light: list.color, dark: list.dark))
                            .frame(width: 10, height: 10)
                        Text(list.name)
                        Spacer()
                        Text("\(list.count)")
                            .foregroundStyle(.secondary)
                    }
                    .padding(.vertical, 14)
                    .overlay(alignment: .bottom) { Divider() }
                }
            }
            .padding(.horizontal, 20)
            .animation(.snappy, value: query)
        }
        .background(pullToSearchColor(light: 0xF5F5F5, dark: 0x121212))
    }
}

#Preview("Light") {
    PullToSearchExample()
}

#Preview("Dark") {
    PullToSearchExample()
        .preferredColorScheme(.dark)
}

// MARK: - Piece motion
//
// The SwiftPieces motion language: shared spring tokens and gesture physics, with the same values in every
// piece. Each piece carries a copy of only the parts it uses, so this file stands alone. Generated from
// registry/foundation/PieceMotion.swift in the SwiftPieces repo; edit it there, not here.
// swiftpieces-motion: 1.1.0 (core)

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
