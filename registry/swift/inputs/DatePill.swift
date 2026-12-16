// swiftpieces:
// title: Date Pill
// description: "A glass date pill that grows a month out of itself when you tap it, joined beneath it as one piece of liquid glass. The ink day flows to the one you pick, the month drains back into the pill, and the date in the pill changes letter by letter. Weeks start on the user's first weekday, days outside the range you allow are dimmed, and the chevrons page through months. For check-in dates, due dates, bookings and any one day in a form."
// category: inputs
// minIOSVersion: "17.0"
// version: "1.1.0"
// added: "2026-11-24"
// tags: [date, picker, calendar, pill, glass, form, booking, sound]

import SwiftUI

/// Colors for `DatePill`. `.standard` is the house palette.
public struct DatePillStyle: Sendable {
    /// The selected day's disc and today's number.
    public var accent: Color
    /// The selected day's number, on the accent.
    public var onAccent: Color
    /// The date in the pill and the days.
    public var label: Color
    /// The icon, the weekday letters and the chevrons.
    public var secondaryLabel: Color
    /// Days you can't pick.
    public var disabledLabel: Color

    /// Plays the piece's Detent sounds beside its haptics. Every piece's sounds also stop while
    /// `UserDefaults` has `true` for "SwiftPiecesSoundsOff".
    public var sounds: Bool

    public init(
        accent: Color = .primary,
        onAccent: Color = Color(uiColor: .systemBackground),
        label: Color = DatePillStyle.adaptive(light: 0x0A0A0A, dark: 0xFAFAFA),
        secondaryLabel: Color = DatePillStyle.adaptive(light: 0x404040, dark: 0xA6A49F),
        disabledLabel: Color = DatePillStyle.adaptive(light: 0xC4C4C4, dark: 0x4A4A4A),
        sounds: Bool = true
    ) {
        self.accent = accent
        self.onAccent = onAccent
        self.label = label
        self.secondaryLabel = secondaryLabel
        self.disabledLabel = disabledLabel
        self.sounds = sounds
    }

    public static let standard = DatePillStyle()

    /// A color that follows the appearance, from two 0xRRGGBB values.
    public static func adaptive(light: UInt32, dark: UInt32) -> Color {
        Color(UIColor { @Sendable traits in
            let hex = traits.userInterfaceStyle == .dark ? dark : light
            return UIColor(red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
        })
    }
}

/// A glass pill showing a date that grows a month out of itself, joined beneath it.
///
/// The pill keeps its own size in your layout and the month opens over what is below it, centred under the pill, so
/// give the pill a higher `zIndex` than the views after it if they draw on top, and leave about 150 points either side
/// of its centre for the month.
///
/// - Parameters:
///   - title: What the date is for, read by VoiceOver, such as "Check-in".
///   - selection: The chosen day. Only its day is changed; its time of day is kept.
///   - range: The days that can be picked. Days outside it are dimmed. `nil` allows any day.
///   - style: Colors. Defaults to the house palette, adapting to light and dark.
public struct DatePill: View {
    public typealias Style = DatePillStyle

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.calendar) private var calendar
    @Environment(\.isEnabled) private var isEnabled
    @Binding private var selection: Date
    @State private var isOpen = false
    /// The date the pill shows. It changes once the month has drained back, so the new date lands in the pill.
    @State private var shown: Date
    /// Any day in the month on show.
    @State private var month: Date
    @State private var picks = 0
    @State private var pages = 0
    @State private var closing: Task<Void, Never>?

    private let title: String
    private let range: ClosedRange<Date>?
    private let style: Style

    public init(_ title: String = "Date", selection: Binding<Date>, in range: ClosedRange<Date>? = nil, style: Style = .standard) {
        self.title = title
        self._selection = selection
        self.range = range
        self.style = style
        self._shown = State(initialValue: selection.wrappedValue)
        self._month = State(initialValue: selection.wrappedValue)
    }

    private static let width: CGFloat = 300
    private static let rowHeight: CGFloat = 38
    private var cellWidth: CGFloat { (Self.width - 24) / 7 }

    public var body: some View {
        DatePillShell(isOpen: isOpen, panelSize: CGSize(width: Self.width, height: panelHeight), toggle: toggle) {
            HStack(spacing: 8) {
                Image(systemName: "calendar")
                    .foregroundStyle(style.secondaryLabel)
                PieceMorphText(text: shown.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated)), font: .body.weight(.medium))
                    .foregroundStyle(style.label)
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(title)
            .accessibilityValue(shown.formatted(date: .complete, time: .omitted))
            .accessibilityHint(isOpen ? "Closes the calendar" : "Opens a calendar to pick a day")
            .accessibilityAddTraits(.isButton)
        } panel: {
            panel
        }
        .fontWeight(.medium)
        .opacity(isEnabled ? 1 : 0.45)
        .sensoryFeedback(.selection, trigger: picks)
        .sensoryFeedback(.selection, trigger: pages)
        .onChange(of: isOpen) { _, open in PieceSound.play(open ? .open : .close, if: style.sounds) }
        .onChange(of: picks) { PieceSound.play(.tick(calendar.component(.weekday, from: selection) + 1), if: style.sounds) }
        .onChange(of: pages) { PieceSound.play(.tick(1), if: style.sounds) }
        .onChange(of: selection) { _, new in
            guard !isOpen, !calendar.isDate(new, inSameDayAs: shown) else { return }
            withAnimation(PieceMotion(reduceMotion: reduceMotion).morph) { shown = new; month = new }
        }
    }

    // MARK: The month

    private var days: [Date] {
        guard let interval = calendar.dateInterval(of: .month, for: month) else { return [] }
        let count = calendar.range(of: .day, in: .month, for: month)?.count ?? 30
        return (0..<count).compactMap { calendar.date(byAdding: .day, value: $0, to: interval.start) }
    }

    /// Empty cells before the first day, so it falls under its weekday.
    private var lead: Int {
        guard let first = days.first else { return 0 }
        return (calendar.component(.weekday, from: first) - calendar.firstWeekday + 7) % 7
    }

    private var rows: Int { Int((Double(lead + days.count) / 7).rounded(.up)) }

    private var panelHeight: CGFloat { 56 + 24 + CGFloat(rows) * Self.rowHeight + 10 }

    private var weekdays: [String] {
        let symbols = calendar.veryShortStandaloneWeekdaySymbols
        let start = calendar.firstWeekday - 1
        return (0..<7).map { symbols[(start + $0) % 7] }
    }

    private var panel: some View {
        let motion = PieceMotion(reduceMotion: reduceMotion)
        let picked = days.firstIndex { calendar.isDate($0, inSameDayAs: selection) }
        return VStack(alignment: .leading, spacing: 0) {
            HStack {
                Text(month.formatted(.dateTime.month(.wide).year()))
                    .foregroundStyle(style.label)
                    .contentTransition(.opacity)
                Spacer(minLength: 0)
                chevron("chevron.left", by: -1, label: "Previous month")
                chevron("chevron.right", by: 1, label: "Next month")
            }
            .padding(.leading, 18)
            .padding(.trailing, 8)
            .frame(height: 56)

            HStack(spacing: 0) {
                ForEach(Array(weekdays.enumerated()), id: \.offset) { _, symbol in
                    Text(symbol)
                        .font(.caption.weight(.medium))
                        .foregroundStyle(style.secondaryLabel)
                        .frame(width: cellWidth)
                }
            }
            .frame(height: 24)
            .padding(.horizontal, 12)
            .accessibilityHidden(true)

            ZStack(alignment: .topLeading) {
                // One ink disc that flows from day to day.
                if let picked {
                    let cell = lead + picked
                    Circle()
                        .fill(style.accent)
                        .frame(width: 34, height: 34)
                        .offset(x: CGFloat(cell % 7) * cellWidth + (cellWidth - 34) / 2, y: CGFloat(cell / 7) * Self.rowHeight + 2)
                        .animation(motion.snap, value: cell)
                        .transition(.opacity)
                }
                ForEach(Array(days.enumerated()), id: \.offset) { index, day in
                    dayButton(day, cell: lead + index)
                }
            }
            .frame(width: Self.width - 24, height: CGFloat(rows) * Self.rowHeight, alignment: .topLeading)
            .padding(.horizontal, 12)
        }
        .font(.body.weight(.medium))
    }

    private func chevron(_ symbol: String, by step: Int, label: String) -> some View {
        let target = calendar.date(byAdding: .month, value: step, to: month) ?? month
        let allowed = monthAllowed(target)
        return Button {
            pages += 1
            withAnimation(PieceMotion(reduceMotion: reduceMotion).morph) { month = target }
        } label: {
            Image(systemName: symbol)
                .font(.subheadline.weight(.medium))
                .foregroundStyle(allowed ? style.secondaryLabel : style.disabledLabel)
                .frame(width: 40, height: 40)
                .contentShape(.rect)
        }
        .buttonStyle(PiecePressStyle(depth: 1.5))
        .disabled(!allowed)
        .accessibilityLabel(label)
    }

    private func dayButton(_ day: Date, cell: Int) -> some View {
        let chosen = calendar.isDate(day, inSameDayAs: selection)
        let allowed = dayAllowed(day)
        let today = calendar.isDateInToday(day)
        let color = chosen ? style.onAccent : !allowed ? style.disabledLabel : today ? style.accent : style.label
        return Button { pick(day) } label: {
            Text(day.formatted(.dateTime.day()))
                // Today is underlined, since it shares the ink with the other days.
                .underline(today && !chosen)
                .monospacedDigit()
                .foregroundStyle(color)
                .animation(PieceMotion(reduceMotion: reduceMotion).snap, value: chosen)
                .frame(width: cellWidth, height: Self.rowHeight)
                .contentShape(.rect)
        }
        .buttonStyle(PiecePressStyle(depth: 1.5))
        .disabled(!allowed)
        .offset(x: CGFloat(cell % 7) * cellWidth, y: CGFloat(cell / 7) * Self.rowHeight)
        .accessibilityLabel(day.formatted(date: .complete, time: .omitted))
        .accessibilityAddTraits(chosen ? .isSelected : [])
    }

    private func dayAllowed(_ day: Date) -> Bool {
        guard let range else { return true }
        let start = calendar.startOfDay(for: range.lowerBound)
        return day >= start && day <= range.upperBound
    }

    private func monthAllowed(_ date: Date) -> Bool {
        guard let range, let interval = calendar.dateInterval(of: .month, for: date) else { return true }
        return interval.end > range.lowerBound && interval.start <= range.upperBound
    }

    // MARK: Actions

    private func toggle() {
        closing?.cancel()
        if isOpen {
            isOpen = false
            withAnimation(PieceMotion(reduceMotion: reduceMotion).morph) { shown = selection }
        } else {
            month = selection
            isOpen = true
        }
    }

    /// The disc flows to the day at once; the month drains back a beat later, then the pill reads the new date.
    private func pick(_ day: Date) {
        let motion = PieceMotion(reduceMotion: reduceMotion)
        // Keep the time of day the selection already had.
        let time = calendar.dateComponents([.hour, .minute, .second], from: selection)
        let date = calendar.date(bySettingHour: time.hour ?? 0, minute: time.minute ?? 0, second: time.second ?? 0, of: day) ?? day
        if !calendar.isDate(date, inSameDayAs: selection) {
            picks += 1
            withAnimation(motion.snap) { selection = date }
        }
        closing?.cancel()
        closing = Task { @MainActor in
            try? await Task.sleep(for: .milliseconds(reduceMotion ? 120 : 420))
            guard !Task.isCancelled else { return }
            isOpen = false
            try? await Task.sleep(for: .milliseconds(reduceMotion ? 60 : 200))
            guard !Task.isCancelled else { return }
            withAnimation(motion.morph) { shown = selection }
        }
    }
}

/// The glass pill and the panel that grows out of it: the panel is born the pill's own size, on top of it, and grows
/// down into place, joined beneath by a short neck of glass. Closing, it drains back into the pill before it goes.
private struct DatePillShell<Label: View, Panel: View>: View {
    var isOpen: Bool
    var panelSize: CGSize
    var toggle: () -> Void
    @ViewBuilder var label: Label
    @ViewBuilder var panel: Panel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @ScaledMetric(relativeTo: .body) private var height: CGFloat = 44
    @State private var pillSize = CGSize(width: 140, height: 44)
    @State private var present = false
    @State private var out = false
    /// Each open or close takes a turn, so a step still waiting from an earlier one is skipped.
    @State private var turn = 0

    var body: some View {
        PieceLiquidGroup {
            Button(action: toggle) {
                label
                    .padding(.horizontal, 16)
                    .frame(height: height)
                    .pieceLiquid(PieceSquircle())
                    .contentShape(PieceSquircle())
            }
            .buttonStyle(PieceLiquidPressStyle())
            .onGeometryChange(for: CGSize.self) { $0.size } action: { pillSize = $0 }
            .overlay(alignment: .top) { grown }
        }
        .onChange(of: isOpen) { _, open in open ? grow() : drain() }
    }

    @ViewBuilder private var grown: some View {
        if present {
            let size = out ? panelSize : pillSize
            panel
                .frame(width: panelSize.width, height: panelSize.height, alignment: .top)
                .pieceBudContent(out: out)
                .frame(width: size.width, height: size.height, alignment: .top)
                .clipShape(RoundedRectangle(cornerRadius: out ? 22 : size.height * 0.42, style: .continuous))
                .pieceLiquid(RoundedRectangle(cornerRadius: out ? 22 : size.height * 0.42, style: .continuous), interactive: false)
                .offset(y: out ? pillSize.height + PieceLiquid.joined : 0)
                .animation(PieceMotion(reduceMotion: reduceMotion).morph, value: panelSize)
        }
    }

    private func grow() {
        var quiet = Transaction()
        quiet.disablesAnimations = true
        withTransaction(quiet) { present = true }
        turn += 1
        let mine = turn
        Task { @MainActor in
            try? await Task.sleep(for: .milliseconds(24))
            guard turn == mine else { return }
            withAnimation(PieceLiquid.split(reduceMotion: reduceMotion)) { out = true }
        }
    }

    private func drain() {
        withAnimation(PieceLiquid.home(reduceMotion: reduceMotion)) { out = false }
        turn += 1
        let mine = turn
        Task { @MainActor in
            try? await Task.sleep(for: .milliseconds(520))
            guard turn == mine else { return }
            var quiet = Transaction()
            quiet.disablesAnimations = true
            withTransaction(quiet) { present = false }
        }
    }
}

// MARK: - Example

/// A check-in date on a booking form, from today to a year out.
private struct DatePillExample: View {
    @State private var checkIn = Calendar.current.date(byAdding: .day, value: 3, to: .now) ?? .now

    var body: some View {
        VStack(spacing: 14) {
            Text("Check-in")
                .font(.subheadline.weight(.medium))
                .foregroundStyle(DatePillStyle.standard.secondaryLabel)
            DatePill("Check-in", selection: $checkIn, in: Date.now...(Calendar.current.date(byAdding: .year, value: 1, to: .now) ?? .now))
                .zIndex(1)
            Spacer()
        }
        .padding(.top, 120)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(DatePillStyle.adaptive(light: 0xF5F5F5, dark: 0x121212))
    }
}

#Preview("Light") {
    DatePillExample()
}

#Preview("Dark") {
    DatePillExample()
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
// swiftpieces-motion: 1.1.0 (core, pressMath, press, pressStyle)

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

extension PieceMotion {
    /// About `depth` points per edge, not a fixed percentage: an icon sinks to 0.92, a pill 0.95, a card 0.985.
    nonisolated static func pressScale(for size: CGSize, depth: CGFloat = 2.5) -> CGFloat {
        let side = (max(size.width, 1) * max(size.height, 1)).squareRoot()
        return min(max(1 - depth * 2 / side, 0.92), 0.985)
    }

    /// An anchor partway from the center toward the touch, so the press leans into the finger without tipping.
    nonisolated static func pressAnchor(touch: CGPoint?, in size: CGSize, lean: CGFloat = 0.6) -> UnitPoint {
        guard let touch, size.width > 0, size.height > 0 else { return .center }
        let x = min(max(touch.x / size.width, 0), 1)
        let y = min(max(touch.y / size.height, 0), 1)
        return UnitPoint(x: 0.5 + (x - 0.5) * lean, y: 0.5 + (y - 0.5) * lean)
    }
}

/// Sinks on touch-down, leaning toward the touch if given, and springs back from the same lean. Under Reduce
/// Motion it shades instead of moving (darker in light mode, lighter in dark), without turning transparent.
private struct PiecePress: ViewModifier {
    let pressed: Bool
    var touch: CGPoint?
    var depth: CGFloat = 2.5
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.colorScheme) private var colorScheme
    @State private var size: CGSize = .zero
    @State private var anchor: UnitPoint = .center

    func body(content: Content) -> some View {
        let motion = PieceMotion(reduceMotion: reduceMotion)
        let scale = pressed && !reduceMotion ? PieceMotion.pressScale(for: size, depth: depth) : 1
        content
            .onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }
            .brightness(pressed && reduceMotion ? (colorScheme == .dark ? 0.1 : -0.08) : 0)
            .scaleEffect(scale, anchor: anchor)
            .animation(pressed ? motion.press : motion.release, value: pressed)
            .onChange(of: pressed) { _, isPressed in
                if isPressed { anchor = PieceMotion.pressAnchor(touch: touch, in: size) }
            }
            .onChange(of: touch) { _, touch in
                if pressed, let touch { anchor = PieceMotion.pressAnchor(touch: touch, in: size) }
            }
    }
}

private extension View {
    /// Sinks this view while `pressed`, leaning toward `touch` (in this view's coordinates) when given.
    func piecePress(_ pressed: Bool, touch: CGPoint? = nil, depth: CGFloat = 2.5) -> some View {
        modifier(PiecePress(pressed: pressed, touch: touch, depth: depth))
    }
}

/// Only the press, centered: for chips, rows and tiles, and anything in scrolling content.
private struct PiecePressStyle: ButtonStyle {
    var depth: CGFloat = 2.5

    func makeBody(configuration: Configuration) -> some View {
        configuration.label.piecePress(configuration.isPressed, depth: depth)
    }
}

// swiftpieces-motion: end

// MARK: - Piece liquid
//
// The SwiftPieces liquid glass language: glass shapes that merge through a neck, bubbles that bud out of
// and melt back into each other, and the frosted fallback before iOS 26. Each piece carries a copy of only
// the parts it uses, so this file stands alone. Generated from registry/foundation/PieceLiquid.swift in the
// SwiftPieces repo; edit it there, not here. The rules are in LIQUID_GLASS.md.
// swiftpieces-liquid: 1.9.0 (liquid, squircle, liquidPress, bud, morphText)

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

/// The press for a glass control: the same size-aware sink and lean as `piecePress`, applied through
/// `pieceLiquidScale` so the glass and what it carries sink together (a plain scaleEffect on glass leaves the content
/// behind). Put the glass inside what it presses: the label of a button, the view this modifies. Under Reduce Motion
/// it shades instead of moving.
private struct PieceLiquidPress: ViewModifier {
    let pressed: Bool
    var touch: CGPoint?
    var depth: CGFloat = 2.5
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.colorScheme) private var colorScheme
    @State private var size: CGSize = .zero
    @State private var anchor: UnitPoint = .center

    func body(content: Content) -> some View {
        let motion = PieceMotion(reduceMotion: reduceMotion)
        let scale = pressed && !reduceMotion ? PieceMotion.pressScale(for: size, depth: depth) : 1
        // A scale about `anchor` is a scale about the centre plus this shift toward the anchor.
        let lean = CGSize(width: (anchor.x - 0.5) * size.width * (1 - scale), height: (anchor.y - 0.5) * size.height * (1 - scale))
        content
            .onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }
            .brightness(pressed && reduceMotion ? (colorScheme == .dark ? 0.1 : -0.08) : 0)
            .pieceLiquidScale(scale)
            .offset(lean)
            .animation(pressed ? motion.press : motion.release, value: pressed)
            .onChange(of: pressed) { _, isPressed in
                if isPressed { anchor = PieceMotion.pressAnchor(touch: touch, in: size) }
            }
            .onChange(of: touch) { _, touch in
                if pressed, let touch { anchor = PieceMotion.pressAnchor(touch: touch, in: size) }
            }
    }
}

/// `PiecePressStyle` for glass buttons: the label (with its `.pieceLiquid` inside) sinks as one.
private struct PieceLiquidPressStyle: ButtonStyle {
    var depth: CGFloat = 2.5

    func makeBody(configuration: Configuration) -> some View {
        configuration.label.pieceLiquidPress(configuration.isPressed, depth: depth)
    }
}

private extension View {
    /// Sinks this view's glass while `pressed`, leaning toward `touch` (in this view's coordinates) when given.
    func pieceLiquidPress(_ pressed: Bool, touch: CGPoint? = nil, depth: CGFloat = 2.5) -> some View {
        modifier(PieceLiquidPress(pressed: pressed, touch: touch, depth: depth))
    }
}

/// The bud: how a bubble leaves and rejoins its parent, driven explicitly so every bubble shows the whole cycle.
///
/// A bubble is born at `home`, inside its parent, where the two glass shapes are one. It springs out to `rest`, and
/// while it is inside the merge distance a neck holds it to the parent, thinning as it goes, until it snaps free.
/// Going home it springs back on a spring with no bounce, the neck reaches out and re-forms, and only once it has
/// melted all the way in is it removed. Both offsets are relative to where the bubble is laid out. Under Reduce
/// Motion it stays at `rest`: its content fades and its glass closes in place.
private struct PieceBud: ViewModifier {
    var out: Bool
    var rest: CGSize
    var home: CGSize
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        if reduceMotion {
            // No travel. Inside a group glass ignores opacity, so the glass closes to nothing in place on the short
            // Reduce Motion ease while its content fades; the opacity covers a bubble outside a group.
            content
                .pieceLiquidScale(out ? 1 : 0.001)
                .opacity(out ? 1 : 0)
                .offset(rest)
        } else {
            // The glass shrinks through `pieceLiquidScale`, never a plain scaleEffect (see there), then moves.
            content
                .pieceLiquidScale(out ? 1 : PieceLiquid.homeScale)
                .offset(out ? rest : home)
        }
    }
}

/// A bubble's own content, on its own clock: gone the moment the bubble heads home, so it never rides over the
/// parent's content, and arriving just after the bubble leaves.
private struct PieceBudContent: ViewModifier {
    var out: Bool

    func body(content: Content) -> some View {
        content
            .blur(radius: out ? 0 : 6)
            .opacity(out ? 1 : 0)
            .animation(out ? .easeOut(duration: 0.3).delay(0.1) : .easeOut(duration: 0.14), value: out)
    }
}

private extension View {
    /// Places a bubble at `rest` while `out`, and at `home` (inside its parent, shrunk) while not.
    func pieceBud(out: Bool, rest: CGSize = .zero, home: CGSize) -> some View {
        modifier(PieceBud(out: out, rest: rest, home: home))
    }

    /// Hides a bubble's icon or label while it is home. Put it on the content, inside the glass.
    func pieceBudContent(out: Bool) -> some View {
        modifier(PieceBudContent(out: out))
    }
}

/// Which bubbles exist and which are out. A bubble is added home with no animation, sent out on the next frame,
/// and called home before it is removed, so it always melts in rather than fading. Keep one in `@State`.
@MainActor @Observable
private final class PieceBuds {
    private(set) var present: [String] = []
    private(set) var out: Set<String> = []
    /// The latest call for each bubble. A bloom or gather that has been overtaken (a bubble sent home while it was
    /// still waiting to go out, or called out again while melting) leaves that bubble alone.
    @ObservationIgnored private var turn: [String: Int] = [:]

    func contains(_ id: String) -> Bool { present.contains(id) }
    func isOut(_ id: String) -> Bool { out.contains(id) }

    private func claim(_ ids: [String]) -> [String: Int] {
        var mine: [String: Int] = [:]
        for id in ids {
            let next = (turn[id] ?? 0) + 1
            turn[id] = next
            mine[id] = next
        }
        return mine
    }

    /// Puts bubbles straight out at rest with no motion: a view's first frame, or a state restored.
    func place(_ ids: [String]) {
        _ = claim(ids)
        var quiet = Transaction()
        quiet.disablesAnimations = true
        withTransaction(quiet) {
            for id in ids where !present.contains(id) { present.append(id) }
            out.formUnion(ids)
        }
    }

    /// Adds bubbles home, then sends each out, `stagger` seconds apart, after an optional `delay`.
    func bloom(_ ids: [String], reduceMotion: Bool, stagger: Double = 0.05, delay: Double = 0) async {
        let mine = claim(ids)
        var quiet = Transaction()
        quiet.disablesAnimations = true
        withTransaction(quiet) {
            for id in ids where !present.contains(id) { present.append(id) }
        }
        try? await Task.sleep(for: .milliseconds(24 + Int(max(delay, 0) * 1000)))
        let split = PieceLiquid.split(reduceMotion: reduceMotion)
        for (i, id) in ids.enumerated() where turn[id] == mine[id] {
            withAnimation(split.delay(reduceMotion ? 0 : Double(i) * stagger)) { _ = out.insert(id) }
        }
    }

    /// Calls bubbles home, last first, then removes them once they have melted in.
    func gather(_ ids: [String], reduceMotion: Bool, stagger: Double = 0.04) async {
        let mine = claim(ids)
        let home = PieceLiquid.home(reduceMotion: reduceMotion)
        for (i, id) in ids.reversed().enumerated() {
            withAnimation(home.delay(reduceMotion ? 0 : Double(i) * stagger)) { _ = out.remove(id) }
        }
        try? await Task.sleep(for: .milliseconds(Int((0.52 + Double(ids.count) * stagger) * 1000)))
        var quiet = Transaction()
        quiet.disablesAnimations = true
        withTransaction(quiet) { present.removeAll { ids.contains($0) && !out.contains($0) && turn[$0] == mine[$0] } }
    }
}

/// A label that changes letter by letter: letters both strings share hold still, the rest blur out and the new ones
/// blur in a few milliseconds apart. Under Reduce Motion it cross-fades. VoiceOver reads the whole string.
///
/// Only text whose letters stand on their own is cut into letters: Latin, Greek, Cyrillic, CJK, digits and symbols.
/// Those letters are laid out left to right whatever the layout direction, the order they read in, so "1.5×" stays
/// "1.5×" in an Arabic or Hebrew interface instead of coming out backwards. Text in a right-to-left script, or in one
/// whose letters join or reorder (Arabic, Hebrew, Devanagari, Thai and their neighbours), can't be cut apart without
/// breaking it, so it changes as one: the old string blurs out where it stood while the new one blurs in.
private struct PieceMorphText: View {
    var text: String
    var font: Font = .body.weight(.medium)
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        // The morphing label at its full size when it fits. When it doesn't (a long label at an accessibility text
        // size, a narrow screen), the same words wrap onto a second line and shrink a little instead of running past
        // the screen's edge; that one changes as a whole rather than letter by letter. A single word never splits
        // across lines: it stays on one and shrinks further.
        let oneWord = !text.contains(where: \.isWhitespace)
        ViewThatFits(in: .horizontal) {
            morphing.fixedSize()
            Text(text)
                .lineLimit(oneWord ? 1 : 2)
                .multilineTextAlignment(.center)
                .minimumScaleFactor(oneWord ? 0.5 : 0.75)
                .fixedSize(horizontal: false, vertical: true)
                .id(text)
                .transition(transition(0, scale: 0.9))
        }
        .font(font)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(text)
    }

    @ViewBuilder private var morphing: some View {
        if Self.splits(text) {
            let glyphs = Array(text)
            HStack(spacing: 0) {
                ForEach(glyphs.indices, id: \.self) { i in
                    Text(String(glyphs[i]))
                        .id("\(i)\(glyphs[i])")
                        .transition(transition(i, scale: 0.6))
                }
            }
            // The letters' reading order, not the layout's: an HStack lays its children out backwards under a
            // right-to-left layout.
            .environment(\.layoutDirection, .leftToRight)
        } else {
            ZStack(alignment: .leading) {
                Text(text)
                    .id(text)
                    .transition(transition(0, scale: 0.9))
            }
        }
    }

    private func transition(_ i: Int, scale: CGFloat) -> AnyTransition {
        guard !reduceMotion else { return .opacity }
        return AnyTransition(.blurReplace(.downUp)).combined(with: .scale(scale: scale, anchor: .bottom))
            .animation(.spring(duration: 0.42, bounce: 0.3).delay(Double(i) * 0.022))
    }

    /// Whether `text` can be cut into letters that each read left to right on their own: no right-to-left script, no
    /// script that joins or reorders its letters, and no bidirectional control characters.
    private static func splits(_ text: String) -> Bool {
        !text.unicodeScalars.contains { scalar in
            switch scalar.value {
            case 0x0590...0x08FF, // Hebrew, Arabic, Syriac, Thaana, NKo, Samaritan, Mandaic
                 0x0900...0x0DFF, // Devanagari to Sinhala
                 0x0E00...0x0FFF, // Thai, Lao, Tibetan
                 0x1000...0x109F, // Myanmar
                 0x1780...0x17FF, // Khmer
                 0xA8E0...0xA8FF, // Devanagari Extended
                 0xFB1D...0xFDFF, // Hebrew and Arabic presentation forms
                 0xFE70...0xFEFF, // Arabic presentation forms B
                 0x200E...0x200F, 0x202A...0x202E, 0x2066...0x2069, // bidirectional marks, embeddings and isolates
                 0x10800...0x10FFF, // historic right-to-left scripts
                 0x1E800...0x1EFFF: // Adlam and other right-to-left scripts
                return true
            default:
                return false
            }
        }
    }
}

// swiftpieces-liquid: end

// MARK: - Piece sound
//
// The SwiftPieces sounds, in the Detent voice: short clicks rendered from code the first time each plays, so
// the piece ships no audio files. Generated from registry/foundation/PieceSound.swift in the SwiftPieces repo;
// edit it there, not here.
// swiftpieces-sound: 1.0.0 (sound)

import AVFoundation

/// The piece's sounds, in the SwiftPieces Detent voice. Each plays beside the haptic for the same moment.
///
/// They are on by default and stay polite: they follow the ringer switch, mix under whatever else is playing, and
/// never change an audio session the app has already set up. Turn every piece's sounds off with
/// `UserDefaults.standard.set(true, forKey: "SwiftPiecesSoundsOff")` (bind a settings toggle to
/// `@AppStorage("SwiftPiecesSoundsOff")`), or one piece's with its style's `sounds`.
@MainActor
private enum PieceSound {
    /// What happened. `tick` steps a value; its number picks the pitch, so scrubbing rises and falls with the value.
    enum Cue: Hashable {
        case tap, tick(Int), on, off, open, close, success, confirm
    }

    /// Plays `cue` now, unless `enabled` is false or the app turned sounds off.
    static func play(_ cue: Cue, if enabled: Bool = true) {
        guard enabled, !UserDefaults.standard.bool(forKey: "SwiftPiecesSoundsOff") else { return }
        prepareSession()
        let key = normalized(cue)
        var pool = players[key] ?? []
        if let idle = pool.first(where: { !$0.isPlaying }) {
            idle.currentTime = 0
            idle.play()
            return
        }
        // A cue still ringing gets a second voice, up to three, so fast ticks overlap instead of cutting each other off.
        guard pool.count < 3, let player = try? AVAudioPlayer(data: render(key)) else { return }
        player.prepareToPlay()
        player.play()
        pool.append(player)
        players[key] = pool
    }

    private static var players: [Cue: [AVAudioPlayer]] = [:]
    private static var sessionReady = false

    /// An app that never chose an audio category gets ambient sound: silent with the ringer off, and music keeps playing.
    private static func prepareSession() {
        guard !sessionReady else { return }
        sessionReady = true
        let session = AVAudioSession.sharedInstance()
        if session.category == .soloAmbient { try? session.setCategory(.ambient, options: [.mixWithOthers]) }
    }

    /// Ticks wrap at three octaves, so a long scrub never climbs out of range.
    private static func normalized(_ cue: Cue) -> Cue {
        if case .tick(let step) = cue { return .tick(((step % 15) + 15) % 15) }
        return cue
    }

    /// A step of the pentatonic scale, in semitones: 0, 2, 4, 7, 9, then the next octave.
    private static func scale(_ step: Int) -> Double {
        let degrees = [0.0, 2, 4, 7, 9]
        return degrees[step % 5] + 12 * Double(step / 5)
    }

    /// The Detent recipes. A note is a semitone count above D5.
    private static func render(_ cue: Cue) -> Data {
        var s = PieceSynth()
        func note(_ semitones: Double) -> Double { 587.33 * pow(2, semitones / 12) }
        switch cue {
        case .tap:
            s.click(0, 3000)
            s.tone(0, 170, 0.7, 0.018, to: 120, glide: 0.02)
            return s.wav(peak: 0.5, seconds: 0.12)
        case .tick(let step):
            s.click(0, 3000 * pow(2, scale(step) / 30))
            return s.wav(peak: 0.3, seconds: 0.05)
        case .on:
            s.click(0, 2500, 0.9)
            s.tone(0, 150, 0.4, 0.012)
            s.click(0.045, 4200)
            return s.wav(peak: 0.45, seconds: 0.16)
        case .off:
            s.click(0, 4200, 0.8)
            s.click(0.04, 2300)
            s.tone(0.04, 140, 0.4, 0.012)
            return s.wav(peak: 0.36, seconds: 0.15)
        case .open:
            for (i, at) in [0, 0.03, 0.054, 0.072, 0.086].enumerated() { s.click(at, 2200 + Double(i) * 500, 0.6 + Double(i) * 0.1) }
            s.noise(0, 0.11, 0.08, frequency: 3000, q: 0.7, highPass: true, attack: 0.04)
            return s.wav(peak: 0.38, seconds: 0.22)
        case .close:
            for (i, at) in [0, 0.014, 0.032, 0.056, 0.086].enumerated() { s.click(at, 4200 - Double(i) * 500, 1 - Double(i) * 0.1) }
            s.noise(0, 0.09, 0.08, frequency: 3000, q: 0.7, highPass: true, attack: 0.005)
            return s.wav(peak: 0.36, seconds: 0.2)
        case .success:
            s.click(0, 3200, 0.8)
            s.tone(0.02, note(12), 0.7, 0.12)
            s.tone(0.1, note(19), 0.8, 0.26)
            return s.wav(peak: 0.48, seconds: 1)
        case .confirm:
            s.tone(0, 120, 1, 0.05, to: 78, glide: 0.05)
            s.click(0, 2500)
            s.tone(0.05, note(19), 0.6, 0.3)
            s.tone(0.05, note(12), 0.35, 0.22)
            return s.wav(peak: 0.6, seconds: 1.1)
        }
    }
}

/// A tiny synthesizer for `PieceSound`: clicks, decaying tones and filtered noise summed into one mono buffer, then
/// written out as 16-bit WAV for `AVAudioPlayer`.
private struct PieceSynth {
    static let rate = 48_000.0
    private var samples = [Float](repeating: 0, count: 57_600)
    private var seed: UInt32 = 7

    /// A sine that starts `at` seconds in and dies away with time constant `decay`, gliding to `target` if given.
    mutating func tone(_ at: Double, _ frequency: Double, _ amp: Double, _ decay: Double, to target: Double? = nil, glide: Double = 0.06, attack: Double = 0.0015) {
        let start = Int(at * Self.rate)
        let length = min(samples.count - start, Int((attack + decay * 7) * Self.rate))
        guard length > 0 else { return }
        var phase = 0.0
        for i in 0..<length {
            let t = Double(i) / Self.rate
            var f = frequency
            if let target {
                let k = min(t / glide, 1)
                f = frequency * pow(target / frequency, 1 - (1 - k) * (1 - k))
            }
            phase += 2 * .pi * f / Self.rate
            let envelope = t < attack ? t / attack : exp(-(t - attack) / decay)
            samples[start + i] += Float(sin(phase) * amp * envelope)
        }
    }

    /// White noise through a band-pass (or high-pass) filter.
    mutating func noise(_ at: Double, _ duration: Double, _ amp: Double, frequency: Double, q: Double, highPass: Bool = false, attack: Double = 0.001, decay: Double? = nil) {
        let start = Int(at * Self.rate)
        let length = min(samples.count - start, Int(duration * Self.rate))
        guard length > 0 else { return }
        let w = 2 * Double.pi * min(frequency, Self.rate * 0.45) / Self.rate
        let c = cos(w), alpha = sin(w) / (2 * q), a0 = 1 + alpha
        let b0 = (highPass ? (1 + c) / 2 : alpha) / a0
        let b1 = (highPass ? -(1 + c) : 0) / a0
        let b2 = (highPass ? (1 + c) / 2 : -alpha) / a0
        let a1 = -2 * c / a0, a2 = (1 - alpha) / a0
        var x1 = 0.0, x2 = 0.0, y1 = 0.0, y2 = 0.0
        for i in 0..<length {
            seed = seed &* 1_664_525 &+ 1_013_904_223
            let x = Double(seed) / 2_147_483_648 - 1
            let y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
            x2 = x1; x1 = x; y2 = y1; y1 = y
            let t = Double(i) / Self.rate
            var envelope = 1.0
            if t < attack { envelope = t / attack } else if let decay { envelope = exp(-(t - attack) / decay) }
            envelope *= min(1, (duration - t) / 0.008)
            samples[start + i] += Float(y * amp * envelope)
        }
    }

    /// One detent: a few milliseconds of tuned noise over a short body.
    mutating func click(_ at: Double, _ frequency: Double, _ amp: Double = 1) {
        noise(at, 0.008, amp, frequency: frequency, q: 4, attack: 0.0003, decay: 0.0016)
        tone(at, frequency * 0.5, amp * 0.25, 0.005)
    }

    /// The first `seconds` as WAV, levelled to `peak` through a soft limiter, with clickless edges.
    func wav(peak: Double, seconds: Double) -> Data {
        let count = min(samples.count, Int(seconds * Self.rate))
        let loudest = samples[0..<count].reduce(Float(0)) { max($0, abs($1)) }
        let gain = loudest > 0 ? 1.25 / Double(loudest) : 1, knee = tanh(1.25)
        let fadeIn = Int(0.0005 * Self.rate), fadeOut = Int(0.006 * Self.rate)
        var data = Data(capacity: 44 + count * 2)
        func put<T: FixedWidthInteger>(_ value: T) { withUnsafeBytes(of: value.littleEndian) { data.append(contentsOf: $0) } }
        data.append(contentsOf: Array("RIFF".utf8)); put(UInt32(36 + count * 2))
        data.append(contentsOf: Array("WAVEfmt ".utf8)); put(UInt32(16)); put(UInt16(1)); put(UInt16(1))
        put(UInt32(Self.rate)); put(UInt32(Self.rate * 2)); put(UInt16(2)); put(UInt16(16))
        data.append(contentsOf: Array("data".utf8)); put(UInt32(count * 2))
        for i in 0..<count {
            var v = tanh(Double(samples[i]) * gain) / knee * peak
            if i < fadeIn { v *= Double(i) / Double(fadeIn) }
            if i > count - fadeOut { v *= Double(count - i) / Double(fadeOut) }
            put(Int16((max(-1, min(1, v)) * 32_767).rounded()))
        }
        return data
    }
}

// swiftpieces-sound: end
