// swiftpieces:
// title: Done Sinks
// description: "Checking things off for the list you already have. Mark a row done with your own check and its title strikes through, then a beat later the row sinks below a Done line while the rows under it move up to fill its place. Uncheck it and it rises back. For to-dos, shopping lists, habits and checklists. It takes the place of your ForEach, with your own rows inside."
// category: lists
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-11-30"
// tags: [todo, checklist, done, complete, list, strikethrough, animation]

import SwiftUI
import UIKit

/// The Done line, the strike and the timing of a `DoneSinks` list. `.standard` is the house palette.
public struct DoneSinksStyle: Sendable {
    /// The Done title, its line and the strike through finished rows.
    public var muted: Color
    /// The title of the line the finished rows sink below, or `nil` for a bare line.
    public var doneTitle: String?
    /// Whether finished rows are struck through and turn secondary. Turn it off for rows that show done themselves.
    public var strikes: Bool
    /// How long a row waits, in its new state, before it sinks or rises, in seconds.
    public var pause: Double
    /// The delay between one moving row and the next, in seconds.
    public var stagger: Double

    /// Pass only what you want to change; `nil` keeps the house value.
    public init(muted: Color? = nil, doneTitle: String? = "Done", strikes: Bool = true, pause: Double = 0.45, stagger: Double = 0.03) {
        self.muted = muted ?? doneSinksColor(light: 0xB3B3B3, dark: 0x6F6D69)
        self.doneTitle = doneTitle
        self.strikes = strikes
        self.pause = pause
        self.stagger = stagger
    }

    public static let standard = DoneSinksStyle()
}

/// The rows of a checklist, with the finished ones below a Done line. When a row is marked done, by your own check,
/// a swipe or anything else, its title strikes through, then a beat later it sinks below the line as the rest move
/// up. Use it where your `ForEach` was.
///
/// ```swift
/// ScrollView {
///     VStack {
///         DoneSinks(tasks, isDone: \.isDone) { task in
///             TaskRowView(task)   // your row, with its own check that toggles task.isDone
///         }
///     }
/// }
/// ```
///
/// - Parameters:
///   - data: All the items, in their usual order. Each group keeps that order.
///   - isDone: Whether an item is finished.
///   - style: The line, the strike and the timing. Defaults to the house values.
///   - row: The row for an item.
public struct DoneSinks<Data: RandomAccessCollection, Row: View>: View where Data.Element: Identifiable {
    private let data: Data
    private let isDone: (Data.Element) -> Bool
    private let style: DoneSinksStyle
    private let row: (Data.Element) -> Row

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// Rows that just changed state, held in their old group for the pause so people see the change land first.
    @State private var holding: [Data.Element.ID: Bool] = [:]

    public init(_ data: Data, isDone: KeyPath<Data.Element, Bool>, style: DoneSinksStyle = .standard, @ViewBuilder row: @escaping (Data.Element) -> Row) {
        self.data = data
        self.isDone = { $0[keyPath: isDone] }
        self.style = style
        self.row = row
    }

    public var body: some View {
        ForEach(entries) { entry in
            switch entry.kind {
            case .line:
                line
            case .item(let item, place: let place):
                let done = isDone(item)
                row(item)
                    .strikethrough(style.strikes && done, color: style.muted)
                    .foregroundStyle(style.strikes && done ? HierarchicalShapeStyle.secondary : .primary)
                    .animation(.easeOut(duration: 0.2), value: done)
                    // Each row moves a beat after the one above it, so the rest read as closing the gap.
                    .transaction(value: place) { transaction in
                        guard !reduceMotion else { return }
                        transaction.animation = transaction.animation?.delay(Double(min(place, 8)) * style.stagger)
                    }
            }
        }
        .onChange(of: doneIDs) { old, new in
            for id in old.symmetricDifference(new) {
                holding[id] = old.contains(id)
                Task {
                    // The tick and the strike land first; the row moves once people have seen them.
                    try? await Task.sleep(for: .seconds(reduceMotion ? 0.15 : style.pause))
                    withAnimation(reduceMotion ? .easeInOut(duration: 0.25) : .spring(duration: 0.55, bounce: 0.14)) {
                        holding[id] = nil
                    }
                }
            }
        }
    }

    private var doneIDs: Set<Data.Element.ID> {
        Set(data.filter(isDone).map(\.id))
    }

    private var line: some View {
        HStack(spacing: 8) {
            if let title = style.doneTitle {
                Text(title).font(.footnote.weight(.medium))
            }
            Rectangle().frame(height: 1).opacity(0.6)
        }
        .foregroundStyle(style.muted)
        .padding(.horizontal, 4)
        .padding(.vertical, 4)
        .transition(.opacity)
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isHeader)
    }

    /// The open rows, then the Done line and the finished rows, as one run so every row animates to its new place.
    private var entries: [DoneSinksEntry<Data.Element>] {
        let sunk = { (item: Data.Element) in holding[item.id] ?? isDone(item) }
        let open = data.filter { !sunk($0) }
        let done = data.filter(sunk)
        var result = open.enumerated().map { DoneSinksEntry(id: AnyHashable($0.element.id), kind: .item($0.element, place: $0.offset)) }
        if !done.isEmpty {
            result.append(.init(id: "done-sinks.line", kind: .line))
        }
        result += done.enumerated().map { DoneSinksEntry(id: AnyHashable($0.element.id), kind: .item($0.element, place: open.count + $0.offset)) }
        return result
    }
}

private struct DoneSinksEntry<Element>: Identifiable {
    enum Kind {
        case line
        case item(Element, place: Int)
    }

    var id: AnyHashable
    var kind: Kind
}

private func doneSinksColor(light: UInt32, dark: UInt32) -> Color {
    Color(UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: - Example

private struct DoneSinksExampleTask: Identifiable {
    var id: String { title }
    var title: String
    var isDone = false
}

/// Five errands to check off.
private struct DoneSinksExample: View {
    @State private var tasks = [
        DoneSinksExampleTask(title: "Call the dentist"),
        DoneSinksExampleTask(title: "Renew passport"),
        DoneSinksExampleTask(title: "Water the plants"),
        DoneSinksExampleTask(title: "Send the invoice"),
        DoneSinksExampleTask(title: "Book a haircut"),
    ]

    var body: some View {
        ScrollView {
            VStack(spacing: 8) {
                DoneSinks(tasks, isDone: \.isDone) { task in
                    HStack(spacing: 12) {
                        Button {
                            if let index = tasks.firstIndex(where: { $0.id == task.id }) { tasks[index].isDone.toggle() }
                        } label: {
                            Image(systemName: task.isDone ? "checkmark.circle.fill" : "circle")
                                .font(.title2)
                                .foregroundStyle(task.isDone ? Color(red: 1, green: 0, blue: 0) : Color.secondary)
                        }
                        .buttonStyle(.plain)
                        .sensoryFeedback(.impact(weight: .light), trigger: task.isDone)
                        Text(task.title)
                        Spacer(minLength: 0)
                    }
                    .padding(12)
                    .background(.background, in: .rect(cornerRadius: 16, style: .continuous))
                }
            }
            .padding(20)
        }
        .fontWeight(.medium)
        .background(doneSinksColor(light: 0xF5F5F5, dark: 0x121212))
    }
}

#Preview("Light") {
    DoneSinksExample()
}

#Preview("Dark") {
    DoneSinksExample()
        .preferredColorScheme(.dark)
}
