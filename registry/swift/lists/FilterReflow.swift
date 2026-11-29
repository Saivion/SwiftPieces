// swiftpieces:
// title: Filter Reflow
// description: "Live filtering for the list and search field you already have. As people type, rows that stop matching fold away, the ones that still match slide up into the gap a beat after each other, and the matching letters light up red. Clear the field and everything flows back where it was. It takes the place of your ForEach, with your own rows inside."
// category: lists
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-12-26"
// tags: [filter, search, list, searchable, highlight, animation, results]

import SwiftUI
import UIKit

/// Colors and motion of a `FilterReflow` list. `.standard` is the house palette.
public struct FilterReflowStyle: Sendable {
    /// The matching letters in a `FilterReflowText`.
    public var highlight: Color
    /// How small a row gets as it folds away.
    public var fold: CGFloat
    /// The delay between one moving row and the next, in seconds.
    public var stagger: Double

    /// Pass only what you want to change; `nil` keeps the house value.
    public init(highlight: Color? = nil, fold: CGFloat = 0.94, stagger: Double = 0.035) {
        self.highlight = highlight ?? Color(red: 1, green: 0, blue: 0)
        self.fold = fold
        self.stagger = stagger
    }

    public static let standard = FilterReflowStyle()
}

/// The rows of a list, filtered live by a search query. Rows that stop matching fold away and the rest slide up
/// into place, one after another, on the house spring. Use it where your `ForEach` was.
///
/// ```swift
/// @State private var query = ""
///
/// ScrollView {
///     LazyVStack {
///         FilterReflow(notes, query: query, on: \.title) { note in
///             NoteRow(note)   // show the title with FilterReflowText(note.title, query: query)
///         }
///     }
/// }
/// .searchable(text: $query)
/// ```
///
/// - Parameters:
///   - data: All the items, in the order to show them.
///   - query: What people typed. Empty shows everything. Matching ignores case and accents.
///   - text: The text of an item to match against, such as its title.
///   - style: The fold and the stagger. Defaults to the house values.
///   - content: The row for an item.
public struct FilterReflow<Data: RandomAccessCollection, Content: View>: View where Data.Element: Identifiable {
    private let data: Data
    private let query: String
    private let text: (Data.Element) -> String
    private let style: FilterReflowStyle
    private let content: (Data.Element) -> Content

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// The query the rows show. It follows `query` inside an animated transaction, so every row that leaves,
    /// arrives or moves animates, wherever the query comes from.
    @State private var shown: String

    public init(_ data: Data, query: String, on text: KeyPath<Data.Element, String>, style: FilterReflowStyle = .standard, @ViewBuilder content: @escaping (Data.Element) -> Content) {
        self.init(data, query: query, text: { $0[keyPath: text] }, style: style, content: content)
    }

    public init(_ data: Data, query: String, text: @escaping (Data.Element) -> String, style: FilterReflowStyle = .standard, @ViewBuilder content: @escaping (Data.Element) -> Content) {
        self.data = data
        self.query = query
        self.text = text
        self.style = style
        self.content = content
        _shown = State(initialValue: query)
    }

    public var body: some View {
        let showAll = filterReflowTrim(shown).isEmpty
        let matches = data.filter { showAll || filterReflowRange(of: shown, in: text($0)) != nil }
        ForEach(Array(matches.enumerated()), id: \.element.id) { index, item in
            content(item)
                .transition(fold)
                // Each row slides a beat after the one above it, so the list reads as rows closing a gap.
                .transaction(value: index) { transaction in
                    guard !reduceMotion else { return }
                    transaction.animation = transaction.animation?.delay(Double(min(index, 8)) * style.stagger)
                }
        }
        .onChange(of: query) { _, new in
            withAnimation(reduceMotion ? .easeInOut(duration: 0.2) : .spring(duration: 0.5, bounce: 0.14)) { shown = new }
        }
    }

    private var fold: AnyTransition {
        reduceMotion ? .opacity : .scale(scale: style.fold, anchor: .top).combined(with: .opacity)
    }
}

/// Text with the part that matches a search query in red. Pair it with `FilterReflow`, passing the same query.
///
/// ```swift
/// FilterReflowText(note.title, query: query)
///     .font(.body.weight(.semibold))
/// ```
public struct FilterReflowText: View {
    private let text: String
    private let query: String
    private let style: FilterReflowStyle

    public init(_ text: String, query: String, style: FilterReflowStyle = .standard) {
        self.text = text
        self.query = query
        self.style = style
    }

    public var body: some View {
        Text(attributed)
    }

    private var attributed: AttributedString {
        var result = AttributedString(text)
        guard let match = filterReflowRange(of: query, in: text),
              let range = Range(match, in: result) else { return result }
        result[range].foregroundColor = style.highlight
        return result
    }
}

private func filterReflowTrim(_ query: String) -> String {
    query.trimmingCharacters(in: .whitespacesAndNewlines)
}

/// Where `query` first appears in `text`, ignoring case and accents. `nil` when it doesn't, or the query is empty.
private func filterReflowRange(of query: String, in text: String) -> Range<String.Index>? {
    let needle = filterReflowTrim(query)
    guard !needle.isEmpty else { return nil }
    return text.range(of: needle, options: [.caseInsensitive, .diacriticInsensitive])
}

private func filterReflowColor(light: UInt32, dark: UInt32) -> Color {
    Color(UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: - Example

private struct FilterReflowExampleNote: Identifiable {
    var id: String { title }
    var title: String
    var detail: String
    var color: Color
}

/// Five notes and a search field.
private struct FilterReflowExample: View {
    @State private var query = ""
    private let notes = [
        FilterReflowExampleNote(title: "Rent receipt", detail: "March · PDF", color: Color(red: 0.18, green: 0.545, blue: 1)),
        FilterReflowExampleNote(title: "Recipes", detail: "12 saved", color: Color(red: 1, green: 0.761, blue: 0.102)),
        FilterReflowExampleNote(title: "Flight to Lisbon", detail: "Itinerary", color: Color(red: 0, green: 0.769, blue: 0.655)),
        FilterReflowExampleNote(title: "Reading list", detail: "8 books", color: Color(red: 1, green: 0, blue: 0.361)),
        FilterReflowExampleNote(title: "Tax return", detail: "Draft", color: Color(red: 1, green: 0.541, blue: 0.122)),
    ]

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 8) {
                    FilterReflow(notes, query: query, on: \.title) { note in
                        HStack(spacing: 12) {
                            RoundedRectangle(cornerRadius: 8, style: .continuous).fill(note.color).frame(width: 28, height: 28)
                            VStack(alignment: .leading, spacing: 2) {
                                FilterReflowText(note.title, query: query)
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
            .background(filterReflowColor(light: 0xF3F2EE, dark: 0x121212))
            .navigationTitle("Notes")
            .searchable(text: $query)
        }
    }
}

#Preview("Light") {
    FilterReflowExample()
}

#Preview("Dark") {
    FilterReflowExample()
        .preferredColorScheme(.dark)
}
