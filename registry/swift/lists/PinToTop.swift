// swiftpieces:
// title: Pin to Top
// description: "Pinning for the list you already have. Long-press a row and it lifts off the list, flies up into a Pinned section that opens at the top, and the rows it left close the gap behind it. Long-press again and it flies home to its place. For notes, chats, mail and saved items. It takes the place of your ForEach, with your own rows inside."
// category: lists
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-11-30"
// tags: [pin, favorite, list, long press, sections, reorder, animation]

import SwiftUI
import UIKit

/// Colors, titles and motion of a `PinToTop` list. `.standard` is the house palette.
public struct PinToTopStyle: Sendable {
    /// The pin badge on a pinned row.
    public var accent: Color
    /// The glyph on the pin badge.
    public var ink: Color
    /// The section titles.
    public var label: Color
    /// The title above the pinned rows.
    public var pinnedTitle: String
    /// A title above the other rows while anything is pinned, or `nil` for none.
    public var othersTitle: String?
    /// How long a press takes to pin, in seconds.
    public var pressDuration: Double
    /// How much a row grows while it travels.
    public var lift: CGFloat
    /// The delay between one moving row and the next, in seconds.
    public var stagger: Double

    /// Pass only what you want to change; `nil` keeps the house value.
    public init(accent: Color? = nil, ink: Color? = nil, label: Color? = nil, pinnedTitle: String = "Pinned", othersTitle: String? = nil, pressDuration: Double = 0.4, lift: CGFloat = 1.035, stagger: Double = 0.03) {
        self.accent = accent ?? Color(red: 1, green: 0, blue: 0)
        self.ink = ink ?? Color(red: 0.078, green: 0.078, blue: 0.078)
        self.label = label ?? Color.secondary
        self.pinnedTitle = pinnedTitle
        self.othersTitle = othersTitle
        self.pressDuration = pressDuration
        self.lift = lift
        self.stagger = stagger
    }

    public static let standard = PinToTopStyle()
}

/// The rows of a list, with the pinned ones in a section at the top. Long-press a row to pin or unpin it: it lifts,
/// flies to its new place, and the rows around it close the gap. Use it where your `ForEach` was.
///
/// ```swift
/// ScrollView {
///     VStack {
///         PinToTop(notes, isPinned: \.isPinned) { note in
///             if let i = notes.firstIndex(where: { $0.id == note.id }) { notes[i].isPinned.toggle() }
///         } row: { note in
///             NoteRow(note)
///         }
///     }
/// }
/// ```
///
/// - Parameters:
///   - data: All the items, in their usual order. Pinned rows keep that order among themselves.
///   - isPinned: Whether an item is pinned.
///   - style: Colors, titles and timing. Defaults to the house values.
///   - toggle: Pins or unpins an item in your data. It runs inside the piece's animation.
///   - row: The row for an item.
public struct PinToTop<Data: RandomAccessCollection, Row: View>: View where Data.Element: Identifiable {
    private let data: Data
    private let isPinned: (Data.Element) -> Bool
    private let style: PinToTopStyle
    private let toggle: (Data.Element) -> Void
    private let row: (Data.Element) -> Row

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var lifted: Data.Element.ID?

    public init(_ data: Data, isPinned: KeyPath<Data.Element, Bool>, style: PinToTopStyle = .standard, toggle: @escaping (Data.Element) -> Void, @ViewBuilder row: @escaping (Data.Element) -> Row) {
        self.data = data
        self.isPinned = { $0[keyPath: isPinned] }
        self.style = style
        self.toggle = toggle
        self.row = row
    }

    public var body: some View {
        ForEach(entries) { entry in
            switch entry.kind {
            case .title(let text):
                Text(text)
                    .font(.footnote.weight(.semibold))
                    .foregroundStyle(style.label)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal, 4)
                    .padding(.top, 6)
                    .transition(.opacity)
                    .accessibilityAddTraits(.isHeader)
            case .item(let item, place: let place, pinned: let pinned):
                rowView(item, place: place, pinned: pinned)
            }
        }
    }

    private func rowView(_ item: Data.Element, place: Int, pinned: Bool) -> some View {
        let up = lifted == item.id
        return row(item)
            .overlay(alignment: .topTrailing) {
                if pinned {
                    Image(systemName: "pin.fill")
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundStyle(style.ink)
                        .frame(width: 22, height: 22)
                        .background(style.accent, in: .circle)
                        .offset(x: 5, y: -5)
                        .transition(.scale(scale: 0.4).combined(with: .opacity))
                        .accessibilityHidden(true)
                }
            }
            .scaleEffect(up ? style.lift : 1)
            .shadow(color: .black.opacity(up ? 0.16 : 0), radius: up ? 14 : 0, y: up ? 8 : 0)
            .zIndex(up ? 1 : 0)
            // Each row moves a beat after the one above it, so the rows read as closing a gap, not reloading.
            .transaction(value: place) { transaction in
                guard !reduceMotion, lifted != item.id else { return }
                transaction.animation = transaction.animation?.delay(Double(min(place, 8)) * style.stagger)
            }
            .onLongPressGesture(minimumDuration: style.pressDuration) {
                pin(item)
            } onPressingChanged: { pressing in
                guard !reduceMotion else { return }
                if pressing {
                    // The row rises under the finger for as long as the press takes to pin.
                    withAnimation(.spring(duration: style.pressDuration, bounce: 0)) { lifted = item.id }
                } else {
                    // Let go: the row lands once it has flown to its place, or right where it is if it never pinned.
                    Task {
                        try? await Task.sleep(for: .milliseconds(420))
                        guard lifted == item.id else { return }
                        withAnimation(.spring(duration: 0.42, bounce: 0.38)) { lifted = nil }
                    }
                }
            }
            .accessibilityAction(named: pinned ? "Unpin" : "Pin") { pin(item) }
            .accessibilityValue(pinned ? "Pinned" : "")
    }

    private func pin(_ item: Data.Element) {
        UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        withAnimation(reduceMotion ? .easeInOut(duration: 0.25) : .spring(duration: 0.55, bounce: 0.14)) {
            toggle(item)
        }
    }

    /// The pinned title and rows, then the others' title and rows, as one run so every row animates to its new place.
    private var entries: [PinToTopEntry<Data.Element>] {
        let pinned = data.filter(isPinned)
        let others = data.filter { !isPinned($0) }
        var result: [PinToTopEntry<Data.Element>] = []
        if !pinned.isEmpty {
            result.append(.init(id: "pin-to-top.pinned", kind: .title(style.pinnedTitle)))
        }
        for (place, item) in pinned.enumerated() {
            result.append(.init(id: AnyHashable(item.id), kind: .item(item, place: place, pinned: true)))
        }
        if !pinned.isEmpty, let title = style.othersTitle, !others.isEmpty {
            result.append(.init(id: "pin-to-top.others", kind: .title(title)))
        }
        for (place, item) in others.enumerated() {
            result.append(.init(id: AnyHashable(item.id), kind: .item(item, place: pinned.count + place, pinned: false)))
        }
        return result
    }
}

private struct PinToTopEntry<Element>: Identifiable {
    enum Kind {
        case title(String)
        case item(Element, place: Int, pinned: Bool)
    }

    var id: AnyHashable
    var kind: Kind
}

private func pinToTopColor(light: UInt32, dark: UInt32) -> Color {
    Color(UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: - Example

private struct PinToTopExampleNote: Identifiable {
    var id: String { title }
    var title: String
    var detail: String
    var color: Color
    var isPinned = false
}

/// Five notes. Long-press one to pin it.
private struct PinToTopExample: View {
    @State private var notes = [
        PinToTopExampleNote(title: "Groceries", detail: "Eggs, oat milk, lemons", color: Color(red: 0.18, green: 0.545, blue: 1)),
        PinToTopExampleNote(title: "Trip ideas", detail: "Porto, Kyoto", color: Color(red: 1, green: 0.761, blue: 0.102)),
        PinToTopExampleNote(title: "Wi-Fi password", detail: "Home network", color: Color(red: 0, green: 0.769, blue: 0.655)),
        PinToTopExampleNote(title: "Book club", detail: "Chapter 9 by Thursday", color: Color(red: 1, green: 0, blue: 0.361)),
        PinToTopExampleNote(title: "Packing list", detail: "14 items", color: Color(red: 1, green: 0.541, blue: 0.122)),
    ]

    var body: some View {
        ScrollView {
            VStack(spacing: 8) {
                PinToTop(notes, isPinned: \.isPinned, style: .init(othersTitle: "Notes")) { note in
                    if let index = notes.firstIndex(where: { $0.id == note.id }) { notes[index].isPinned.toggle() }
                } row: { note in
                    HStack(spacing: 12) {
                        RoundedRectangle(cornerRadius: 8, style: .continuous).fill(note.color).frame(width: 28, height: 28)
                        VStack(alignment: .leading, spacing: 2) {
                            Text(note.title)
                            Text(note.detail).font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                        }
                        Spacer(minLength: 0)
                    }
                    .padding(12)
                    .background(.background, in: .rect(cornerRadius: 16, style: .continuous))
                }
            }
            .padding(20)
        }
        .fontWeight(.semibold)
        .background(pinToTopColor(light: 0xF3F2EE, dark: 0x121212))
    }
}

#Preview("Light") {
    PinToTopExample()
}

#Preview("Dark") {
    PinToTopExample()
        .preferredColorScheme(.dark)
}
