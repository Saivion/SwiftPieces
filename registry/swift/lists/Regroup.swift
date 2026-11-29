// swiftpieces:
// title: Regroup
// description: "Switchable grouping for the list you already have. Switch from By date to By project with your own control and every row travels to its new section, a beat after the one above, while the section titles rename themselves in place. People can follow each item from one grouping to the next instead of watching the list reload. It takes the place of your ForEach, with your own rows inside."
// category: lists
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-11-30"
// tags: [group, sections, sort, list, reorder, animation]

import SwiftUI
import UIKit

/// The section titles' color and the stagger of a `Regroup` list. `.standard` is the house value.
public struct RegroupStyle: Sendable {
    /// The section titles.
    public var title: Color
    /// The delay between one moving row and the next, in seconds.
    public var stagger: Double

    /// Pass only what you want to change; `nil` keeps the house value.
    public init(title: Color? = nil, stagger: Double = 0.035) {
        self.title = title ?? Color.secondary
        self.stagger = stagger
    }

    public static let standard = RegroupStyle()
}

/// The rows of a list in titled sections, regrouped live. When `grouping` changes, every row travels to its new
/// section a beat after the one above it, and the section titles rename themselves in place. Use it where your
/// `ForEach` was.
///
/// ```swift
/// enum Grouping: String, CaseIterable { case date = "By date", project = "By project" }
/// @State private var grouping = Grouping.date
///
/// Picker("Group", selection: $grouping) { ForEach(Grouping.allCases, id: \.self) { Text($0.rawValue) } }
///     .pickerStyle(.segmented)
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
            Picker("Group", selection: $grouping) {
                ForEach(RegroupExampleGrouping.allCases, id: \.self) { Text($0.rawValue) }
            }
            .pickerStyle(.segmented)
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
