// swiftpieces:
// title: Regroup
// description: "Switchable grouping for the list you already have. Pick By date or By project in a liquid glass segmented control and every row travels to its new section, a beat after the one above, while the section titles rename themselves in place. People can follow each item from one grouping to the next instead of watching the list reload. It takes the place of your ForEach, with your own rows inside."
// category: lists
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-12-26"
// tags: [group, sections, sort, segmented, picker, list, reorder, animation, glass]

import SwiftUI
import UIKit

/// Colors and motion of a `RegroupPicker` and a `Regroup` list. `.standard` is the house palette.
public struct RegroupStyle: Sendable {
    /// The pill under the chosen grouping.
    public var accent: Color
    /// Text on the pill.
    public var ink: Color
    /// Text of the other options.
    public var label: Color
    /// The section titles.
    public var title: Color
    /// The delay between one moving row and the next, in seconds.
    public var stagger: Double

    /// Pass only what you want to change; `nil` keeps the house value.
    public init(accent: Color? = nil, ink: Color? = nil, label: Color? = nil, title: Color? = nil, stagger: Double = 0.035) {
        self.accent = accent ?? Color(red: 1, green: 0, blue: 0)
        self.ink = ink ?? Color(red: 0.078, green: 0.078, blue: 0.078)
        self.label = label ?? regroupColor(light: 0x141414, dark: 0xF4F3EF)
        self.title = title ?? Color.secondary
        self.stagger = stagger
    }

    public static let standard = RegroupStyle()
}

/// A liquid glass segmented control for how a list is grouped, with a red pill that flows to the chosen option.
///
/// - Parameters:
///   - selection: The chosen grouping. Changing it regroups the `Regroup` list it drives.
///   - options: The groupings to offer, in order. Two or three read best.
///   - style: Colors. Defaults to the SwiftPieces house palette, adapting to light and dark.
///   - label: The title of an option.
public struct RegroupPicker<Option: Hashable, Label: View>: View {
    @Binding private var selection: Option
    private let options: [Option]
    private let style: RegroupStyle
    private let label: (Option) -> Label

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Namespace private var namespace

    public init(selection: Binding<Option>, options: [Option], style: RegroupStyle = .standard, @ViewBuilder label: @escaping (Option) -> Label) {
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
        .accessibilityLabel("Group by")
    }
}

/// The rows of a list in titled sections, regrouped live. When `grouping` changes, every row travels to its new
/// section a beat after the one above it, and the section titles rename themselves in place. Use it where your
/// `ForEach` was.
///
/// ```swift
/// enum Grouping: String, CaseIterable { case date = "By date", project = "By project" }
/// @State private var grouping = Grouping.date
///
/// RegroupPicker(selection: $grouping, options: Grouping.allCases) { Text($0.rawValue) }
/// ScrollView {
///     VStack {
///         Regroup(tasks, by: grouping) { task, grouping in
///             grouping == .date ? task.day : task.project
///         } row: { task in
///             TaskRow(task)
///         }
///     }
/// }
/// ```
///
/// - Parameters:
///   - data: All the items, in order. Sections appear in the order their first item does, and keep that order inside.
///   - grouping: The current grouping. Any value that changes when the grouping does.
///   - style: The titles' color and the stagger. Defaults to the house values.
///   - section: The title of the section an item belongs to under a grouping.
///   - row: The row for an item.
public struct Regroup<Data: RandomAccessCollection, Grouping: Hashable, Row: View>: View where Data.Element: Identifiable {
    private let data: Data
    private let grouping: Grouping
    private let style: RegroupStyle
    private let section: (Data.Element, Grouping) -> String
    private let row: (Data.Element) -> Row

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// The grouping the rows show. It follows `grouping` inside an animated transaction, so every row and title
    /// animates however the grouping was changed.
    @State private var shown: Grouping

    public init(_ data: Data, by grouping: Grouping, style: RegroupStyle = .standard, section: @escaping (Data.Element, Grouping) -> String, @ViewBuilder row: @escaping (Data.Element) -> Row) {
        self.data = data
        self.grouping = grouping
        self.style = style
        self.section = section
        self.row = row
        _shown = State(initialValue: grouping)
    }

    public var body: some View {
        let motion = PieceMotion(reduceMotion: reduceMotion)
        ForEach(entries) { entry in
            switch entry.kind {
            case .title(let text):
                // Titles keep their place by position, so a new grouping renames them where they stand.
                ZStack(alignment: .leading) {
                    Text(text)
                        .id(text)
                        .transition(motion.swap)
                }
                .font(.footnote.weight(.semibold))
                .foregroundStyle(style.title)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 4)
                .padding(.top, 6)
                .transition(.opacity)
                .accessibilityAddTraits(.isHeader)
            case .item(let item, place: let place):
                row(item)
                    .transaction(value: place) { transaction in
                        guard !reduceMotion else { return }
                        transaction.animation = transaction.animation?.delay(Double(min(place, 8)) * style.stagger)
                    }
            }
        }
        .onChange(of: grouping) { _, new in
            withAnimation(reduceMotion ? .easeInOut(duration: 0.25) : .spring(duration: 0.6, bounce: 0.15)) { shown = new }
        }
    }

    /// Each section's title then its rows, as one run so every row animates to its new place.
    private var entries: [RegroupEntry<Data.Element>] {
        var order: [String] = []
        var members: [String: [Data.Element]] = [:]
        for item in data {
            let key = section(item, shown)
            if members[key] == nil { order.append(key) }
            members[key, default: []].append(item)
        }
        var result: [RegroupEntry<Data.Element>] = []
        var place = 0
        for (slot, key) in order.enumerated() {
            result.append(.init(id: "regroup.title.\(slot)", kind: .title(key)))
            for item in members[key] ?? [] {
                result.append(.init(id: AnyHashable(item.id), kind: .item(item, place: place)))
                place += 1
            }
        }
        return result
    }
}

private struct RegroupEntry<Element>: Identifiable {
    enum Kind {
        case title(String)
        case item(Element, place: Int)
    }

    var id: AnyHashable
    var kind: Kind
}

private func regroupColor(light: UInt32, dark: UInt32) -> Color {
    Color(UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: - Example

private enum RegroupExampleGrouping: String, CaseIterable {
    case date = "By date", project = "By project"
}

private struct RegroupExampleTask: Identifiable {
    var id: String { title }
    var title: String
    var day: String
    var project: String
    var color: Color
}

/// Five tasks you can group by when they're due or by project.
private struct RegroupExample: View {
    @State private var grouping = RegroupExampleGrouping.date
    private let tasks = [
        RegroupExampleTask(title: "Pay rent", day: "Today", project: "Home", color: Color(red: 0.18, green: 0.545, blue: 1)),
        RegroupExampleTask(title: "Draft report", day: "Today", project: "Work", color: Color(red: 1, green: 0.761, blue: 0.102)),
        RegroupExampleTask(title: "Fix the sink", day: "This week", project: "Home", color: Color(red: 0, green: 0.769, blue: 0.655)),
        RegroupExampleTask(title: "Team review", day: "This week", project: "Work", color: Color(red: 1, green: 0, blue: 0.361)),
        RegroupExampleTask(title: "Buy paint", day: "Today", project: "Home", color: Color(red: 1, green: 0.541, blue: 0.122)),
    ]

    var body: some View {
        VStack(spacing: 16) {
            RegroupPicker(selection: $grouping, options: RegroupExampleGrouping.allCases) { Text($0.rawValue) }
            ScrollView {
                VStack(spacing: 8) {
                    Regroup(tasks, by: grouping) { task, grouping in
                        grouping == .date ? task.day : task.project
                    } row: { task in
                        HStack(spacing: 12) {
                            RoundedRectangle(cornerRadius: 8, style: .continuous).fill(task.color).frame(width: 28, height: 28)
                            Text(task.title)
                            Spacer(minLength: 0)
                        }
                        .padding(12)
                        .background(.background, in: .rect(cornerRadius: 16, style: .continuous))
                    }
                }
            }
        }
        .padding(20)
        .fontWeight(.semibold)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .background(regroupColor(light: 0xF3F2EE, dark: 0x121212))
    }
}

#Preview("Light") {
    RegroupExample()
}

#Preview("Dark") {
    RegroupExample()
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
