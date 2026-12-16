// swiftpieces:
// title: Section Fold
// description: "Foldable sections for a long list. Tap a section's title and its rows fold up into it as a neat stack of cards with a red count, while the sections below slide up to meet it. Tap the title or the stack and the cards deal back out, one after another. For lists grouped by day, project or status. It takes the place of a Section and its ForEach, with your own rows inside."
// category: lists
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-11-30"
// tags: [section, collapse, expand, fold, group, list, stack, disclosure, animation]

import SwiftUI
import UIKit

/// Colors and spacing of a `SectionFold`. `.standard` is the house palette.
public struct SectionFoldStyle: Sendable {
    /// The count badge on a folded section.
    public var accent: Color
    /// The text on the count badge.
    public var ink: Color
    /// The section title and its chevron.
    public var label: Color
    /// The gap between rows when the section is open.
    public var spacing: CGFloat
    /// How much of each card behind the first shows when the section is folded.
    public var peek: CGFloat
    /// The delay between one row and the next as they fold or deal out, in seconds.
    public var stagger: Double

    /// Pass only what you want to change; `nil` keeps the house value.
    public init(accent: Color? = nil, ink: Color? = nil, label: Color? = nil, spacing: CGFloat = 8, peek: CGFloat = 6, stagger: Double = 0.035) {
        self.accent = accent ?? Color.primary
        self.ink = ink ?? Color(uiColor: .systemBackground)
        self.label = label ?? Color.secondary
        self.spacing = spacing
        self.peek = peek
        self.stagger = stagger
    }

    public static let standard = SectionFoldStyle()
}

/// A titled group of rows that folds into a stack of cards. Tap the title to fold or open it. Use it where a
/// `Section` and its `ForEach` were, one per group, inside a `VStack` or `LazyVStack`.
///
/// ```swift
/// ScrollView {
///     VStack(spacing: 16) {
///         SectionFold("Today", events) { EventRow($0) }
///         SectionFold("Earlier", older, isFolded: $earlierFolded) { EventRow($0) }
///     }
/// }
/// ```
///
/// - Parameters:
///   - title: The section title.
///   - data: The section's items, in order.
///   - isFolded: Whether the section is folded. Leave it out and the section keeps its own state, open at first.
///   - style: Colors, spacing and timing. Defaults to the house values.
///   - row: The row for an item. Give it an opaque background, so the cards stack cleanly.
public struct SectionFold<Data: RandomAccessCollection, Row: View>: View where Data.Element: Identifiable {
    private let title: String
    private let data: Data
    private let external: Binding<Bool>?
    private let style: SectionFoldStyle
    private let row: (Data.Element) -> Row

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var own = false

    public init(_ title: String, _ data: Data, isFolded: Binding<Bool>? = nil, style: SectionFoldStyle = .standard, @ViewBuilder row: @escaping (Data.Element) -> Row) {
        self.title = title
        self.data = data
        self.external = isFolded
        self.style = style
        self.row = row
    }

    private var folded: Bool { external?.wrappedValue ?? own }

    public var body: some View {
        let count = data.count
        VStack(alignment: .leading, spacing: 8) {
            header(count: count)
            SectionFoldLayout(folded: folded, spacing: style.spacing, peek: style.peek) {
                ForEach(Array(data.enumerated()), id: \.element.id) { index, item in
                    let depth = folded ? min(index, 3) : 0
                    row(item)
                        .scaleEffect(1 - CGFloat(depth) * 0.04, anchor: .bottom)
                        .opacity(folded && index > 2 ? 0 : 1)
                        .zIndex(Double(-index))
                        // Open: the cards deal out top first. Fold: the bottom ones tuck in first.
                        .transaction(value: folded) { transaction in
                            guard !reduceMotion else { return }
                            let step = folded ? max(min(count, 6) - 1 - index, 0) : min(index, 6)
                            transaction.animation = transaction.animation?.delay(Double(step) * style.stagger)
                        }
                }
            }
            .allowsHitTesting(!folded)
            .accessibilityHidden(folded)
            .overlay {
                if folded {
                    Color.clear.contentShape(.rect).onTapGesture(perform: toggle)
                }
            }
        }
        .sensoryFeedback(.selection, trigger: folded)
    }

    private func header(count: Int) -> some View {
        Button(action: toggle) {
            HStack(spacing: 6) {
                Image(systemName: "chevron.down")
                    .font(.system(size: 12, weight: .medium))
                    .rotationEffect(.degrees(folded ? -90 : 0))
                Text(title)
                Spacer(minLength: 0)
                if folded {
                    Text("\(count)")
                        .font(.caption.weight(.medium).monospacedDigit())
                        .foregroundStyle(style.ink)
                        .padding(.horizontal, 8)
                        .padding(.vertical, 2)
                        .background(style.accent, in: PieceSquircle())
                        .transition(.scale(scale: 0.5).combined(with: .opacity))
                }
            }
            .font(.footnote.weight(.medium))
            .foregroundStyle(style.label)
            .padding(.horizontal, 4)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(title)
        .accessibilityValue(folded ? "Folded, \(count) items" : "\(count) items")
        .accessibilityHint(folded ? "Opens the section" : "Folds the section")
        .accessibilityAddTraits(.isHeader)
    }

    private func toggle() {
        let animation: Animation = reduceMotion ? .easeInOut(duration: 0.25) : .spring(duration: 0.5, bounce: 0.16)
        withAnimation(animation) {
            if let external { external.wrappedValue.toggle() } else { own.toggle() }
        }
    }
}

/// Stacks its rows down the page when open, and as a deck of cards, each peeking out under the one before, when folded.
private struct SectionFoldLayout: Layout {
    var folded: Bool
    var spacing: CGFloat
    var peek: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.width ?? subviews.map { $0.sizeThatFits(.unspecified).width }.max() ?? 0
        let heights = subviews.map { $0.sizeThatFits(ProposedViewSize(width: width, height: nil)).height }
        guard let first = heights.first else { return CGSize(width: width, height: 0) }
        if folded {
            return CGSize(width: width, height: first + CGFloat(min(heights.count - 1, 2)) * peek)
        }
        return CGSize(width: width, height: heights.reduce(0, +) + spacing * CGFloat(heights.count - 1))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let child = ProposedViewSize(width: bounds.width, height: nil)
        let firstHeight = subviews.first?.sizeThatFits(child).height ?? 0
        var y = bounds.minY
        for (index, subview) in subviews.enumerated() {
            let height = subview.sizeThatFits(child).height
            if folded {
                // Every card ends `peek` below the one in front of it, so their bottom edges show as a stack.
                let bottom = bounds.minY + firstHeight + CGFloat(min(index, 2)) * peek
                subview.place(at: CGPoint(x: bounds.minX, y: bottom - height), anchor: .topLeading, proposal: child)
            } else {
                subview.place(at: CGPoint(x: bounds.minX, y: y), anchor: .topLeading, proposal: child)
                y += height + spacing
            }
        }
    }
}

private func sectionFoldColor(light: UInt32, dark: UInt32) -> Color {
    Color(UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: - Example

private struct SectionFoldExampleEvent: Identifiable {
    var id: String { title }
    var title: String
    var time: String
    var color: Color
}

/// A day planner in two sections. Tap a title to fold it.
private struct SectionFoldExample: View {
    private let today = [
        SectionFoldExampleEvent(title: "Standup notes", time: "9:30", color: Color(uiColor: .systemGray3)),
        SectionFoldExampleEvent(title: "Lunch with Ana", time: "12:30", color: Color(uiColor: .systemGray5)),
        SectionFoldExampleEvent(title: "Gym", time: "18:00", color: Color(uiColor: .systemGray4)),
    ]
    private let earlier = [
        SectionFoldExampleEvent(title: "Dentist", time: "Mon", color: Color(uiColor: .systemGray2)),
        SectionFoldExampleEvent(title: "Car service", time: "Sat", color: Color(uiColor: .systemGray4)),
        SectionFoldExampleEvent(title: "Haircut", time: "Fri", color: Color(uiColor: .systemGray3)),
    ]

    var body: some View {
        ScrollView {
            VStack(spacing: 20) {
                SectionFold("Today", today) { event in row(event) }
                SectionFold("Earlier", earlier) { event in row(event) }
            }
            .padding(20)
        }
        .fontWeight(.medium)
        .background(sectionFoldColor(light: 0xF5F5F5, dark: 0x121212))
    }

    private func row(_ event: SectionFoldExampleEvent) -> some View {
        HStack(spacing: 12) {
            RoundedRectangle(cornerRadius: 8, style: .continuous).fill(event.color).frame(width: 28, height: 28)
            Text(event.title)
            Spacer(minLength: 0)
            Text(event.time).font(.caption.weight(.medium)).foregroundStyle(.secondary)
        }
        .padding(12)
        .background(.background, in: .rect(cornerRadius: 16, style: .continuous))
    }
}

#Preview("Light") {
    SectionFoldExample()
}

#Preview("Dark") {
    SectionFoldExample()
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

// MARK: - Piece liquid
//
// The SwiftPieces liquid glass language: glass shapes that merge through a neck, bubbles that bud out of
// and melt back into each other, and the frosted fallback before iOS 26. Each piece carries a copy of only
// the parts it uses, so this file stands alone. Generated from registry/foundation/PieceLiquid.swift in the
// SwiftPieces repo; edit it there, not here. The rules are in LIQUID_GLASS.md.
// swiftpieces-liquid: 1.9.0 (squircle)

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
