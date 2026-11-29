// swiftpieces:
// title: Sort Reflow
// description: "Sorting for any list you already have. Pick a new order in a liquid glass segmented control whose red pill flows to your choice, and the rows don't reload: each one that moves lifts off the list, slides past the others to its new place, a beat after the one above it, and settles. People can follow where things went. One modifier on your list, one on each row."
// category: lists
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-12-16"
// tags: [sort, order, list, reorder, segmented, picker, animation, glass]

import SwiftUI
import UIKit

/// Colors of a `SortReflowPicker` and the lift of moving rows. `.standard` is the house palette.
public struct SortReflowStyle: Sendable {
    /// The pill under the chosen option.
    public var accent: Color
    /// Text on the pill.
    public var ink: Color
    /// Text of the other options.
    public var label: Color
    /// How much a moving row grows while it travels.
    public var lift: CGFloat
    /// The delay between one moving row and the next, in seconds.
    public var stagger: Double

    /// Pass only what you want to change; `nil` keeps the house value.
    public init(accent: Color? = nil, ink: Color? = nil, label: Color? = nil, lift: CGFloat = 1.03, stagger: Double = 0.035) {
        self.accent = accent ?? Color(red: 1, green: 0, blue: 0)
        self.ink = ink ?? Color(red: 0.078, green: 0.078, blue: 0.078)
        self.label = label ?? sortReflowColor(light: 0x141414, dark: 0xF4F3EF)
        self.lift = lift
        self.stagger = stagger
    }

    public static let standard = SortReflowStyle()
}

/// A liquid glass segmented control for the sort order, with a red pill that flows to the chosen option.
///
/// ```swift
/// enum FileSort: String, CaseIterable { case name = "Name", recent = "Recent", size = "Size" }
/// @State private var sort = FileSort.name
///
/// SortReflowPicker(selection: $sort, options: FileSort.allCases) { Text($0.rawValue) }
/// ScrollView {
///     VStack {
///         ForEach(Array(files.sorted(by: sort).enumerated()), id: \.element.id) { index, file in
///             FileRow(file).sortReflowRow(index: index)
///         }
///     }
///     .sortReflow(by: sort)
/// }
/// ```
///
/// - Parameters:
///   - selection: The chosen sort. Changing it reorders the list it drives.
///   - options: The sorts to offer, in order. Two to four read best.
///   - style: Colors. Defaults to the SwiftPieces house palette, adapting to light and dark.
///   - label: The title of an option.
public struct SortReflowPicker<Option: Hashable, Label: View>: View {
    @Binding private var selection: Option
    private let options: [Option]
    private let style: SortReflowStyle
    private let label: (Option) -> Label

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Namespace private var namespace

    public init(selection: Binding<Option>, options: [Option], style: SortReflowStyle = .standard, @ViewBuilder label: @escaping (Option) -> Label) {
        _selection = selection
        self.options = options
        self.style = style
        self.label = label
    }

    public var body: some View {
        let motion = PieceMotion(reduceMotion: reduceMotion)
        HStack(spacing: 0) {
            ForEach(options, id: \.self) { option in
                let chosen = option == selection
                Button {
                    withAnimation(motion.snap) { selection = option }
                } label: {
                    label(option)
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(chosen ? style.ink : style.label)
                        .frame(maxWidth: .infinity, minHeight: 36)
                        .background {
                            if chosen {
                                Capsule()
                                    .fill(style.accent)
                                    .matchedGeometryEffect(id: "pill", in: namespace)
                            }
                        }
                        .contentShape(.capsule)
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(chosen ? .isSelected : [])
            }
        }
        .padding(4)
        .pieceLiquid(.capsule, interactive: false)
        .sensoryFeedback(.selection, trigger: selection)
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Sort")
    }
}

public extension View {
    /// Animates the rows inside whenever `order` changes, on the house spring, so they slide to their new places.
    ///
    /// - Parameter order: The current sort. Any value that changes when the order does.
    func sortReflow<Order: Hashable>(by order: Order) -> some View {
        modifier(SortReflowContainer(order: order))
    }

    /// Lifts this row while it travels to a new place in a `sortReflow` list, a beat after the row above it.
    ///
    /// - Parameters:
    ///   - index: The row's place in the sorted list.
    ///   - style: The lift and the stagger. Defaults to the house values.
    func sortReflowRow(index: Int, style: SortReflowStyle = .standard) -> some View {
        modifier(SortReflowRow(index: index, style: style))
    }
}

private struct SortReflowContainer<Order: Hashable>: ViewModifier {
    let order: Order
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        content
            .animation(reduceMotion ? .easeInOut(duration: 0.25) : .spring(duration: 0.6, bounce: 0.15), value: order)
    }
}

private struct SortReflowRow: ViewModifier {
    let index: Int
    let style: SortReflowStyle
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var lifted = false
    @State private var settleToken = 0

    func body(content: Content) -> some View {
        let motion = PieceMotion(reduceMotion: reduceMotion)
        let delay = reduceMotion ? 0 : Double(index) * style.stagger
        content
            .scaleEffect(lifted ? style.lift : 1)
            .shadow(color: .black.opacity(lifted ? 0.16 : 0), radius: lifted ? 14 : 0, y: lifted ? 8 : 0)
            .zIndex(lifted ? 1 : 0)
            // Each row moves a beat after the one above it, so the reorder reads as rows passing, not a reload.
            .transaction(value: index) { transaction in
                transaction.animation = transaction.animation?.delay(delay)
            }
            .onChange(of: index) { old, new in
                guard old != new, !reduceMotion else { return }
                withAnimation(motion.press) { lifted = true }
                settleToken += 1
            }
            .task(id: settleToken) {
                guard lifted else { return }
                try? await Task.sleep(for: .milliseconds(380 + Int(delay * 1000)))
                guard !Task.isCancelled else { return }
                withAnimation(motion.settle) { lifted = false }
            }
    }
}

private func sortReflowColor(light: UInt32, dark: UInt32) -> Color {
    Color(UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: - Example

private enum SortReflowExampleSort: String, CaseIterable {
    case name = "Name", recent = "Recent", size = "Size"
}

private struct SortReflowExampleFile: Identifiable {
    var id: String { name }
    var name: String
    var minutesAgo: Int
    var kilobytes: Int
    var color: Color

    var meta: String {
        let age = minutesAgo < 60 ? "\(minutesAgo)m" : minutesAgo < 1440 ? "\(minutesAgo / 60)h" : "\(minutesAgo / 1440)d"
        let size = kilobytes >= 1_048_576 ? "\(kilobytes / 1_048_576) GB" : kilobytes >= 1024 ? "\(kilobytes / 1024) MB" : "\(kilobytes) KB"
        return "\(age) · \(size)"
    }
}

/// Five files you can sort by name, by recent or by size.
private struct SortReflowExample: View {
    @State private var sort = SortReflowExampleSort.name
    private let files = [
        SortReflowExampleFile(name: "Budget.xlsx", minutesAgo: 2880, kilobytes: 48, color: Color(red: 0.18, green: 0.545, blue: 1)),
        SortReflowExampleFile(name: "Cover.png", minutesAgo: 60, kilobytes: 2150, color: Color(red: 1, green: 0.761, blue: 0.102)),
        SortReflowExampleFile(name: "Draft.pages", minutesAgo: 5, kilobytes: 320, color: Color(red: 0, green: 0.769, blue: 0.655)),
        SortReflowExampleFile(name: "Invoice.pdf", minutesAgo: 4320, kilobytes: 96, color: Color(red: 1, green: 0, blue: 0.361)),
        SortReflowExampleFile(name: "Trailer.mov", minutesAgo: 240, kilobytes: 1_258_291, color: Color(red: 1, green: 0.541, blue: 0.122)),
    ]

    private var sorted: [SortReflowExampleFile] {
        switch sort {
        case .name: files.sorted { $0.name < $1.name }
        case .recent: files.sorted { $0.minutesAgo < $1.minutesAgo }
        case .size: files.sorted { $0.kilobytes > $1.kilobytes }
        }
    }

    var body: some View {
        VStack(spacing: 16) {
            SortReflowPicker(selection: $sort, options: SortReflowExampleSort.allCases) { Text($0.rawValue) }
            VStack(spacing: 8) {
                ForEach(Array(sorted.enumerated()), id: \.element.id) { index, file in
                    HStack(spacing: 12) {
                        RoundedRectangle(cornerRadius: 8, style: .continuous).fill(file.color).frame(width: 28, height: 28)
                        Text(file.name)
                        Spacer()
                        Text(file.meta).font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                    }
                    .padding(12)
                    .background(.background, in: .rect(cornerRadius: 16, style: .continuous))
                    .sortReflowRow(index: index)
                }
            }
            .sortReflow(by: sort)
        }
        .padding(20)
        .fontWeight(.semibold)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .background(sortReflowColor(light: 0xF3F2EE, dark: 0x121212))
    }
}

#Preview("Light") {
    SortReflowExample()
}

#Preview("Dark") {
    SortReflowExample()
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
// swiftpieces-liquid: 1.8.0 (liquid)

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
        container
            .shadow(color: .black.opacity(lift && colorScheme == .light ? 0.07 : 0), radius: 18, y: 8)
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
/// `interactive`; a frosted Material with a light rim and a soft shadow before that; a solid fill under Reduce
/// Transparency.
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
                    shape.fill(tint ?? (dark ? Color(white: 0.17) : Color(white: 0.97)))
                } else {
                    ZStack {
                        shape.fill(.regularMaterial)
                        if let tint { shape.fill(tint.opacity(0.88)) }
                    }
                }
            }
            .overlay { shape.stroke(Color.white.opacity(dark ? 0.14 : 0.7), lineWidth: 0.5) }
            .shadow(color: .black.opacity(dark ? 0.32 : 0.08), radius: 10, y: 5)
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
