// swiftpieces:
// title: Undo Pill
// description: "Undo for any list you already have. Delete a row and it doesn't vanish: it shrinks and melts down into a liquid glass Undo pill at the foot of the list, with a ring that drains as the time runs out. Tap Undo and the pill grows back into the row, right where it was; let the ring run out and it melts away. One modifier on your List or stack, one on each row. VoiceOver hears the deletion and gets an Undo action."
// category: lists
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-12-20"
// tags: [undo, delete, list, row, restore, countdown, glass, liquid, morph]

import SwiftUI
import UIKit

/// Text and colors of an `undoPill`. `.standard` is the house palette.
public struct UndoPillStyle: Sendable {
    /// The pill's title.
    public var title: String
    /// Seconds before the pill melts away and the deletion stands.
    public var duration: Double
    /// The title on the glass.
    public var label: Color
    /// The draining ring.
    public var accent: Color
    /// How far above the bottom edge the pill rests, in points.
    public var bottomPadding: CGFloat

    /// Pass only what you want to change; `nil` keeps the house value.
    public init(title: String = "Undo", duration: Double = 5, label: Color? = nil, accent: Color? = nil, bottomPadding: CGFloat = 16) {
        self.title = title
        self.duration = duration
        self.label = label ?? undoPillColor(light: 0x0A0A0A, dark: 0xFAFAFA)
        self.accent = accent ?? Color.primary
        self.bottomPadding = bottomPadding
    }

    public static let standard = UndoPillStyle()
}

public extension View {
    /// Shows an Undo pill while `deleted` holds the item that was just removed.
    ///
    /// Remove the item from your array and set `deleted` in one `withAnimation`, and mark each row with
    /// `.undoPillSource(item.id)`: the row then shrinks into the pill, and Undo grows the pill back into it.
    ///
    /// ```swift
    /// @State private var notes: [Note] = Note.samples
    /// @State private var deleted: Note?
    /// @State private var deletedIndex = 0
    ///
    /// ScrollView {
    ///     LazyVStack {
    ///         ForEach(notes) { note in
    ///             NoteRow(note)
    ///                 .undoPillSource(note.id)
    ///                 .contextMenu { Button("Delete", role: .destructive) { delete(note) } }
    ///         }
    ///     }
    /// }
    /// .undoPill(item: $deleted) { note in
    ///     notes.insert(note, at: min(deletedIndex, notes.count))
    /// }
    ///
    /// func delete(_ note: Note) {
    ///     guard let index = notes.firstIndex(of: note) else { return }
    ///     withAnimation {
    ///         deletedIndex = index
    ///         notes.remove(at: index)
    ///         deleted = note
    ///     }
    /// }
    /// ```
    ///
    /// - Parameters:
    ///   - item: The item just deleted, or `nil`. The pill shows while it is set and sets it back to `nil` when the
    ///     ring runs out or Undo is tapped.
    ///   - style: Title, duration and colors. Defaults to the SwiftPieces house palette, adapting to light and dark.
    ///   - restore: Puts the item back. Called inside the pill's animation, so the row grows back out of the pill.
    func undoPill<Item: Identifiable>(item: Binding<Item?>, style: UndoPillStyle = .standard, restore: @escaping (Item) -> Void) -> some View {
        modifier(UndoPillModifier(item: item, style: style, restore: restore))
    }

    /// Marks a row as the place its Undo pill comes from and goes back to. Use the same id as the deleted item.
    func undoPillSource<ID: Hashable>(_ id: ID) -> some View {
        modifier(UndoPillSource(id: AnyHashable(id)))
    }
}

private struct UndoPillNamespaceKey: EnvironmentKey {
    nonisolated static var defaultValue: Namespace.ID? { nil }
}

private extension EnvironmentValues {
    var undoPillNamespace: Namespace.ID? {
        get { self[UndoPillNamespaceKey.self] }
        set { self[UndoPillNamespaceKey.self] = newValue }
    }
}

/// A row and the pill share one matched frame, so a removed row hands its frame to the pill that replaces it.
private struct UndoPillSource: ViewModifier {
    let id: AnyHashable
    @Environment(\.undoPillNamespace) private var namespace

    func body(content: Content) -> some View {
        if let namespace {
            content.matchedGeometryEffect(id: id, in: namespace, properties: .frame)
        } else {
            content
        }
    }
}

private struct UndoPillModifier<Item: Identifiable>: ViewModifier {
    @Binding var item: Item?
    let style: UndoPillStyle
    let restore: (Item) -> Void

    @Namespace private var namespace
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// When the current pill's ring started draining.
    @State private var startedAt: Date = .now
    @State private var undoTick = 0

    func body(content: Content) -> some View {
        let motion = PieceMotion(reduceMotion: reduceMotion)
        content
            .environment(\.undoPillNamespace, namespace)
            .overlay(alignment: .bottom) {
                ZStack {
                    if let item {
                        pill(for: item)
                            .transition(motion.transition(.scale(scale: PieceLiquid.homeScale).combined(with: .opacity)))
                    }
                }
                .padding(.bottom, style.bottomPadding)
                .animation(motion.morph, value: item?.id)
            }
            .sensoryFeedback(.impact(weight: .light), trigger: undoTick)
            .onChange(of: item?.id) { _, id in
                guard id != nil else { return }
                AccessibilityNotification.Announcement("Deleted. \(style.title) available.").post()
            }
    }

    private func pill(for deleted: Item) -> some View {
        Button {
            undo(deleted)
        } label: {
            HStack(spacing: 8) {
                ring
                    .frame(width: 18, height: 18)
                Text(style.title)
                    .font(.subheadline.weight(.medium))
                    .foregroundStyle(style.label)
            }
            .padding(.leading, 14)
            .padding(.trailing, 18)
            .frame(minHeight: 46)
            .contentShape(PieceSquircle())
            .pieceLiquid(PieceSquircle())
        }
        .buttonStyle(.plain)
        .matchedGeometryEffect(id: AnyHashable(deleted.id), in: namespace, properties: .frame)
        .accessibilityLabel(style.title)
        .accessibilityHint("Puts back what you just deleted")
        .task(id: deleted.id) {
            startedAt = .now
            try? await Task.sleep(for: .seconds(style.duration))
            guard !Task.isCancelled, item?.id == deleted.id else { return }
            withAnimation(PieceLiquid.home(reduceMotion: reduceMotion)) { item = nil }
        }
    }

    /// The time left: a ring that drains clockwise from the top. It is a clock, so it runs under Reduce Motion too.
    private var ring: some View {
        TimelineView(.animation) { context in
            let remaining = max(0, 1 - context.date.timeIntervalSince(startedAt) / style.duration)
            ZStack {
                Circle().stroke(style.label.opacity(0.14), lineWidth: 2.5)
                Circle()
                    .trim(from: 0, to: remaining)
                    .stroke(style.accent, style: StrokeStyle(lineWidth: 2.5, lineCap: .round))
                    .rotationEffect(.degrees(-90))
            }
        }
        .accessibilityHidden(true)
    }

    private func undo(_ deleted: Item) {
        guard item?.id == deleted.id else { return }
        undoTick += 1
        withAnimation(PieceLiquid.split(reduceMotion: reduceMotion)) {
            item = nil
            restore(deleted)
        }
    }
}

private func undoPillColor(light: UInt32, dark: UInt32) -> Color {
    Color(UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: - Example

private struct UndoPillExampleFile: Identifiable, Equatable {
    var id: String { name }
    var name: String
    var detail: String
    var color: Color
}

/// Four files. Swipe one away and Undo brings it back where it was.
private struct UndoPillExample: View {
    @State private var files = [
        UndoPillExampleFile(name: "Flight to Lisbon", detail: "Itinerary · PDF", color: Color(uiColor: .systemGray5)),
        UndoPillExampleFile(name: "Meeting notes", detail: "Edited 2h ago", color: Color(uiColor: .systemGray4)),
        UndoPillExampleFile(name: "Rent receipt", detail: "March · PDF", color: Color(uiColor: .systemGray2)),
        UndoPillExampleFile(name: "Tax return", detail: "Draft", color: Color(uiColor: .systemGray4)),
    ]
    @State private var deleted: UndoPillExampleFile?
    @State private var deletedIndex = 0

    var body: some View {
        ScrollView {
            VStack(spacing: 8) {
                ForEach(files) { file in
                    HStack(spacing: 12) {
                        RoundedRectangle(cornerRadius: 11, style: .continuous)
                            .fill(file.color)
                            .frame(width: 38, height: 38)
                        VStack(alignment: .leading, spacing: 2) {
                            Text(file.name)
                            Text(file.detail).font(.caption.weight(.medium)).foregroundStyle(.secondary)
                        }
                        Spacer()
                        Button("Delete", systemImage: "trash") { delete(file) }
                            .labelStyle(.iconOnly)
                            .foregroundStyle(.secondary)
                    }
                    .padding(10)
                    .background(.background, in: .rect(cornerRadius: 20, style: .continuous))
                    .undoPillSource(file.id)
                }
            }
            .padding(20)
        }
        .fontWeight(.medium)
        .undoPill(item: $deleted) { file in
            files.insert(file, at: min(deletedIndex, files.count))
        }
        .background(undoPillColor(light: 0xF5F5F5, dark: 0x121212))
    }

    private func delete(_ file: UndoPillExampleFile) {
        guard let index = files.firstIndex(of: file) else { return }
        withAnimation(.spring(duration: 0.4, bounce: 0.2)) {
            deletedIndex = index
            files.remove(at: index)
            deleted = file
        }
    }
}

#Preview("Light") {
    UndoPillExample()
}

#Preview("Dark") {
    UndoPillExample()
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
// swiftpieces-liquid: 1.9.0 (liquid, squircle)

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

// swiftpieces-liquid: end
