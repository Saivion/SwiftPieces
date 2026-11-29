// swiftpieces:
// title: Sort Reflow
// description: "Sorting for any list you already have. Pick a new order from your own sort control, and the rows don't reload: each one that moves lifts off the list, slides past the others to its new place, a beat after the one above it, and settles. People can follow where things went. One modifier on your list, one on each row."
// category: lists
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-11-30"
// tags: [sort, order, list, reorder, animation]

import SwiftUI
import UIKit

/// The lift and the stagger of rows moving in a `sortReflow` list. `.standard` is the house value.
public struct SortReflowStyle: Sendable {
    /// How much a moving row grows while it travels.
    public var lift: CGFloat
    /// The delay between one moving row and the next, in seconds.
    public var stagger: Double

    public init(lift: CGFloat = 1.03, stagger: Double = 0.035) {
        self.lift = lift
        self.stagger = stagger
    }

    public static let standard = SortReflowStyle()
}

/// Sorting that people can follow. Put `.sortReflow(by:)` on the stack that holds your rows and `.sortReflowRow(index:)`
/// on each row; when the order changes, the rows that move lift and slide past each other to their new places.
/// Drive the order from any control: a segmented `Picker`, a menu, or the Glass Segments piece.
///
/// ```swift
/// enum FileSort: String, CaseIterable { case name = "Name", recent = "Recent", size = "Size" }
/// @State private var sort = FileSort.name
///
/// Picker("Sort", selection: $sort) { ForEach(FileSort.allCases, id: \.self) { Text($0.rawValue) } }
///     .pickerStyle(.segmented)
/// ScrollView {
///     VStack {
///         ForEach(Array(files.sorted(by: sort).enumerated()), id: \.element.id) { index, file in
///             FileRow(file).sortReflowRow(index: index)
///         }
///     }
///     .sortReflow(by: sort)
/// }
/// ```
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
            Picker("Sort", selection: $sort) {
                ForEach(SortReflowExampleSort.allCases, id: \.self) { Text($0.rawValue) }
            }
            .pickerStyle(.segmented)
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
