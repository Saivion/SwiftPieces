// swiftpieces:
// title: Inline Add
// description: "A New row for the end of the list you already have. Tap it and it turns into a text field right where it sits, keyboard up. Type, press return, and your new row settles in above it while the field slides down, empty and still focused, ready for the next one. Return on an empty field puts it away. For to-dos, shopping lists, notes and forms."
// category: lists
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-11-30"
// tags: [add, new, create, list, text field, inline, keyboard, glass]

import SwiftUI
import UIKit

/// Colors and shape of an `InlineAddRow`. `.standard` is the house palette.
public struct InlineAddStyle: Sendable {
    /// The plus: the accent red by default.
    public var accent: Color
    /// The prompt while the row is idle.
    public var prompt: Color
    /// The text caret while you type: the accent red by default.
    public var caret: Color
    /// The row's corner radius. Match your rows.
    public var cornerRadius: CGFloat

    /// Pass only what you want to change; `nil` keeps the house value.
    public init(accent: Color? = nil, prompt: Color? = nil, caret: Color? = nil, cornerRadius: CGFloat = 16) {
        self.accent = accent ?? Color(red: 1, green: 0, blue: 0)
        self.prompt = prompt ?? Color.secondary
        self.caret = caret ?? Color(red: 1, green: 0, blue: 0)
        self.cornerRadius = cornerRadius
    }

    public static let standard = InlineAddStyle()
}

/// A New row for the end of a list. Tap it to type a new item in place; return adds it and keeps the field open for
/// the next one. Put it after your `ForEach`.
///
/// ```swift
/// VStack {
///     ForEach(items) { ItemRow($0) }
///     InlineAddRow("New item") { title in
///         items.append(Item(title: title))
///     }
/// }
/// ```
///
/// - Parameters:
///   - prompt: What the idle row says, and the field's placeholder.
///   - style: Colors and corner radius. Defaults to the house values.
///   - add: Adds an item with the typed text, already trimmed and never empty. It runs inside the piece's animation,
///     so the new row animates in.
public struct InlineAddRow: View {
    private let prompt: String
    private let style: InlineAddStyle
    private let add: (String) -> Void

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @FocusState private var focused: Bool
    @State private var editing = false
    @State private var text = ""
    @State private var added = 0

    public init(_ prompt: String = "New item", style: InlineAddStyle = .standard, add: @escaping (String) -> Void) {
        self.prompt = prompt
        self.style = style
        self.add = add
    }

    public var body: some View {
        let motion = PieceMotion(reduceMotion: reduceMotion)
        HStack(spacing: 12) {
            Image(systemName: "plus")
                .font(.system(size: 15, weight: .medium))
                .foregroundStyle(editing ? style.prompt : style.accent)
                .rotationEffect(.degrees(editing ? 90 : 0))
                .frame(width: 28, height: 28)
                .accessibilityHidden(true)
            ZStack(alignment: .leading) {
                if editing {
                    TextField(prompt, text: $text)
                        .tint(style.caret)
                        .focused($focused)
                        .submitLabel(.next)
                        .onSubmit(commit)
                        .transition(motion.swap)
                } else {
                    Text(prompt)
                        .foregroundStyle(style.prompt)
                        .transition(motion.swap)
                }
            }
            Spacer(minLength: 0)
        }
        .padding(12)
        .contentShape(.rect)
        .pieceLiquid(.rect(cornerRadius: style.cornerRadius, style: .continuous), interactive: !editing)
        .onTapGesture {
            guard !editing else { return }
            withAnimation(motion.reveal) { editing = true }
            focused = true
        }
        .onChange(of: focused) { _, now in
            // Tapping away from an empty field puts it back to sleep; typed text stays until it is added.
            if !now, text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                withAnimation(motion.dismiss) { editing = false }
            }
        }
        .sensoryFeedback(.impact(weight: .light), trigger: added)
        .accessibilityElement(children: editing ? .contain : .combine)
        .accessibilityAddTraits(editing ? [] : .isButton)
    }

    private func commit() {
        let title = text.trimmingCharacters(in: .whitespacesAndNewlines)
        let motion = PieceMotion(reduceMotion: reduceMotion)
        guard !title.isEmpty else {
            text = ""
            withAnimation(motion.dismiss) { editing = false }
            return
        }
        added += 1
        withAnimation(motion.morph) {
            add(title)
            text = ""
        }
        // Return would close the keyboard; keep it up for the next item.
        focused = true
    }
}

private func inlineAddColor(light: UInt32, dark: UInt32) -> Color {
    Color(UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: - Example

private struct InlineAddExampleItem: Identifiable {
    let id = UUID()
    var title: String
}

/// A shopping list you can add to.
private struct InlineAddExample: View {
    @State private var items = ["Oat milk", "Lemons", "Coffee beans"].map { InlineAddExampleItem(title: $0) }

    var body: some View {
        ScrollView {
            VStack(spacing: 8) {
                ForEach(items) { item in
                    HStack(spacing: 12) {
                        Circle().strokeBorder(.tertiary, lineWidth: 2).frame(width: 24, height: 24).padding(2)
                        Text(item.title)
                        Spacer(minLength: 0)
                    }
                    .padding(12)
                    .background(.background, in: .rect(cornerRadius: 16, style: .continuous))
                    .transition(.scale(scale: 0.96, anchor: .bottom).combined(with: .opacity))
                }
                InlineAddRow("New item") { title in
                    items.append(InlineAddExampleItem(title: title))
                }
            }
            .padding(20)
        }
        .fontWeight(.medium)
        .background(inlineAddColor(light: 0xF5F5F5, dark: 0x121212))
    }
}

#Preview("Light") {
    InlineAddExample()
}

#Preview("Dark") {
    InlineAddExample()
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
