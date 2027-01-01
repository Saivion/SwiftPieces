// swiftpieces:
// title: Flip Countdown
// description: "A split-flap countdown to any date, for a launch, a sale ending, an event or the next unlock. Each digit is a card split at a hinge: when it changes, the top half of the old digit falls over the hinge, darkening as it turns away, and the new digit's lower half swings down and lands with a small settle, casting a shadow on the card below. Changes cascade from seconds into minutes, hours and days. It ticks on its own from a TimelineView and reads as one sentence to VoiceOver."
// category: text
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-12-03"
// tags: [countdown, timer, flip, split-flap, clock, launch, sale, event, digits]

import SwiftUI

/// Sizes and colors for `FlipCountdown`.
public struct FlipCountdownStyle: Sendable {
    /// Digit size in points. The cards are sized from it.
    public var digitSize: CGFloat
    /// The card face.
    public var card: Color
    /// The digits.
    public var ink: Color
    /// The hairline at the hinge and around each card.
    public var edge: Color
    /// The unit names under each group. Clear hides them.
    public var label: Color
    /// How long one flip takes, in seconds.
    public var flipDuration: Double
    /// The digits of the last, fastest group (usually the seconds): the accent red `#FF0000`, the live count. Set it
    /// to `ink` for one colour throughout.
    public var live: Color

    public init(
        digitSize: CGFloat = 40,
        card: Color = Color(UIColor.secondarySystemGroupedBackground),
        ink: Color = Color(UIColor.label),
        edge: Color = Color(UIColor.separator),
        label: Color = Color(UIColor.tertiaryLabel),
        flipDuration: Double = 0.62,
        live: Color = Color(red: 1, green: 0, blue: 0)
    ) {
        self.digitSize = digitSize
        self.card = card
        self.ink = ink
        self.edge = edge
        self.label = label
        self.flipDuration = flipDuration
        self.live = live
    }

    public static let standard = FlipCountdownStyle()

    /// This style with other digits.
    fileprivate func withInk(_ ink: Color) -> FlipCountdownStyle {
        var copy = self
        copy.ink = ink
        return copy
    }
}

/// A split-flap countdown to `date`. It ticks every second on its own and stops at zero.
///
/// - Parameters:
///   - date: The moment it counts down to.
///   - units: Which groups to show, largest first. Time above the largest unit folds into it, so `[.hours, .minutes]`
///     shows 49 hours rather than 2 days and 1 hour.
///   - style: Sizes and colors.
///   - onFinish: Called once when the countdown reaches zero while on screen.
public struct FlipCountdown: View {
    public typealias Style = FlipCountdownStyle

    public enum Unit: CaseIterable, Sendable {
        case days, hours, minutes, seconds

        var seconds: Int {
            switch self {
            case .days: 86_400
            case .hours: 3_600
            case .minutes: 60
            case .seconds: 1
            }
        }

        var name: String {
            switch self {
            case .days: "days"
            case .hours: "hrs"
            case .minutes: "min"
            case .seconds: "sec"
            }
        }

        var spoken: String {
            switch self {
            case .days: "days"
            case .hours: "hours"
            case .minutes: "minutes"
            case .seconds: "seconds"
            }
        }
    }

    private let date: Date
    private let units: [Unit]
    private let style: Style
    private let onFinish: () -> Void

    public init(
        to date: Date,
        units: [Unit] = Unit.allCases,
        style: Style = .standard,
        onFinish: @escaping () -> Void = {}
    ) {
        self.date = date
        self.units = units.isEmpty ? [.seconds] : units
        self.style = style
        self.onFinish = onFinish
    }

    public var body: some View {
        TimelineView(.periodic(from: .now, by: 1)) { timeline in
            let values = Self.values(remaining: date.timeIntervalSince(timeline.date), units: units)
            HStack(alignment: .top, spacing: style.digitSize * 0.42) {
                ForEach(units.indices, id: \.self) { position in
                    let unit = units[position]
                    let value = values[position]
                    // The last group ticks every second, so its digits carry the accent red.
                    let digitStyle = position == units.count - 1 ? style.withInk(style.live) : style
                    VStack(spacing: style.digitSize * 0.2) {
                        HStack(spacing: style.digitSize * 0.1) {
                            let digits = Array(String(format: "%02d", value))
                            ForEach(digits.indices, id: \.self) { index in
                                // Keyed from the right, so a third day digit appears on the left without
                                // the others flipping.
                                FlipDigit(digit: digits[index], style: digitStyle)
                                    .id(digits.count - index)
                            }
                        }
                        if style.label != .clear {
                            Text(unit.name.uppercased())
                                .font(.system(size: max(9, style.digitSize * 0.26), weight: .medium))
                                .tracking(1)
                                .foregroundStyle(style.label)
                        }
                    }
                }
            }
            .onChange(of: values.allSatisfy { $0 == 0 }) { _, done in if done { onFinish() } }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Self.spoken(values: values, units: units))
            .accessibilityAddTraits(.updatesFrequently)
        }
        .fontWeight(.medium)
    }

    /// The remaining time split into the chosen units, the largest taking whatever is above it.
    private static func values(remaining: TimeInterval, units: [Unit]) -> [Int] {
        var rest = max(0, Int(remaining.rounded(.up)))
        return units.map { unit in
            let value = rest / unit.seconds
            rest -= value * unit.seconds
            return value
        }
    }

    private static func spoken(values: [Int], units: [Unit]) -> String {
        zip(units, values).map { "\($1) \($0.spoken)" }.joined(separator: ", ")
    }
}

/// One split-flap card. When `digit` changes it keeps the old one and runs the flip from 0 to 1.
private struct FlipDigit: View {
    let digit: Character
    let style: FlipCountdownStyle

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var from: Character?
    @State private var progress: Double = 1

    var body: some View {
        FlipCountdownCard(progress: progress, old: from ?? digit, new: digit, style: style)
            .onChange(of: digit) { old, _ in
                guard !reduceMotion else { return }
                // A change mid-flip starts from what is showing now.
                from = progress < 0.5 ? (from ?? old) : old
                var restart = Transaction()
                restart.disablesAnimations = true
                withTransaction(restart) { progress = 0 }
                withAnimation(.linear(duration: style.flipDuration)) { progress = 1 }
            }
    }
}

/// Draws a card mid-flip. Animatable, so each frame places both flaps and their shading from one progress value:
/// the old top half falls over the hinge in the first part, the new bottom half swings down and settles in the rest.
private struct FlipCountdownCard: View, Animatable {
    var progress: Double
    let old: Character
    let new: Character
    let style: FlipCountdownStyle

    nonisolated var animatableData: Double {
        get { progress }
        set { progress = newValue }
    }

    var body: some View {
        let width = style.digitSize * 0.86
        let height = style.digitSize * 1.28
        let radius = style.digitSize * 0.14
        let fall = min(1, progress / 0.45)
        let swing = max(0, (progress - 0.45) / 0.55)
        // Ease in as the top flap falls, then a damped settle as the bottom one lands.
        let topAngle = -90 * fall * fall
        let bottomAngle = progress < 0.45 ? 90 : 90 * Self.settle(swing)
        let flipping = progress < 1

        ZStack {
            VStack(spacing: 0) {
                half(new, top: true, width: width, height: height, radius: radius)
                half(flipping ? old : new, top: false, width: width, height: height, radius: radius)
                    .overlay {
                        // The falling flap's shadow on the lower card, deepest as it passes overhead.
                        UnevenRoundedRectangle(bottomLeadingRadius: radius, bottomTrailingRadius: radius, style: .continuous)
                            .fill(Color.black.opacity(flipping ? 0.22 * sin(min(1, progress / 0.8) * .pi) : 0))
                    }
            }
            if flipping {
                VStack(spacing: 0) {
                    if progress < 0.45 {
                        half(old, top: true, width: width, height: height, radius: radius)
                            .overlay {
                                UnevenRoundedRectangle(topLeadingRadius: radius, topTrailingRadius: radius, style: .continuous)
                                    .fill(Color.black.opacity(0.45 * fall))
                            }
                            .rotation3DEffect(.degrees(topAngle), axis: (1, 0, 0), anchor: .bottom, perspective: 0.5)
                    } else {
                        Color.clear.frame(width: width, height: height / 2)
                    }
                    if progress >= 0.45 {
                        half(new, top: false, width: width, height: height, radius: radius)
                            .overlay {
                                UnevenRoundedRectangle(bottomLeadingRadius: radius, bottomTrailingRadius: radius, style: .continuous)
                                    .fill(Color.black.opacity(0.4 * (1 - min(1, swing * 1.25))))
                            }
                            .rotation3DEffect(.degrees(bottomAngle), axis: (1, 0, 0), anchor: .top, perspective: 0.5)
                    } else {
                        Color.clear.frame(width: width, height: height / 2)
                    }
                }
            }
            // The hinge.
            Rectangle()
                .fill(style.edge)
                .frame(width: width, height: 1)
        }
        .frame(width: width, height: height)
    }

    /// One half of a card: the digit drawn full size and clipped to the top or bottom half.
    private func half(_ digit: Character, top: Bool, width: CGFloat, height: CGFloat, radius: CGFloat) -> some View {
        let shape = UnevenRoundedRectangle(
            topLeadingRadius: top ? radius : 0,
            bottomLeadingRadius: top ? 0 : radius,
            bottomTrailingRadius: top ? 0 : radius,
            topTrailingRadius: top ? radius : 0,
            style: .continuous
        )
        return Text(String(digit))
            .font(.system(size: style.digitSize, weight: .regular).monospacedDigit())
            .foregroundStyle(style.ink)
            .frame(width: width, height: height)
            .frame(width: width, height: height / 2, alignment: top ? .top : .bottom)
            .clipped()
            .background(style.card, in: shape)
            .overlay { shape.stroke(style.edge, lineWidth: 0.5) }
            .clipShape(shape)
    }

    /// 1 down to 0 with a small overshoot past flat and back, like a flap slapping onto the stack.
    private static func settle(_ t: Double) -> Double {
        let t = min(max(t, 0), 1)
        let eased = 1 - pow(1 - t, 3)
        let wobble = sin(t * .pi * 2.2) * 0.07 * (1 - t)
        return 1 - eased - wobble
    }
}

// MARK: - Example

/// Counts down to the first of next month at midnight.
private struct FlipCountdownExample: View {
    private let launch: Date = {
        let calendar = Calendar.current
        let start = calendar.date(from: calendar.dateComponents([.year, .month], from: .now)) ?? .now
        return calendar.date(byAdding: .month, value: 1, to: start) ?? .now.addingTimeInterval(86_400)
    }()

    var body: some View {
        VStack(spacing: 18) {
            HStack(spacing: 6) {
                Text("Launches in")
                    .foregroundStyle(.secondary)
                Text(launch, format: .dateTime.month(.abbreviated).day())
                    .foregroundStyle(.primary)
            }
            .font(.subheadline)
            FlipCountdown(to: launch)
        }
        .fontWeight(.medium)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(UIColor { @Sendable traits in
            traits.userInterfaceStyle == .dark ? UIColor(red: 0.071, green: 0.071, blue: 0.071, alpha: 1) : UIColor(red: 0.961, green: 0.961, blue: 0.961, alpha: 1)
        }))
    }
}

#Preview("Light") {
    FlipCountdownExample()
}

#Preview("Dark") {
    FlipCountdownExample()
        .preferredColorScheme(.dark)
}
