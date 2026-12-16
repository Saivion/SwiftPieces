// swiftpieces:
// title: Mention Field
// description: "A message field that tags people. Type @ and a glass list of matching people grows up out of the field, filtering with every letter; tap one and the name lands in the text as a highlighted mention that deletes as a whole when you backspace into it. Your binding gets the plain text and the people mentioned, ready to send. For chat, comments and notes."
// category: inputs
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-12-10"
// tags: [mention, tag, people, chat, comment, autocomplete, field, liquid, glass, token]

import SwiftUI
import UIKit

/// Someone a `MentionField` can tag. `id` keeps two people with one name apart.
public struct MentionPerson: Identifiable, Hashable, Sendable {
    public var id: String
    /// The name as it appears in the text after the @.
    public var name: String
    /// The avatar's fill behind the initials. A neutral grey by default.
    public var color: Color

    public init(id: String? = nil, name: String, color: Color = Color(uiColor: .systemGray5)) {
        self.id = id ?? name
        self.name = name
        self.color = color
    }

    /// Up to two initials from the name.
    var initials: String {
        name.split(separator: " ").prefix(2).compactMap(\.first).map(String.init).joined().uppercased()
    }
}

/// Text and colors of a `MentionField`. `.standard` is the house palette.
public struct MentionFieldStyle: Sendable {
    /// The field's placeholder.
    public var prompt: String
    /// How many people the list shows at once.
    public var limit: Int
    /// The field's surface.
    public var surface: Color
    /// The hairline around the field.
    public var edge: Color
    /// The text.
    public var label: Color
    /// The placeholder.
    public var secondary: Color
    /// Mentions and the caret: the accent red by default. Mentions and the highlighted row sit on a quiet wash of `label`.
    public var accent: Color

    /// Pass only what you want to change; `nil` keeps the house value.
    public init(prompt: String = "Message", limit: Int = 4, surface: Color? = nil, edge: Color? = nil, label: Color? = nil, secondary: Color? = nil, accent: Color? = nil) {
        self.prompt = prompt
        self.limit = limit
        self.surface = surface ?? mentionFieldColor(light: 0xFFFFFF, dark: 0x1C1C1C)
        self.edge = edge ?? Color(uiColor: .separator)
        self.label = label ?? mentionFieldColor(light: 0x0A0A0A, dark: 0xFAFAFA)
        self.secondary = secondary ?? mentionFieldColor(light: 0x404040, dark: 0xA6A49F)
        self.accent = accent ?? Color(red: 1, green: 0, blue: 0)
    }

    public static let standard = MentionFieldStyle()
}

/// A multi-line field where typing @ opens a glass list of people, and a picked name becomes a mention in the text.
///
/// ```swift
/// @State private var draft = ""
/// @State private var tagged: [MentionPerson] = []
///
/// MentionField(text: $draft, mentions: $tagged, people: members)
///     .padding()
/// ```
///
/// The list opens for an @ at the start of the text or after a space, at the end of what you've typed, and matches
/// the start of any word of a name. Backspacing into a mention removes the whole name and drops the person from
/// `mentions`.
///
/// - Parameters:
///   - text: Two-way plain text. Mentions appear in it as `@Name`.
///   - mentions: The people mentioned in `text`, in the order they were picked. Kept in step as mentions are deleted.
///   - people: Everyone who can be mentioned.
///   - style: Prompt, list length and colors. Defaults to the SwiftPieces house palette, adapting to light and dark.
public struct MentionField: View {
    public typealias Style = MentionFieldStyle

    @Binding private var text: String
    @Binding private var mentions: [MentionPerson]
    private let people: [MentionPerson]
    private let style: Style

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @FocusState private var focused: Bool

    public init(text: Binding<String>, mentions: Binding<[MentionPerson]>, people: [MentionPerson], style: Style = .standard) {
        _text = text
        _mentions = mentions
        self.people = people
        self.style = style
    }

    private var motion: PieceMotion { PieceMotion(reduceMotion: reduceMotion) }
    private let font = Font.system(size: 17, weight: .medium)

    public var body: some View {
        let query = MentionQuery(in: text)
        let matches = query.map(matches(for:)) ?? []
        let open = focused && !matches.isEmpty
        let shape = RoundedRectangle(cornerRadius: 22, style: .continuous)

        VStack(alignment: .leading, spacing: 10) {
            if open {
                PieceLiquidGroup {
                    list(matches)
                        .pieceLiquid(RoundedRectangle(cornerRadius: 22, style: .continuous))
                }
                .padding(.leading, 6)
                .transition(motion.transition(.scale(scale: 0.3, anchor: .bottomLeading).combined(with: .opacity)))
            }

            ZStack(alignment: .topLeading) {
                // What you see: the same text, with mentions tinted. The field above it draws only the caret and selection.
                Text(display)
                    .font(font)
                    .foregroundStyle(style.label)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .accessibilityHidden(true)
                if text.isEmpty {
                    Text(style.prompt)
                        .font(font)
                        .foregroundStyle(style.secondary)
                        .accessibilityHidden(true)
                }
                TextField(style.prompt, text: $text, axis: .vertical)
                    .font(font)
                    .foregroundStyle(.clear)
                    .tint(style.accent)
                    .lineLimit(1...6)
                    .focused($focused)
                    .accessibilityValue(text)
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 13)
            .background(style.surface, in: shape)
            .overlay { shape.strokeBorder(style.edge, lineWidth: 0.5) }
        }
        .fontWeight(.medium)
        .animation(open ? motion.reveal : motion.dismiss, value: open)
        .animation(motion.morph, value: matches.map(\.id))
        .onChange(of: text) { old, new in edited(from: old, to: new) }
        .sensoryFeedback(.selection, trigger: mentions.count)
    }

    /// The glass list of people, the best match first and highlighted.
    private func list(_ matches: [MentionPerson]) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            ForEach(matches.indices, id: \.self) { index in
                let person = matches[index]
                Button { pick(person) } label: {
                    HStack(spacing: 10) {
                        Text(person.initials)
                            .font(.system(size: 11, weight: .medium))
                            .foregroundStyle(style.label)
                            .frame(width: 28, height: 28)
                            .background(person.color, in: Circle())
                        Text(person.name)
                            .font(.system(size: 15, weight: .medium))
                            .foregroundStyle(style.label)
                        Spacer(minLength: 0)
                    }
                    .padding(.horizontal, 8)
                    .padding(.vertical, 5)
                    .background {
                        if index == 0 {
                            RoundedRectangle(cornerRadius: 14, style: .continuous)
                                .fill(style.label.opacity(0.12))
                        }
                    }
                    .contentShape(Rectangle())
                }
                .buttonStyle(PiecePressStyle())
                .accessibilityLabel("Mention \(person.name)")
            }
        }
        .padding(8)
        .frame(width: 240, alignment: .leading)
    }

    /// The text with every mention tinted in the accent.
    private var display: AttributedString {
        var result = AttributedString(text)
        for person in mentions {
            let token = "@" + person.name
            var searchStart = result.startIndex
            while let range = result[searchStart...].range(of: token) {
                result[range].foregroundColor = style.accent
                result[range].backgroundColor = style.label.opacity(0.12)
                searchStart = range.upperBound
            }
        }
        return result
    }

    private func matches(for query: MentionQuery) -> [MentionPerson] {
        let needle = query.text
        let found = people.filter { person in
            needle.isEmpty
                || person.name.range(of: needle, options: [.caseInsensitive, .diacriticInsensitive, .anchored]) != nil
                || person.name.split(separator: " ").contains { $0.range(of: needle, options: [.caseInsensitive, .diacriticInsensitive, .anchored]) != nil }
        }
        return Array(found.prefix(max(1, style.limit)))
    }

    private func pick(_ person: MentionPerson) {
        guard let query = MentionQuery(in: text) else { return }
        var next = text
        next.replaceSubrange(query.range, with: "@\(person.name) ")
        if !mentions.contains(person) { mentions.append(person) }
        text = next
    }

    /// Backspacing into a mention takes the whole name with it; mentions no longer in the text are dropped.
    private func edited(from old: String, to new: String) {
        defer { mentions.removeAll { !text.contains("@" + $0.name) } }
        guard new.count < old.count else { return }
        let a = Array(old), b = Array(new)
        var head = 0
        while head < b.count, a[head] == b[head] { head += 1 }
        var tail = 0
        while tail < b.count - head, a[a.count - 1 - tail] == b[b.count - 1 - tail] { tail += 1 }
        let cut = head..<(a.count - tail)
        for person in mentions {
            let token = Array("@" + person.name)
            guard token.count <= a.count else { continue }
            for start in 0...(a.count - token.count) where Array(a[start..<(start + token.count)]) == token {
                let range = start..<(start + token.count)
                let partly = range.overlaps(cut) && !(cut.lowerBound <= range.lowerBound && cut.upperBound >= range.upperBound)
                if partly {
                    var kept = a
                    kept.removeSubrange(min(range.lowerBound, cut.lowerBound)..<max(range.upperBound, cut.upperBound))
                    text = String(kept)
                    return
                }
            }
        }
    }
}

/// The @ being typed at the end of the text, if any: `text` is what follows the @, and `range` covers the @ and it.
private struct MentionQuery {
    var text: String
    var range: Range<String.Index>

    init?(in source: String) {
        guard let at = source.lastIndex(of: "@") else { return nil }
        if at > source.startIndex {
            let before = source[source.index(before: at)]
            guard before.isWhitespace else { return nil }
        }
        let after = source[source.index(after: at)...]
        guard after.count <= 24, !after.contains(where: \.isNewline), !after.hasPrefix(" ") else { return nil }
        // Two spaces in a row end the query.
        guard !after.contains("  ") else { return nil }
        text = String(after)
        range = at..<source.endIndex
    }
}

/// A house-palette colour that follows the interface style.
private func mentionFieldColor(light: UInt32, dark: UInt32) -> Color {
    Color(uiColor: UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: - Example

/// A comment box on a shared doc, with a few teammates to tag.
private struct MentionFieldExample: View {
    @State private var draft = ""
    @State private var tagged: [MentionPerson] = []

    private let team = [
        // Avatars in the subtle palette: pastels in light, deep muted tones in dark.
        MentionPerson(name: "Maya Chen", color: mentionFieldColor(light: 0xFFD9DC, dark: 0x4A2326)),
        MentionPerson(name: "Marco Ruiz", color: mentionFieldColor(light: 0xD8E4F3, dark: 0x26303D)),
        MentionPerson(name: "Mei Tanaka", color: mentionFieldColor(light: 0xD3EFE8, dark: 0x213A35)),
        MentionPerson(name: "Ari Novak", color: mentionFieldColor(light: 0xEAD8F4, dark: 0x362A3E)),
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Spacer()
            Text(tagged.isEmpty ? "Type @ to tag someone" : "Tagged: " + tagged.map(\.name).joined(separator: ", "))
                .font(.footnote)
                .foregroundStyle(.secondary)
            MentionField(text: $draft, mentions: $tagged, people: team, style: .init(prompt: "Add a comment"))
        }
        .padding(16)
        .background(mentionFieldColor(light: 0xF5F5F5, dark: 0x121212))
    }
}

#Preview("Light") {
    MentionFieldExample()
}

#Preview("Dark") {
    MentionFieldExample()
        .preferredColorScheme(.dark)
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
