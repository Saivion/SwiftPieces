// swiftpieces:
// title: Reschedule Drag
// description: "A day of events you move by dragging. Press and hold an event and it lifts off the grid; drag it and it snaps to quarter hours with its new time showing on it as you go, while a dashed ghost marks where it was. Let go and it lands with a settle and writes the new start and end into your binding, keeping its length. VoiceOver can move it a step at a time."
// category: lists
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-12-15"
// tags: [calendar, schedule, events, drag, reschedule, day, timeline, planner, booking, snap]

import SwiftUI
import UIKit

/// One event in a `RescheduleDrag` day.
public struct RescheduleEvent: Identifiable, Hashable, Sendable {
    public var id: String
    public var title: String
    public var start: Date
    public var end: Date
    /// Whether people can drag it. Fixed events still show, without the lift.
    public var movable: Bool

    public init(id: String? = nil, title: String, start: Date, end: Date, movable: Bool = true) {
        self.id = id ?? "\(title)-\(start.timeIntervalSinceReferenceDate)"
        self.title = title
        self.start = start
        self.end = end
        self.movable = movable
    }
}

/// Layout and colors of a `RescheduleDrag`. `.standard` is the house palette.
public struct RescheduleDragStyle: Sendable {
    /// The height of one hour, in points.
    public var hourHeight: CGFloat
    /// The step a dragged event snaps to, in minutes.
    public var snapMinutes: Int
    /// Hour labels and grid lines.
    public var grid: Color
    /// The fill of events at rest.
    public var event: Color
    /// The event being moved, drawn quietly: a ground of this colour (9% in light, 18% in dark) over `event`, with a thin
    /// leading edge of it at full strength, under the same ink text. The accent red by default.
    public var accent: Color
    /// Text on events at rest.
    public var label: Color
    /// Their times.
    public var secondary: Color

    /// Pass only what you want to change; `nil` keeps the house value.
    public init(hourHeight: CGFloat = 64, snapMinutes: Int = 15, grid: Color? = nil, event: Color? = nil, accent: Color? = nil, label: Color? = nil, secondary: Color? = nil) {
        self.hourHeight = hourHeight
        self.snapMinutes = max(1, snapMinutes)
        self.grid = grid ?? rescheduleDragColor(light: 0x737373, dark: 0x777777)
        self.event = event ?? rescheduleDragColor(light: 0xFFFFFF, dark: 0x1C1C1C)
        self.accent = accent ?? Color(red: 1, green: 0, blue: 0)
        self.label = label ?? rescheduleDragColor(light: 0x0A0A0A, dark: 0xFAFAFA)
        self.secondary = secondary ?? rescheduleDragColor(light: 0x404040, dark: 0xA6A49F)
    }

    public static let standard = RescheduleDragStyle()
}

/// A day view of events that move by press, hold and drag, snapping to a step and keeping their length.
///
/// ```swift
/// @State private var events: [RescheduleEvent] = today
///
/// ScrollView {
///     RescheduleDrag(events: $events, hours: 8...18)
///         .padding()
/// }
/// ```
///
/// - Parameters:
///   - events: Two-way events. A drop writes the moved event's new `start` and `end`.
///   - day: The day shown. Defaults to the day of the first event, or today.
///   - hours: The hours shown, from the start of the first to the end of the last (`9...14` shows 9 AM to 3 PM).
///   - style: Hour height, snap step and colors. Defaults to the SwiftPieces house palette, adapting to light and dark.
///   - onMove: Runs after a drop with the moved event, for saving it.
public struct RescheduleDrag: View {
    public typealias Style = RescheduleDragStyle

    @Binding private var events: [RescheduleEvent]
    private let day: Date?
    private let hours: ClosedRange<Int>
    private let style: Style
    private let onMove: (RescheduleEvent) -> Void

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.calendar) private var calendar
    @Environment(\.colorScheme) private var colorScheme
    /// The event lifted off the grid, and where it would land now, in minutes from the top of the grid.
    @State private var lifted: String?
    @State private var landing: Int = 0
    @State private var drops = 0

    public init(events: Binding<[RescheduleEvent]>, day: Date? = nil, hours: ClosedRange<Int> = 8...18, style: Style = .standard, onMove: @escaping (RescheduleEvent) -> Void = { _ in }) {
        _events = events
        self.day = day
        self.hours = max(0, hours.lowerBound)...min(23, hours.upperBound)
        self.style = style
        self.onMove = onMove
    }

    private var motion: PieceMotion { PieceMotion(reduceMotion: reduceMotion) }
    private var dayStart: Date { calendar.startOfDay(for: day ?? events.first?.start ?? .now) }
    private var gridStart: Date { dayStart.addingTimeInterval(TimeInterval(hours.lowerBound * 3600)) }
    private var gridMinutes: Int { (hours.upperBound - hours.lowerBound + 1) * 60 }
    private let gutter: CGFloat = 52

    public var body: some View {
        ZStack(alignment: .topLeading) {
            grid
            ForEach(events) { event in
                if lifted == event.id {
                    // Where it was, until it lands.
                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                        .strokeBorder(style.grid.opacity(0.6), style: StrokeStyle(lineWidth: 1.5, dash: [5, 4]))
                        .frame(height: height(of: event))
                        .padding(.leading, gutter)
                        .offset(y: y(minutes(from: event.start)))
                        .transition(.opacity)
                }
            }
            ForEach(events) { event in
                card(event)
            }
        }
        .frame(height: CGFloat(gridMinutes) / 60 * style.hourHeight, alignment: .top)
        .fontWeight(.medium)
        .sensoryFeedback(.selection, trigger: landing) { _, _ in lifted != nil }
        .sensoryFeedback(.impact(weight: .medium), trigger: lifted) { _, now in now != nil }
        .sensoryFeedback(.success, trigger: drops)
    }

    private var grid: some View {
        VStack(spacing: 0) {
            ForEach(Array(hours), id: \.self) { hour in
                HStack(alignment: .top, spacing: 8) {
                    Text(dayStart.addingTimeInterval(TimeInterval(hour * 3600)), format: .dateTime.hour())
                        .font(.system(size: 11, weight: .medium))
                        .foregroundStyle(style.grid)
                        .frame(width: gutter - 8, alignment: .leading)
                        .offset(y: -7)
                    Rectangle()
                        .fill(style.grid.opacity(0.3))
                        .frame(height: 0.5)
                }
                .frame(height: style.hourHeight, alignment: .top)
            }
        }
        .accessibilityHidden(true)
    }

    private func card(_ event: RescheduleEvent) -> some View {
        let isLifted = lifted == event.id
        let length = minutes(between: event.start, event.end)
        let top = isLifted ? landing : minutes(from: event.start)
        let start = gridStart.addingTimeInterval(TimeInterval(top * 60))
        return VStack(alignment: .leading, spacing: 2) {
            Text(event.title)
                .font(.system(size: 14, weight: .medium))
                .foregroundStyle(style.label)
            Text(timeRange(start, start.addingTimeInterval(TimeInterval(length * 60))))
                .font(.system(size: 12, weight: .medium))
                .monospacedDigit()
                .foregroundStyle(style.secondary)
                .contentTransition(.numericText())
        }
        .lineLimit(1)
        .padding(.horizontal, 12)
        .padding(.vertical, 8)
        .frame(maxWidth: .infinity, alignment: .topLeading)
        .frame(height: height(of: event), alignment: .topLeading)
        // Lifted, the quiet accent: a soft ground of the accent over the event's own fill, so the grid never shows
        // through, and a thin leading edge of the accent at full strength.
        .background(isLifted ? style.accent.opacity(colorScheme == .dark ? 0.18 : 0.09) : .clear, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
        .background(style.event, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
        .overlay {
            if isLifted {
                // The card's own outline, kept to its leading 3 points, so the edge follows the corners.
                RoundedRectangle(cornerRadius: 12, style: .continuous)
                    .fill(style.accent)
                    .mask(alignment: .leading) { Rectangle().frame(width: 3) }
            }
        }
        .overlay {
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .strokeBorder(style.grid.opacity(isLifted ? 0 : 0.25), lineWidth: 0.5)
        }
        .scaleEffect(isLifted && !reduceMotion ? 1.03 : 1)
        .shadow(color: .black.opacity(isLifted ? 0.08 : 0), radius: 14, y: 8)
        .padding(.leading, gutter)
        .offset(y: y(top))
        .zIndex(isLifted ? 1 : 0)
        .animation(motion.snap, value: top)
        .animation(isLifted ? motion.press : motion.success, value: isLifted)
        .gesture(drag(event), including: event.movable ? .all : .none)
        .accessibilityElement(children: .combine)
        .accessibilityHint(event.movable ? "Swipe up or down to move by \(style.snapMinutes) minutes" : "")
        .accessibilityAdjustableAction { direction in
            guard event.movable else { return }
            move(event, by: direction == .increment ? -style.snapMinutes : style.snapMinutes)
        }
    }

    /// Hold, then drag: the hold lifts the event; the drag moves where it would land, a snap step at a time.
    private func drag(_ event: RescheduleEvent) -> some Gesture {
        LongPressGesture(minimumDuration: 0.3)
            .sequenced(before: DragGesture(minimumDistance: 0))
            .onChanged { value in
                switch value {
                case .first(true):
                    lift(event)
                case .second(true, let drag):
                    lift(event)
                    let delta = Int((drag?.translation.height ?? 0) / style.hourHeight * 60)
                    landing = snapped(minutes(from: event.start) + delta, length: minutes(between: event.start, event.end))
                default:
                    break
                }
            }
            .onEnded { _ in
                guard lifted == event.id else { return }
                let delta = landing - minutes(from: event.start)
                lifted = nil
                if delta != 0 { move(event, by: delta) }
            }
    }

    private func lift(_ event: RescheduleEvent) {
        guard lifted != event.id else { return }
        landing = minutes(from: event.start)
        lifted = event.id
    }

    private func move(_ event: RescheduleEvent, by delta: Int) {
        guard let index = events.firstIndex(where: { $0.id == event.id }) else { return }
        let length = minutes(between: event.start, event.end)
        let top = snapped(minutes(from: event.start) + delta, length: length)
        let start = gridStart.addingTimeInterval(TimeInterval(top * 60))
        events[index].start = start
        events[index].end = start.addingTimeInterval(TimeInterval(length * 60))
        drops += 1
        onMove(events[index])
    }

    private func snapped(_ minutes: Int, length: Int) -> Int {
        let step = style.snapMinutes
        let rounded = Int((Double(minutes) / Double(step)).rounded()) * step
        return min(max(0, rounded), max(0, gridMinutes - length))
    }

    private func minutes(from date: Date) -> Int { minutes(between: gridStart, date) }
    private func minutes(between a: Date, _ b: Date) -> Int { Int((b.timeIntervalSince(a) / 60).rounded()) }
    private func y(_ minutes: Int) -> CGFloat { CGFloat(minutes) / 60 * style.hourHeight }
    private func height(of event: RescheduleEvent) -> CGFloat { max(28, y(minutes(between: event.start, event.end)) - 4) }

    private func timeRange(_ start: Date, _ end: Date) -> String {
        "\(start.formatted(date: .omitted, time: .shortened)) – \(end.formatted(date: .omitted, time: .shortened))"
    }
}

/// A house-palette colour that follows the interface style.
private func rescheduleDragColor(light: UInt32, dark: UInt32) -> Color {
    Color(uiColor: UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: - Example

/// A morning with a coffee to move and a review that stays put.
private struct RescheduleDragExample: View {
    @State private var events: [RescheduleEvent] = {
        let day = Calendar.current.startOfDay(for: .now)
        func at(_ hour: Double) -> Date { day.addingTimeInterval(hour * 3600) }
        return [
            RescheduleEvent(title: "Coffee with Ari", start: at(9.5), end: at(10.5)),
            RescheduleEvent(title: "Design review", start: at(12), end: at(12.75), movable: false),
            RescheduleEvent(title: "Gym", start: at(13), end: at(13.75)),
        ]
    }()

    var body: some View {
        ScrollView {
            RescheduleDrag(events: $events, hours: 9...14)
                .padding(16)
        }
        .background(rescheduleDragColor(light: 0xF5F5F5, dark: 0x121212))
    }
}

#Preview("Light") {
    RescheduleDragExample()
}

#Preview("Dark") {
    RescheduleDragExample()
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
