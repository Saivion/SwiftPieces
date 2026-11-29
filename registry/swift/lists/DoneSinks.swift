// swiftpieces:
// title: Done Sinks
// description: "Checking things off for the list you already have. Tap the check and it fills red with a haptic, the title strikes through, then a beat later the row sinks below a Done line while the rows under it move up to fill its place. Uncheck it and it rises back. For to-dos, shopping lists, habits and checklists. It takes the place of your ForEach, with your own rows inside."
// category: lists
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-12-26"
// tags: [todo, checklist, done, complete, checkbox, list, strikethrough, animation]

import SwiftUI
import UIKit

/// Colors, title and timing of a `DoneSinks` list. `.standard` is the house palette.
public struct DoneSinksStyle: Sendable {
    /// The filled check.
    public var accent: Color
    /// The tick on the filled check.
    public var ink: Color
    /// The ring of an empty check, the Done title and its line.
    public var muted: Color
    /// The title of the line the finished rows sink below, or `nil` for a bare line.
    public var doneTitle: String?
    /// How long a checked row waits, struck through, before it sinks, in seconds.
    public var pause: Double
    /// The delay between one moving row and the next, in seconds.
    public var stagger: Double

    /// Pass only what you want to change; `nil` keeps the house value.
    public init(accent: Color? = nil, ink: Color? = nil, muted: Color? = nil, doneTitle: String? = "Done", pause: Double = 0.45, stagger: Double = 0.03) {
        self.accent = accent ?? Color(red: 1, green: 0, blue: 0)
        self.ink = ink ?? Color(red: 0.078, green: 0.078, blue: 0.078)
        self.muted = muted ?? doneSinksColor(light: 0xB3B1AC, dark: 0x6F6D69)
        self.doneTitle = doneTitle
        self.pause = pause
        self.stagger = stagger
    }

    public static let standard = DoneSinksStyle()
}

/// The rows of a checklist, with the finished ones below a Done line. Check a row and its title strikes through,
/// then it sinks below the line as the rest move up. Use it where your `ForEach` was, and place the `check` the
/// row closure hands you wherever the row's checkbox goes.
///
/// ```swift
/// ScrollView {
///     VStack {
///         DoneSinks(tasks, isDone: \.isDone) { task in
///             if let i = tasks.firstIndex(where: { $0.id == task.id }) { tasks[i].isDone.toggle() }
///         } row: { task, check in
///             HStack { check; Text(task.title) }
///         }
///     }
/// }
/// ```
///
/// - Parameters:
///   - data: All the items, in their usual order. Each group keeps that order.
///   - isDone: Whether an item is finished.
///   - style: Colors, title and timing. Defaults to the house values.
///   - toggle: Marks an item done or not done in your data. It runs inside the piece's animation, after the pause.
///   - row: The row for an item, given the check button to place in it.
public struct DoneSinks<Data: RandomAccessCollection, Row: View>: View where Data.Element: Identifiable {
    private let data: Data
    private let isDone: (Data.Element) -> Bool
    private let style: DoneSinksStyle
    private let toggle: (Data.Element) -> Void
    private let row: (Data.Element, DoneSinksCheck) -> Row

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// Rows that were tapped and show their new state, waiting out the pause before they move.
    @State private var flipping: Set<Data.Element.ID> = []

    public init(_ data: Data, isDone: KeyPath<Data.Element, Bool>, style: DoneSinksStyle = .standard, toggle: @escaping (Data.Element) -> Void, @ViewBuilder row: @escaping (Data.Element, DoneSinksCheck) -> Row) {
        self.data = data
        self.isDone = { $0[keyPath: isDone] }
        self.style = style
        self.toggle = toggle
        self.row = row
    }

    public var body: some View {
        ForEach(entries) { entry in
            switch entry.kind {
            case .line:
                line
            case .item(let item, place: let place):
                rowView(item, place: place)
            }
        }
    }

    private var line: some View {
        HStack(spacing: 8) {
            if let title = style.doneTitle {
                Text(title).font(.footnote.weight(.semibold))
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

    private func rowView(_ item: Data.Element, place: Int) -> some View {
        let shown = isDone(item) != flipping.contains(item.id)
        let check = DoneSinksCheck(isOn: shown, style: style) { flip(item) }
        return row(item, check)
            .strikethrough(shown, color: style.muted)
            .foregroundStyle(shown ? HierarchicalShapeStyle.secondary : .primary)
            .animation(.easeOut(duration: 0.2), value: shown)
            // Each row moves a beat after the one above it, so the rest read as closing the gap.
            .transaction(value: place) { transaction in
                guard !reduceMotion else { return }
                transaction.animation = transaction.animation?.delay(Double(min(place, 8)) * style.stagger)
            }
            .accessibilityAction(named: shown ? "Mark as not done" : "Mark as done") { flip(item) }
    }

    private func flip(_ item: Data.Element) {
        guard !flipping.contains(item.id) else { return }
        flipping.insert(item.id)
        let id = item.id
        Task {
            // The tick and the strike land first; the row sinks once people have seen them.
            try? await Task.sleep(for: .seconds(reduceMotion ? 0.15 : style.pause))
            withAnimation(reduceMotion ? .easeInOut(duration: 0.25) : .spring(duration: 0.55, bounce: 0.14)) {
                if let current = data.first(where: { $0.id == id }) { toggle(current) }
                flipping.remove(id)
            }
        }
    }

    /// The open rows, then the Done line and the finished rows, as one run so every row animates to its new place.
    private var entries: [DoneSinksEntry<Data.Element>] {
        let open = data.filter { !isDone($0) }
        let done = data.filter(isDone)
        var result = open.enumerated().map { DoneSinksEntry(id: AnyHashable($0.element.id), kind: .item($0.element, place: $0.offset)) }
        if !done.isEmpty {
            result.append(.init(id: "done-sinks.line", kind: .line))
        }
        result += done.enumerated().map { DoneSinksEntry(id: AnyHashable($0.element.id), kind: .item($0.element, place: open.count + $0.offset)) }
        return result
    }
}

/// The checkbox of one `DoneSinks` row: an empty ring that fills red with a tick, with a haptic. Place it in your row.
public struct DoneSinksCheck: View {
    let isOn: Bool
    let style: DoneSinksStyle
    let action: () -> Void

    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    public var body: some View {
        Button(action: action) {
            ZStack {
                Circle().strokeBorder(style.muted, lineWidth: 2).opacity(isOn ? 0 : 1)
                Circle().fill(style.accent).scaleEffect(isOn ? 1 : 0.4).opacity(isOn ? 1 : 0)
                Image(systemName: "checkmark")
                    .font(.system(size: 11, weight: .heavy))
                    .foregroundStyle(style.ink)
                    .scaleEffect(isOn ? 1 : 0.5)
                    .opacity(isOn ? 1 : 0)
            }
            .frame(width: 24, height: 24)
            .padding(10)
            .contentShape(.rect)
            .padding(-10)
        }
        .buttonStyle(.plain)
        .animation(reduceMotion ? .easeOut(duration: 0.2) : .spring(duration: 0.48, bounce: 0.48), value: isOn)
        .sensoryFeedback(.impact(weight: .light), trigger: isOn)
        .accessibilityLabel("Done")
        .accessibilityValue(isOn ? "Checked" : "Not checked")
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
                    if let index = tasks.firstIndex(where: { $0.id == task.id }) { tasks[index].isDone.toggle() }
                } row: { task, check in
                    HStack(spacing: 12) {
                        check
                        Text(task.title)
                        Spacer(minLength: 0)
                    }
                    .padding(12)
                    .background(.background, in: .rect(cornerRadius: 16, style: .continuous))
                }
            }
            .padding(20)
        }
        .fontWeight(.semibold)
        .background(doneSinksColor(light: 0xF3F2EE, dark: 0x121212))
    }
}

#Preview("Light") {
    DoneSinksExample()
}

#Preview("Dark") {
    DoneSinksExample()
        .preferredColorScheme(.dark)
}
