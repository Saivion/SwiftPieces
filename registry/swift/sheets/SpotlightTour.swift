// swiftpieces:
// title: Spotlight Tour
// description: "A first-run feature tour for any screen: mark controls with .spotlightAnchor and .spotlightTour dims everything else through a cutout that springs from stop to stop as a red ring draws around it, and sets a liquid glass callout with step progress below or above the target inside the safe area, its glass nub pointing at it. Skip and an ink Next are a liquid glass pair that bud out of the callout on the far side from the target; on the last stop Skip melts into Next as Next morphs to Done. Taps reach the real control (which can also advance the tour), stops that aren't on screen are skipped, the cutout follows its target through scrolling, rotation and the keyboard, the tour can show itself only once, and VoiceOver, hardware keyboards and Reduce Motion stay in step."
// category: sheets
// minIOSVersion: "17.0"
// version: "1.2.0"
// added: "2026-09-29"
// pro: onboarding-flow
// tags: [onboarding, coach-marks, tour, tips, spotlight, overlay, first-run, accessibility]

import SwiftUI

/// Walks people through the controls on a screen, one stop at a time: everything but the current stop
/// is dimmed, an ink ring draws around it, and a liquid glass callout explains it, with Skip and Next as a liquid pair.
///
/// Mark each control with `.spotlightAnchor("compose")`, then apply `.spotlightTour` once, high in the
/// hierarchy: on the `NavigationStack` or `TabView`, so the scrim covers the bars too, or on a sheet's
/// root. Anchors anywhere inside it are found, toolbar items included. Taps inside the cutout reach the
/// real control. Steps whose anchor is not on screen are skipped; while none is on screen, the tour waits.
///
/// - Parameters:
///   - isPresented: Shows the tour while `true`. Done, Skip and Escape set it back to `false`. Works with `@AppStorage` too, for example `@AppStorage("inbox.showTour") var showTour = true`, which then stays off once the tour has been seen.
///   - step: Optional binding to the current step's index in `steps`, to read it or drive it (move on when someone completes an action, resume a tour). The tour writes it as people move through and sets it back to 0 when the tour is finished or skipped. `nil` keeps it internal.
///   - steps: The stops in order. Each names the anchor it points at, its title and message, and optionally a symbol, the cutout's shape and its padding.
///   - showOnceKey: A `UserDefaults` key. When set, the tour presents itself (by setting `isPresented`) the first time the view appears, once the screen has settled, and records under this key when it is finished or skipped, so it never presents itself again. Setting `isPresented` yourself always presents it. Reset with `SpotlightTour.resetShowOnce(_:)`.
///   - advancesOnTargetTap: Tapping the highlighted control also moves the tour on, as well as running the control's own action. Defaults to `true`.
///   - messages: The built-in copy: Next, Done, Skip and the step count. Defaults are localizable through your String Catalog.
///   - style: Colors and metrics. Defaults to the SwiftPieces house palette, adapting to light and dark, with the ink ring, current step and Next bubble.
///   - onFinish: Called when the tour ends with Done (`.completed`) or Skip (`.skipped`), for analytics or to save that it was seen. Not called when you set `isPresented` to `false` yourself.
public extension View {
    /// Marks this view as a stop a spotlight tour can point at.
    ///
    /// The tour reads the view's frame on screen, so the anchor can sit anywhere under the view that
    /// applies `.spotlightTour`, toolbar items included. Use one id per stop.
    ///
    /// - Parameter id: The name a `SpotlightTour.Step` uses to point at this view.
    func spotlightAnchor(_ id: String) -> some View {
        modifier(SpotlightAnchorModifier(id: id))
    }

    /// Presents a spotlight tour over this view while `isPresented` is `true`.
    func spotlightTour(
        isPresented: Binding<Bool>,
        step: Binding<Int>? = nil,
        steps: [SpotlightTour.Step],
        showOnceKey: String? = nil,
        advancesOnTargetTap: Bool = true,
        messages: SpotlightTour.Messages = .standard,
        style: SpotlightTour.Style = .standard,
        onFinish: ((SpotlightTour.Outcome) -> Void)? = nil
    ) -> some View {
        modifier(SpotlightTour(isPresented: isPresented, step: step, steps: steps, showOnceKey: showOnceKey, advancesOnTargetTap: advancesOnTargetTap, messages: messages, style: style, onFinish: onFinish))
    }

    /// Presents a spotlight tour the first time this view appears, and never again once it has been
    /// finished or skipped. Completion is stored in `UserDefaults.standard` under `showOnceKey`.
    func spotlightTour(
        _ steps: [SpotlightTour.Step],
        showOnceKey: String,
        advancesOnTargetTap: Bool = true,
        messages: SpotlightTour.Messages = .standard,
        style: SpotlightTour.Style = .standard,
        onFinish: ((SpotlightTour.Outcome) -> Void)? = nil
    ) -> some View {
        modifier(SpotlightTourOnce(steps: steps, key: showOnceKey, advancesOnTargetTap: advancesOnTargetTap, messages: messages, style: style, onFinish: onFinish))
    }
}

/// The spotlight tour modifier. Use `.spotlightTour(isPresented:steps:)`.
public struct SpotlightTour: ViewModifier {
    // MARK: Public types

    /// One stop of the tour.
    public struct Step: Hashable, Sendable {
        /// The `spotlightAnchor` id this step points at.
        public var anchor: String
        /// A short title, such as the control's name or what it does.
        public var title: String
        /// One or two sentences under the title.
        public var message: String
        /// An optional SF Symbol shown in a tile beside the text.
        public var systemImage: String?
        /// The cutout's shape around the target.
        public var shape: Cutout
        /// Room between the target's edge and the cutout's edge, in points.
        public var padding: CGFloat

        public init(_ anchor: String, title: String, message: String, systemImage: String? = nil, shape: Cutout = .automatic, padding: CGFloat = 8) {
            self.anchor = anchor
            self.title = title
            self.message = message
            self.systemImage = systemImage
            self.shape = shape
            self.padding = max(padding, 0)
        }
    }

    /// The shape of the cutout around a target.
    public enum Cutout: Hashable, Sendable {
        /// Chosen from the target's size: a circle for small, roughly square targets (icon buttons,
        /// avatars), a capsule for short wide ones (fields, pills, text buttons), and a rounded
        /// rectangle for anything larger.
        case automatic
        /// A rounded rectangle for a target with this corner radius. The step's padding is added to the
        /// radius, so the cutout's corners run parallel to the target's.
        case rectangle(cornerRadius: CGFloat)
        /// A capsule around the target.
        case capsule
        /// A circle around the target's centre, wide enough for its longer side.
        case circle
    }

    /// How a tour ended.
    public enum Outcome: Hashable, Sendable {
        /// Done on the last step, or Next past the last stop on screen.
        case completed
        /// Skip, the Escape key, or the VoiceOver escape gesture.
        case skipped
    }

    /// The tour's copy. Every default goes through `String(localized:)`, so it can be translated in
    /// your String Catalog, and any line can be replaced: `.init(done: "Got it")`.
    public struct Messages: Sendable {
        /// The primary button while more steps follow.
        public var next: String
        /// The primary button on the last step.
        public var done: String
        /// The quiet button that ends the tour early.
        public var skip: String
        /// The VoiceOver action that goes back a step.
        public var previous: String
        /// The visible step count, such as "2 of 4".
        public var progress: @Sendable (_ position: Int, _ count: Int) -> String
        /// What VoiceOver reads before each step, such as "Step 2 of 4".
        public var stepLabel: @Sendable (_ position: Int, _ count: Int) -> String

        /// Pass only the lines you want to change.
        public init(
            next: String = String(localized: "Next", comment: "Spotlight tour button that moves to the next step"),
            done: String = String(localized: "Done", comment: "Spotlight tour button on the last step"),
            skip: String = String(localized: "Skip", comment: "Spotlight tour button that ends the tour early"),
            previous: String = String(localized: "Previous step", comment: "Spotlight tour VoiceOver action that goes back a step"),
            progress: @escaping @Sendable (_ position: Int, _ count: Int) -> String = { position, count in
                String(localized: "\(position) of \(count)", comment: "Spotlight tour step count, such as 2 of 4")
            },
            stepLabel: @escaping @Sendable (_ position: Int, _ count: Int) -> String = { position, count in
                String(localized: "Step \(position) of \(count)", comment: "Spotlight tour step count read by VoiceOver")
            }
        ) {
            self.next = next
            self.done = done
            self.skip = skip
            self.previous = previous
            self.progress = progress
            self.stepLabel = stepLabel
        }

        public static var standard: Messages { Messages() }
    }

    /// Colors and metrics. `.standard` is the house palette: a dark scrim in both appearances, a neutral
    /// liquid glass callout, the accent red for the ring and the current step, and ink for the Next bubble.
    public struct Style: Sendable {
        /// The dim over everything but the cutout.
        public var scrim: Color
        /// The ring around the cutout and the current step's capsule: the accent red by default.
        public var accent: Color
        /// Text on the Next bubble.
        public var accentInk: Color
        /// The Next bubble's glass tint, the main action. Ink by default.
        public var action: Color
        /// The glass tint of the callout and its nub. `.clear`, the default, leaves them neutral glass.
        public var surface: Color
        /// The title.
        public var label: Color
        /// The message, the step count and Skip.
        public var secondaryLabel: Color
        /// The other steps' capsules and the symbol tile.
        public var track: Color
        /// Callout corner radius.
        public var cornerRadius: CGFloat
        /// Width of the ring around the cutout.
        public var ringWidth: CGFloat
        /// Widest the callout gets. At accessibility text sizes it may use the full width.
        public var maxWidth: CGFloat

        /// Pass only what you want to change; `nil` keeps the house palette value.
        public init(scrim: Color? = nil, accent: Color? = nil, accentInk: Color? = nil, action: Color? = nil, surface: Color? = nil, label: Color? = nil, secondaryLabel: Color? = nil, track: Color? = nil, cornerRadius: CGFloat = 26, ringWidth: CGFloat = 2, maxWidth: CGFloat = 360) {
            self.scrim = scrim ?? Color(uiColor: UIColor { @Sendable traits in traits.userInterfaceStyle == .dark ? UIColor(white: 0, alpha: 0.58) : UIColor(white: 0.04, alpha: 0.46) })
            self.accent = accent ?? Color(red: 1, green: 0, blue: 0)
            self.action = action ?? .primary
            self.accentInk = accentInk ?? Color(uiColor: .systemBackground)
            self.surface = surface ?? .clear
            self.label = label ?? adaptive(light: 0x0A0A0A, dark: 0xFAFAFA)
            self.secondaryLabel = secondaryLabel ?? adaptive(light: 0x404040, dark: 0xB8B8B8)
            self.track = track ?? adaptive(light: 0xDADADA, dark: 0x3A3A3A)
            self.cornerRadius = cornerRadius
            self.ringWidth = max(ringWidth, 0)
            self.maxWidth = max(maxWidth, 240)
        }

        public static let standard = Style()
    }

    /// Clears what `showOnceKey` stored, so the tour presents itself again the next time its view
    /// appears. Handy behind a "Show tips again" setting.
    public static func resetShowOnce(_ key: String) {
        UserDefaults.standard.removeObject(forKey: key)
    }

    // MARK: State

    @Binding private var isPresented: Bool
    private let externalStep: Binding<Int>?
    @State private var ownStep = 0
    @State private var registry = SpotlightRegistry()
    @State private var mounted = false
    /// The overlay is up, so the content underneath is hidden from VoiceOver.
    @State private var covering = false
    @State private var stepTick = 0
    @State private var finishTick = 0

    private let steps: [Step]
    private let showOnceKey: String?
    private let advancesOnTargetTap: Bool
    private let messages: Messages
    private let style: Style
    private let onFinish: ((Outcome) -> Void)?

    public init(isPresented: Binding<Bool>, step: Binding<Int>? = nil, steps: [Step], showOnceKey: String? = nil, advancesOnTargetTap: Bool = true, messages: Messages = .standard, style: Style = .standard, onFinish: ((Outcome) -> Void)? = nil) {
        self._isPresented = isPresented
        self.externalStep = step
        self.steps = steps
        self.showOnceKey = showOnceKey
        self.advancesOnTargetTap = advancesOnTargetTap
        self.messages = messages
        self.style = style
        self.onFinish = onFinish
    }

    private var index: Int { externalStep?.wrappedValue ?? ownStep }

    private func setIndex(_ value: Int) {
        if let externalStep { externalStep.wrappedValue = value } else { ownStep = value }
    }

    // MARK: Body

    public func body(content: Content) -> some View {
        content
            .environment(\.spotlightRegistry, registry)
            .accessibilityHidden(covering && isPresented && !steps.isEmpty)
            .overlay {
                if mounted, !steps.isEmpty {
                    // Respects the safe area (and the keyboard), so the callout stays inside it; the
                    // layer inside ignores it, so the scrim covers the whole screen.
                    GeometryReader { safe in
                        SpotlightLayer(
                            isPresented: isPresented && !steps.isEmpty,
                            index: index,
                            steps: steps,
                            registry: registry,
                            safeFrame: safe.frame(in: .global),
                            advancesOnTargetTap: advancesOnTargetTap,
                            messages: messages,
                            style: style,
                            move: move,
                            finish: finish,
                            covering: { covering = $0 },
                            closed: { if !isPresented { mounted = false } }
                        )
                    }
                }
            }
            .onChange(of: isPresented, initial: true) { _, presented in
                if presented { mounted = true }
            }
            .task(id: showOnceKey) { await presentOnce() }
            .sensoryFeedback(.selection, trigger: stepTick)
            .sensoryFeedback(.impact(flexibility: .soft, intensity: 0.8), trigger: finishTick)
    }

    // MARK: Behaviour

    private func move(to value: Int) {
        guard value != index else { return }
        stepTick += 1
        setIndex(value)
    }

    private func finish(_ outcome: Outcome) {
        guard isPresented else { return }
        finishTick += 1
        isPresented = false
        setIndex(0)
        if let showOnceKey { UserDefaults.standard.set(true, forKey: showOnceKey) }
        onFinish?(outcome)
    }

    /// Presents the tour once its view has settled, unless it was finished or skipped before.
    private func presentOnce() async {
        guard let key = showOnceKey, !UserDefaults.standard.bool(forKey: key) else { return }
        try? await Task.sleep(for: .milliseconds(600))
        guard !Task.isCancelled, !UserDefaults.standard.bool(forKey: key), !isPresented else { return }
        isPresented = true
    }
}

// MARK: - Show once

private struct SpotlightTourOnce: ViewModifier {
    let steps: [SpotlightTour.Step]
    let key: String
    let advancesOnTargetTap: Bool
    let messages: SpotlightTour.Messages
    let style: SpotlightTour.Style
    let onFinish: ((SpotlightTour.Outcome) -> Void)?
    @State private var presented = false

    func body(content: Content) -> some View {
        content.modifier(SpotlightTour(isPresented: $presented, steps: steps, showOnceKey: key, advancesOnTargetTap: advancesOnTargetTap, messages: messages, style: style, onFinish: onFinish))
    }
}

// MARK: - Anchors

/// Where every anchor under one tour is on screen, which one is current, and taps on it. Shared down
/// the environment, so anchors inside toolbar items and other hosted content report too.
@MainActor
@Observable
private final class SpotlightRegistry {
    /// Anchor frames in the window's coordinates.
    var frames: [String: CGRect] = [:]
    /// The anchor the tour is pointing at, so only it listens for taps.
    var current: String?
    var tapCount = 0
    @ObservationIgnored var tappedAnchor: String?
    /// Keyboard commands. A shortcut can hold on to the action of an earlier render, so it only sends a
    /// command here and the tour acts on it with what is on screen now.
    var commandCount = 0
    @ObservationIgnored var command: SpotlightCommand = .next

    nonisolated init() {}

    func report(_ id: String, _ frame: CGRect) {
        if frames[id] != frame { frames[id] = frame }
    }

    func remove(_ id: String) {
        if frames[id] != nil { frames[id] = nil }
    }

    func tapped(_ id: String) {
        tappedAnchor = id
        tapCount += 1
    }

    func send(_ command: SpotlightCommand) {
        self.command = command
        commandCount += 1
    }
}

private enum SpotlightCommand {
    case next, back, skip
}

private struct SpotlightRegistryKey: EnvironmentKey {
    static let defaultValue: SpotlightRegistry? = nil
}

private extension EnvironmentValues {
    var spotlightRegistry: SpotlightRegistry? {
        get { self[SpotlightRegistryKey.self] }
        set { self[SpotlightRegistryKey.self] = newValue }
    }
}

private struct SpotlightAnchorModifier: ViewModifier {
    let id: String
    @Environment(\.spotlightRegistry) private var registry

    func body(content: Content) -> some View {
        let isCurrent = registry?.current == id
        content
            // Window coordinates: they cross hosting boundaries (toolbar items) that preferences may not.
            .onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: { frame in
                registry?.report(id, frame)
            }
            .onDisappear { registry?.remove(id) }
            // Runs alongside the control's own action, and only while this anchor is the current stop.
            .simultaneousGesture(TapGesture().onEnded { registry?.tapped(id) }, including: isCurrent ? .all : .subviews)
    }
}

// MARK: - Layer

/// The cutout in the layer's coordinates.
private struct SpotlightHole: Equatable {
    var rect: CGRect
    var radius: CGFloat

    func expanded(by amount: CGFloat) -> SpotlightHole {
        SpotlightHole(rect: rect.insetBy(dx: -amount, dy: -amount), radius: radius + amount)
    }
}

/// What the layer shows right now.
private struct SpotlightResolution: Equatable {
    /// The step on screen.
    var display: Int?
    var hole: SpotlightHole?
    /// 1-based position among the steps on screen, and how many there are.
    var position = 0
    var count = 0
    var next: Int?
    var previous: Int?
    var bounds: CGRect = .zero
    var safe: CGRect = .zero
}

/// Which steps have their anchor on screen, for the committed step. A change of any of these is
/// what can change the step shown.
private struct SpotlightAvailability: Equatable {
    var index: Int
    var available: [Int]
    var presented: Bool
}

/// The anchors' frames in the layer's coordinates, measured once per layout.
private struct SpotlightGeometry {
    var bounds: CGRect
    var safe: CGRect
    var frames: [Int: CGRect] = [:]
    var available: [Int] = []

    @MainActor
    init(_ proxy: GeometryProxy, safeFrame: CGRect, steps: [SpotlightTour.Step], frames global: [String: CGRect]) {
        let origin = proxy.frame(in: .global).origin
        bounds = CGRect(origin: .zero, size: proxy.size)
        safe = safeFrame.offsetBy(dx: -origin.x, dy: -origin.y).intersection(bounds)
        if safe.isNull || safe.width < 120 || safe.height < 120 { safe = bounds }
        for (i, step) in steps.enumerated() {
            guard let frame = global[step.anchor] else { continue }
            let local = frame.offsetBy(dx: -origin.x, dy: -origin.y)
            frames[i] = local
            if Self.isOnScreen(local, in: bounds) { available.append(i) }
        }
    }

    /// Mostly visible: at least half of it, or a good part of the screen for targets larger than it.
    static func isOnScreen(_ frame: CGRect, in bounds: CGRect) -> Bool {
        guard frame.width >= 1, frame.height >= 1 else { return false }
        let visible = frame.intersection(bounds)
        guard !visible.isNull, !visible.isEmpty else { return false }
        return visible.width * visible.height >= frame.width * frame.height * 0.5
            || (visible.width >= bounds.width * 0.5 && visible.height >= bounds.height * 0.3)
    }

    /// The step shown, its cutout and where it sits among the steps on screen. A shown step whose anchor
    /// is gone (removed from the screen) gives way at once to the next one there is.
    func resolution(showing shown: Int?, index: Int, steps: [SpotlightTour.Step]) -> SpotlightResolution {
        var result = SpotlightResolution(bounds: bounds, safe: safe)
        let display = shown.flatMap { frames[$0] != nil ? $0 : nil } ?? (shown == nil ? nil : available.first { $0 >= index })
        guard let display, let target = frames[display] else { return result }
        result.display = display
        result.hole = Self.hole(around: target, for: steps[display])
        result.position = available.filter { $0 < display }.count + 1
        result.count = available.count + (available.contains(display) ? 0 : 1)
        result.next = available.first { $0 > display }
        result.previous = available.last { $0 < display }
        return result
    }

    /// The cutout around a target: the step's shape (or one picked from the target's size) plus its padding.
    static func hole(around target: CGRect, for step: SpotlightTour.Step) -> SpotlightHole {
        let p = step.padding
        var shape = step.shape
        if shape == .automatic {
            let long = max(target.width, target.height), short = min(target.width, target.height)
            if long <= 64, long - short <= long * 0.25 {
                shape = .circle
            } else if target.height <= 52, target.width >= target.height * 1.6 {
                shape = .capsule
            } else {
                shape = .rectangle(cornerRadius: 18)
            }
        }
        switch shape {
        case .circle:
            let d = max(target.width, target.height) + p * 2
            return SpotlightHole(rect: CGRect(x: target.midX - d / 2, y: target.midY - d / 2, width: d, height: d), radius: d / 2)
        case .capsule:
            let rect = target.insetBy(dx: -p, dy: -p)
            return SpotlightHole(rect: rect, radius: min(rect.width, rect.height) / 2)
        case .rectangle(let corner):
            let rect = target.insetBy(dx: -p, dy: -p)
            return SpotlightHole(rect: rect, radius: min(max(corner, 0) + p, min(rect.width, rect.height) / 2))
        case .automatic:
            return SpotlightHole(rect: target.insetBy(dx: -p, dy: -p), radius: 18 + p)
        }
    }
}

private struct SpotlightLayer: View {
    let isPresented: Bool
    let index: Int
    let steps: [SpotlightTour.Step]
    let registry: SpotlightRegistry
    let safeFrame: CGRect
    let advancesOnTargetTap: Bool
    let messages: SpotlightTour.Messages
    let style: SpotlightTour.Style
    let move: (Int) -> Void
    let finish: (SpotlightTour.Outcome) -> Void
    let covering: (Bool) -> Void
    let closed: () -> Void

    @Environment(\.layoutDirection) private var direction
    /// The step on screen. It follows the committed step at once, but waits a moment before giving up on
    /// an anchor: toolbar items report a beat after the content, and a rotation briefly measures the old
    /// frames against the new bounds.
    @State private var shown: Int?
    @State private var latest = SpotlightAvailability(index: 0, available: [], presented: false)
    @State private var pending: Task<Void, Never>?

    var body: some View {
        GeometryReader { proxy in
            let geometry = SpotlightGeometry(proxy, safeFrame: safeFrame, steps: steps, frames: registry.frames)
            SpotlightStage(
                isPresented: isPresented,
                resolution: geometry.resolution(showing: shown, index: index, steps: steps),
                steps: steps,
                registry: registry,
                advancesOnTargetTap: advancesOnTargetTap,
                messages: messages,
                style: style,
                direction: direction,
                move: move,
                finish: finish,
                covering: covering,
                closed: closed
            )
            .onChange(of: SpotlightAvailability(index: index, available: geometry.available, presented: isPresented), initial: true) { old, new in
                update(from: old, to: new)
            }
        }
        .ignoresSafeArea()
        // Anchor frames are physical window coordinates, so the layer is laid out left to right;
        // the callout's content gets the caller's direction back.
        .environment(\.layoutDirection, .leftToRight)
        .onDisappear { pending?.cancel() }
    }

    private func update(from old: SpotlightAvailability, to new: SpotlightAvailability) {
        latest = new
        pending?.cancel()
        guard new.presented else { return }
        if !old.presented || shown == nil {
            // Presenting: show the committed step as soon as its anchor is there. Toolbar items report a
            // beat after the content, so a missing one gets a moment before the tour starts further on.
            if new.available.contains(new.index) {
                shown = new.index
            } else {
                shown = nil
                settle(after: .milliseconds(350))
            }
        } else if old.index != new.index {
            // Moved on purpose (Next, Back, a target tap or your binding): go now.
            shown = new.available.first { $0 >= new.index }
        } else if let current = shown, !new.available.contains(current) {
            // The step shown left the screen: give it a moment, then move on to what is there.
            settle(after: .milliseconds(350))
        }
    }

    private func settle(after delay: Duration) {
        pending = Task { @MainActor in
            try? await Task.sleep(for: delay)
            guard !Task.isCancelled else { return }
            let now = latest
            if let current = shown, now.available.contains(current) { return }
            shown = now.available.first { $0 >= now.index }
        }
    }
}

// MARK: - Stage

private struct SpotlightStage: View {
    let isPresented: Bool
    let resolution: SpotlightResolution
    let steps: [SpotlightTour.Step]
    let registry: SpotlightRegistry
    let advancesOnTargetTap: Bool
    let messages: SpotlightTour.Messages
    let style: SpotlightTour.Style
    let direction: LayoutDirection
    let move: (Int) -> Void
    let finish: (SpotlightTour.Outcome) -> Void
    let covering: (Bool) -> Void
    let closed: () -> Void

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.dynamicTypeSize) private var typeSize
    @State private var shown = false
    @State private var session = 0
    /// The last resolution with a step on screen, drawn while the layer fades out.
    @State private var last: SpotlightResolution?
    /// Reduce Motion: the previous cutout, fading out while the new one fades in.
    @State private var fading: SpotlightHole?
    @State private var fadeKey = 0
    @State private var nudge = 0
    @State private var dragX: CGFloat = 0
    /// The callout card's height, so a step change can tell how far the card will travel.
    @State private var cardHeight: CGFloat = 0
    /// When the current swipe took hold, so its first moments can blend onto the finger. `nil` between swipes.
    @State private var grabbedAt: Date?
    /// Resets when the system cancels a swipe, which skips onEnded.
    @GestureState private var swiping = false
    @AccessibilityFocusState private var textFocus: Bool

    private var visible: Bool { isPresented && resolution.display != nil }
    private var shownResolution: SpotlightResolution? { resolution.display != nil ? resolution : last }
    private var motion: PieceMotion { PieceMotion(reduceMotion: reduceMotion) }
    /// The cue card trails the light: the same moment on a softer spring, so it lands a beat after the cutout.
    private var trail: Animation { motion.follow(PieceMotion.calm, rank: 2) }
    /// The trail from stop to stop. Its give grows with the trip, and the nub's tip lands only about 9 pt from the
    /// new ring, so on a long trip the bounce eases off until the card overshoots by at most 6 pt: the nub never
    /// reaches the ring and the card never leaves the safe area. While the new stop is drawn, `last` still holds the
    /// stop the card is leaving.
    private var stopTrail: Animation {
        guard !reduceMotion, let from = last, from.display != resolution.display, let leaving = from.hole, let hole = resolution.hole else { return trail }
        let a = calloutLayout(from, hole: leaving).card(height: cardHeight).frame
        let b = calloutLayout(resolution, hole: hole).card(height: cardHeight).frame
        let bounce = spotlightBounce(overshoot: 6, travel: max(abs(a.minX - b.minX), abs(a.minY - b.minY)))
        // The trail is 0.58 s with a bounce of 0.24; a shorter trip keeps all of it.
        return bounce < 0.24 ? .spring(duration: 0.58, bounce: bounce) : trail
    }
    /// How far out the cutout starts when the tour irises in.
    private static let iris: CGFloat = 44

    var body: some View {
        ZStack {
            if let current = shownResolution, let hole = current.hole, let display = current.display {
                let drawn = shown || reduceMotion ? hole : hole.expanded(by: Self.iris)
                SpotlightScrim(hole: drawn, fading: fading, fadeKey: fadeKey, color: style.scrim, reduceMotion: reduceMotion)
                    .opacity(shown ? 1 : 0)
                    .onTapGesture { nudgeCallout() }
                    .accessibilityHidden(true)

                if shown {
                    SpotlightRing(hole: hole, color: style.accent, width: style.ringWidth, delay: ringDelay(to: hole, display: display))
                        .id("\(session)-\(display)")
                        // A deliberate quick fade: the ring a step change leaves behind is all but gone by the time the
                        // cutout is halfway to its next stop, where dismiss's tail would leave it outlining an empty
                        // spot. On exit it clears just ahead of the scrim. Under Reduce Motion it crossfades with the cutout.
                        .transition(.opacity.animation(reduceMotion ? motion.morph : .easeOut(duration: 0.15)))
                        .allowsHitTesting(false)
                        .accessibilityHidden(true)
                }

                callout(current, step: steps[display], hole: hole)
                    .id(reduceMotion ? display : -1)
                    .transition(.opacity)
            }
        }
        // The cutout leads: it changes place and form without overshoot, so its corners never wobble, it never
        // uncovers a sliver of the controls beside its target, and the ring never lands ahead of it. The morph has a
        // little give, so the cutout takes the no-overshoot spring; the callout trailing it carries the give.
        .animation(motion.value, value: resolution.display)
        .allowsHitTesting(visible && shown)
        .accessibilityElement(children: .contain)
        .accessibilityAddTraits(visible ? .isModal : [])
        .accessibilityAction(.escape) { if visible { skip() } }
        .onChange(of: visible, initial: true) { _, isVisible in
            isVisible ? appear() : disappear()
            covering(isVisible)
        }
        .onChange(of: resolution, initial: true) { old, new in
            if new.display != nil { last = new }
            let anchor = new.display.map { steps[$0].anchor }
            if registry.current != anchor { registry.current = anchor }
            guard let display = new.display, let previous = old.display, display != previous, shown else { return }
            if reduceMotion, let hole = old.hole {
                fading = hole
                fadeKey += 1
            }
            announce(new, step: steps[display])
        }
        .onChange(of: registry.commandCount) {
            switch registry.command {
            case .next: next()
            case .back: back()
            case .skip: skip()
            }
        }
        .onChange(of: registry.tapCount) {
            guard advancesOnTargetTap, shown, let display = resolution.display, registry.tappedAnchor == steps[display].anchor else { return }
            // After the control's own action has run.
            Task { @MainActor in next() }
        }
        // A swipe the system cancelled (a call, an alert) never ran onEnded, so bring the callout home here.
        // After a normal release onEnded has already cleared the grab, so this does nothing.
        .onChange(of: swiping) { _, isSwiping in
            guard !isSwiping, grabbedAt != nil else { return }
            grabbedAt = nil
            withAnimation(motion.snap) { dragX = 0 }
        }
        .sensoryFeedback(.impact(flexibility: .rigid, intensity: 0.45), trigger: nudge)
    }

    /// How long a new ring waits before drawing: until the cutout is within 2 pt of it, so a long jump waits longer
    /// than a short one and the arc never floats ahead of the light. While the new ring is made, `last` still holds
    /// the stop the cutout is leaving.
    private func ringDelay(to hole: SpotlightHole, display: Int) -> Double {
        guard let from = last?.hole, last?.display != display else {
            // Presenting: the iris closes in on the reveal spring, whose slight bounce only lands it sooner.
            return spotlightLanding(travel: Self.iris, response: PieceMotion.calm.duration)
        }
        let a = from.rect, b = hole.rect
        let travel = max(abs(a.minX - b.minX), abs(a.minY - b.minY), abs(a.maxX - b.maxX), abs(a.maxY - b.maxY))
        // The cutout moves on the value role's spring, 0.35 s with no bounce. Never before the old ring has cleared
        // at 0.15 s.
        return max(spotlightLanding(travel: travel, response: 0.35), 0.15)
    }

    // MARK: Callout

    /// Places the callout for one stop: around the target and its ring, inside the safe area with margins.
    private func calloutLayout(_ current: SpotlightResolution, hole: SpotlightHole) -> SpotlightCalloutLayout {
        let ring = style.ringWidth
        return SpotlightCalloutLayout(target: hole.rect.insetBy(dx: -ring, dy: -ring), safe: current.safe.insetBy(dx: 16, dy: 10), maxWidth: typeSize.isAccessibilitySize ? .infinity : style.maxWidth, gap: 16, nub: CGSize(width: 20, height: 9), inset: style.cornerRadius * 0.8)
    }

    private func callout(_ current: SpotlightResolution, step: SpotlightTour.Step, hole: SpotlightHole) -> some View {
        let layout = calloutLayout(current, hole: hole)
        let target = layout.target
        let anchor = UnitPoint(x: current.bounds.width > 0 ? target.midX / current.bounds.width : 0.5, y: current.bounds.height > 0 ? target.midY / current.bounds.height : 0.5)
        // A tap on the scrim swells the callout for a beat, out from the target. Under Reduce Motion it shades for
        // the same beat instead (darker in light mode, lighter in dark). Copied out of `self`, since the animator's
        // content runs off the body.
        let swell: CGFloat = reduceMotion ? 0 : 0.035
        let flash: Double = reduceMotion ? (colorScheme == .dark ? 0.1 : -0.08) : 0
        let tint = style.surface == .clear ? nil : style.surface
        // The panel faces the target with its nub; Skip and Next sit on the far side, so they never come between.
        let pairOnTop = !layout.card(height: cardHeight).below
        return PieceLiquidGroup {
            layout {
                SpotlightCallout(
                    step: step,
                    key: current.display ?? 0,
                    position: current.position,
                    count: current.count,
                    isLast: current.next == nil,
                    canGoBack: current.previous != nil,
                    pairOnTop: pairOnTop,
                    messages: messages,
                    style: style,
                    textFocus: $textFocus,
                    next: next,
                    back: back,
                    skip: skip,
                    send: { [registry] in registry.send($0) }
                )
                .environment(\.layoutDirection, direction)
                // The card moves as one piece, so a part that arrives mid-trip (Skip coming back, a symbol tile) rides
                // with it instead of appearing where the card will land.
                .geometryGroup()
                .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { cardHeight = $0 }
                .gesture(swipe)
                // The nub is glass too, in the same group, so it melts into the panel's edge as one pointer.
                Color.clear.pieceLiquid(SpotlightNub(pointsUp: true), tint: tint, interactive: false)
                Color.clear.pieceLiquid(SpotlightNub(pointsUp: false), tint: tint, interactive: false)
            }
        }
        .offset(x: dragX)
        .keyframeAnimator(initialValue: CGFloat(0), trigger: nudge) { content, pulse in
            content
                .scaleEffect(1 + swell * pulse, anchor: anchor)
                .brightness(flash * Double(pulse))
        } keyframes: { _ in
            KeyframeTrack {
                CubicKeyframe(1, duration: 0.12)
                SpringKeyframe(0, duration: 0.38, spring: PieceMotion.elastic)
            }
        }
        .opacity(shown ? 1 : 0)
        .scaleEffect(shown || reduceMotion ? 1 : 0.94, anchor: anchor)
        // The card follows the cutout from stop to stop and out of it on presenting, and leaves with it.
        .animation(stopTrail, value: resolution.display)
        .animation(shown ? trail : motion.dismiss, value: shown)
    }

    /// The callout's offset for a horizontal drag of `t`: close to the finger at first and firmer the further it
    /// goes, like a card on a tether, and firmer still toward a step that isn't there.
    private func swipeOffset(for t: CGFloat) -> CGFloat {
        let forward = direction == .rightToLeft ? t > 0 : t < 0
        return forward || resolution.previous != nil
            ? PieceMotion.rubberBand(t, limit: 80, coefficient: 1)
            : PieceMotion.rubberBand(t, limit: 24)
    }

    /// Swipe toward the end of the line to go on, back toward its start to go back.
    private var swipe: some Gesture {
        DragGesture(minimumDistance: 14)
            .updating($swiping) { _, state, _ in state = true }
            .onChanged { value in
                let x = swipeOffset(for: value.translation.width)
                let start = grabbedAt ?? value.time
                grabbedAt = start
                // The first moments blend onto the finger, so neither the hop past the minimum distance nor a grab
                // while the card is still landing jumps. After that it stays under the finger, unanimated.
                if value.time.timeIntervalSince(start) < 0.1 {
                    withAnimation(motion.press) { dragX = x }
                } else {
                    dragX = x
                }
            }
            .onEnded { value in
                grabbedAt = nil
                let t = value.predictedEndTranslation.width
                let forward = direction == .rightToLeft ? t > 0 : t < 0
                let commits = abs(value.translation.width) > 40 || abs(t) > 110
                let moves = commits && (forward || resolution.previous != nil)
                // The card's own speed through the band, not the finger's. Going on, it carries that speed into the
                // trip to the next stop on the trailing spring; otherwise it springs home from it.
                let x = value.translation.width
                let speed = (swipeOffset(for: x + value.velocity.width * 0.01) - swipeOffset(for: x)) / 0.01
                withAnimation(motion.settle(velocity: speed, from: dragX, to: 0, spring: moves ? PieceMotion.calm : PieceMotion.elastic)) { dragX = 0 }
                guard commits else { return }
                if forward { next() } else { back() }
            }
    }

    // MARK: Actions

    private func next() {
        guard visible else { return }
        if let target = resolution.next {
            move(target)
        } else {
            finish(.completed)
        }
    }

    private func back() {
        guard visible, let previous = resolution.previous else { return }
        move(previous)
    }

    private func skip() {
        guard visible else { return }
        finish(.skipped)
    }

    /// One counter drives the callout's beat and its haptic, so every tap gets exactly one of each.
    private func nudgeCallout() {
        nudge += 1
    }

    private func appear() {
        guard !shown else { return }
        session += 1
        fading = nil
        dragX = 0
        grabbedAt = nil
        // The iris closes calmly onto the first stop; the callout trails it out of the target.
        withAnimation(motion.reveal) { shown = true }
        Task { @MainActor in
            try? await Task.sleep(for: .milliseconds(350))
            guard visible else { return }
            textFocus = true
        }
    }

    private func disappear() {
        if registry.current != nil { registry.current = nil }
        guard shown else {
            if !isPresented { closed() }
            return
        }
        // Out quicker than it came in, all together.
        withAnimation(motion.dismiss) {
            shown = false
        } completion: {
            if !isPresented { closed() }
        }
    }

    private func announce(_ current: SpotlightResolution, step: SpotlightTour.Step) {
        var parts: [String] = []
        if current.count > 1 { parts.append(messages.stepLabel(current.position, current.count)) }
        parts.append(step.title)
        parts.append(step.message)
        AccessibilityNotification.Announcement(parts.joined(separator: ". ")).post()
    }
}

// MARK: - Scrim and ring

/// The dim with the cutout punched out of it. Taps on the dim are caught; taps in the cutout fall
/// through to the content underneath.
private struct SpotlightScrim: View {
    let hole: SpotlightHole
    let fading: SpotlightHole?
    let fadeKey: Int
    let color: Color
    let reduceMotion: Bool

    var body: some View {
        ZStack {
            Rectangle().fill(color)
            SpotlightHoleShape(rect: hole.rect, radius: hole.radius)
                .fill(.black)
                .modifier(SpotlightFade(from: reduceMotion && fading != nil ? 0 : 1, to: 1))
                .id(fadeKey)
                .blendMode(.destinationOut)
            if reduceMotion, let fading {
                SpotlightHoleShape(rect: fading.rect, radius: fading.radius)
                    .fill(.black)
                    .modifier(SpotlightFade(from: 1, to: 0))
                    .id(-fadeKey - 1)
                    .blendMode(.destinationOut)
            }
        }
        .compositingGroup()
        .contentShape(SpotlightScrimHitShape(hole: hole), eoFill: true)
    }
}

/// Fades its content from one opacity to another once, when it appears. Only Reduce Motion's crossfade of the
/// cutout uses it, on the morph's beat like the callout's crossfade.
private struct SpotlightFade: ViewModifier {
    let from: Double
    let to: Double
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var value: Double?

    func body(content: Content) -> some View {
        content
            .opacity(value ?? from)
            .onAppear {
                guard from != to else { return }
                withAnimation(PieceMotion(reduceMotion: reduceMotion).morph) { value = to }
            }
    }
}

/// The ink ring just outside the cutout. It draws itself in from the top once the cutout has landed, or is simply
/// there under Reduce Motion.
private struct SpotlightRing: View {
    let hole: SpotlightHole
    let color: Color
    let width: CGFloat
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var drawn: CGFloat = 0
    /// Taken once, when the ring is made: the stage's record of the stop it left moves on right after.
    @State private var delay: Double

    init(hole: SpotlightHole, color: Color, width: CGFloat, delay: Double) {
        self.hole = hole
        self.color = color
        self.width = width
        _delay = State(initialValue: delay)
    }

    var body: some View {
        SpotlightHoleShape(rect: hole.rect.insetBy(dx: -width / 2, dy: -width / 2), radius: hole.radius + width / 2)
            .trim(from: 0, to: reduceMotion ? 1 : drawn)
            .stroke(color, style: StrokeStyle(lineWidth: width, lineCap: .round, lineJoin: .round))
            .onAppear {
                guard !reduceMotion else { return }
                withAnimation(PieceMotion(reduceMotion: reduceMotion).reveal.delay(delay)) { drawn = 1 }
            }
    }
}

/// How long a spring with no bounce and this `response` takes to bring a move of `travel` points within `tolerance`
/// of its stop: the time where (1 + ωt)e^(-ωt) = tolerance / travel, solved by fixed-point iteration.
nonisolated private func spotlightLanding(travel: CGFloat, response: Double, tolerance: CGFloat = 2) -> Double {
    guard travel > tolerance, response > 0 else { return 0 }
    let left = Double(tolerance / travel)
    var x = -log(left)
    for _ in 0..<4 { x = log((1 + x) / left) }
    return x * response / (2 * .pi)
}

/// The most bounce a spring can have and still overshoot a move of `travel` points by at most `overshoot`. With
/// damping ratio ζ = 1 - bounce, a spring overshoots by e^(-πζ/√(1-ζ²)) of its move, so ζ = l/√(π² + l²) where
/// l = ln(travel / overshoot).
nonisolated private func spotlightBounce(overshoot: CGFloat, travel: CGFloat) -> Double {
    guard travel > overshoot, overshoot > 0 else { return 1 }
    let l = Double(log(travel / overshoot))
    return 1 - l / (Double.pi * Double.pi + l * l).squareRoot()
}

/// A rounded rectangle with circular corners that starts at the top centre and runs clockwise, so a
/// trimmed ring draws in from the top. Circles and capsules are the same shape with a full radius,
/// which is what lets one cutout morph into another.
private struct SpotlightHoleShape: Shape {
    var rect: CGRect
    var radius: CGFloat

    var animatableData: AnimatablePair<CGRect.AnimatableData, CGFloat> {
        get { AnimatablePair(rect.animatableData, radius) }
        set {
            rect.animatableData = newValue.first
            radius = newValue.second
        }
    }

    func path(in _: CGRect) -> Path {
        spotlightPath(rect, radius)
    }
}

private struct SpotlightScrimHitShape: Shape {
    let hole: SpotlightHole

    func path(in rect: CGRect) -> Path {
        var path = Path(rect)
        path.addPath(spotlightPath(hole.rect, hole.radius))
        return path
    }
}

nonisolated private func spotlightPath(_ rect: CGRect, _ radius: CGFloat) -> Path {
    var path = Path()
    guard rect.width > 0, rect.height > 0 else { return path }
    let r = max(0, min(radius, min(rect.width, rect.height) / 2))
    path.move(to: CGPoint(x: rect.midX, y: rect.minY))
    path.addArc(tangent1End: CGPoint(x: rect.maxX, y: rect.minY), tangent2End: CGPoint(x: rect.maxX, y: rect.maxY), radius: r)
    path.addArc(tangent1End: CGPoint(x: rect.maxX, y: rect.maxY), tangent2End: CGPoint(x: rect.minX, y: rect.maxY), radius: r)
    path.addArc(tangent1End: CGPoint(x: rect.minX, y: rect.maxY), tangent2End: CGPoint(x: rect.minX, y: rect.minY), radius: r)
    path.addArc(tangent1End: CGPoint(x: rect.minX, y: rect.minY), tangent2End: CGPoint(x: rect.midX, y: rect.minY), radius: r)
    path.closeSubpath()
    return path
}

// MARK: - Callout

/// Places the callout below the target when it fits, else above, else on the roomier side, always
/// inside the margins; and the nub on the edge facing the target, under its centre.
private struct SpotlightCalloutLayout: Layout {
    var target: CGRect
    var safe: CGRect
    var maxWidth: CGFloat
    var gap: CGFloat
    var nub: CGSize
    var inset: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        proposal.replacingUnspecifiedDimensions()
    }

    /// Where a card of `height` goes, and whether it sits below the target.
    func card(height: CGFloat) -> (frame: CGRect, below: Bool) {
        let width = min(maxWidth, safe.width)
        let below = target.maxY + gap + height <= safe.maxY
        let above = target.minY - gap - height >= safe.minY
        let placesBelow = below || (!above && safe.maxY - target.maxY >= target.minY - safe.minY)
        var y = placesBelow ? target.maxY + gap : target.minY - gap - height
        y = min(max(y, safe.minY), max(safe.maxY - height, safe.minY))
        let x = min(max(target.midX - width / 2, safe.minX), max(safe.maxX - width, safe.minX))
        return (CGRect(x: x, y: y, width: width, height: height), placesBelow)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        guard subviews.count == 3, safe.width > 0 else { return }
        let height = subviews[0].sizeThatFits(ProposedViewSize(width: min(maxWidth, safe.width), height: nil)).height
        let (card, placesBelow) = self.card(height: height)
        subviews[0].place(at: CGPoint(x: bounds.minX + card.minX, y: bounds.minY + card.minY), proposal: ProposedViewSize(card.size))

        // The nub hides when the callout had to overlap the target.
        let clear = !card.insetBy(dx: 0, dy: 2).intersects(target)
        let low = card.minX + inset + nub.width / 2, high = card.maxX - inset - nub.width / 2
        let nubX = low <= high ? min(max(target.midX, low), high) : card.midX
        subviews[1].place(at: CGPoint(x: bounds.minX + nubX, y: bounds.minY + card.minY + 1), anchor: .bottom, proposal: ProposedViewSize(placesBelow && clear ? nub : .zero))
        subviews[2].place(at: CGPoint(x: bounds.minX + nubX, y: bounds.minY + card.maxY - 1), anchor: .top, proposal: ProposedViewSize(!placesBelow && clear ? nub : .zero))
    }
}

/// A small pointer with a softened tip. Its base is left open: a fill closes it, but a rim stroked around it never
/// draws a line across the panel's edge where the two meet.
private struct SpotlightNub: Shape {
    let pointsUp: Bool

    func path(in rect: CGRect) -> Path {
        var path = Path()
        guard rect.width > 0, rect.height > 0 else { return path }
        let tip = pointsUp ? rect.minY : rect.maxY
        let base = pointsUp ? rect.maxY : rect.minY
        let soft = min(rect.width * 0.14, 3)
        let lift: CGFloat = pointsUp ? 1 : -1
        path.move(to: CGPoint(x: rect.minX, y: base))
        path.addLine(to: CGPoint(x: rect.midX - soft, y: tip + lift * soft * 0.8))
        path.addQuadCurve(to: CGPoint(x: rect.midX + soft, y: tip + lift * soft * 0.8), control: CGPoint(x: rect.midX, y: tip - lift * 0.4))
        path.addLine(to: CGPoint(x: rect.maxX, y: base))
        return path
    }
}

private struct SpotlightCallout: View {
    let step: SpotlightTour.Step
    /// Identifies the step, so a change of step swaps the text.
    let key: Int
    let position: Int
    let count: Int
    let isLast: Bool
    let canGoBack: Bool
    /// Skip and Next sit above the panel, when the callout is above its target.
    let pairOnTop: Bool
    let messages: SpotlightTour.Messages
    let style: SpotlightTour.Style
    var textFocus: AccessibilityFocusState<Bool>.Binding
    let next: () -> Void
    let back: () -> Void
    let skip: () -> Void
    /// Keyboard shortcuts go through the tour's registry (see `SpotlightRegistry.send`).
    let send: (SpotlightCommand) -> Void

    @Environment(\.dynamicTypeSize) private var typeSize
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.layoutDirection) private var direction
    @ScaledMetric(relativeTo: .title3) private var tileSide: CGFloat = 40
    @ScaledMetric(relativeTo: .caption) private var dot: CGFloat = 6
    /// The text on the card. After a change of step it keeps the old text until that has dipped out, then takes
    /// the new one, so words never smear and nothing on the card is rebuilt while it travels.
    @State private var onCard: SpotlightHeader?
    @State private var textOpacity = 1.0
    /// Counts dips, so only the latest step change puts its text on the card when two land close together.
    @State private var dips = 0
    /// Skip and Next: home inside the panel until the callout has arrived, then out on the far side. Next is always
    /// laid out, so the callout keeps its size while the pair is home.
    @State private var buds = PieceBuds()
    /// Where Skip goes home to: the panel it first budded from, or Next, once the last stop calls it in.
    @State private var skipIntoNext = false
    /// The panel's and the pair's frames in the callout, for how far a bubble is from home.
    @State private var frames: [String: CGRect] = [:]
    /// The pair is flowing round the panel to its other side: its glass passes through the panel's, so its words hide
    /// and Next drops its tint until it lands.
    @State private var flowing = false
    @State private var flows = 0

    private enum Part: Hashable { case panel, pair }

    private var content: SpotlightHeader { SpotlightHeader(key: key, step: step, position: position, count: count) }

    private var shownHeader: SpotlightHeader {
        guard let onCard, onCard.key != content.key, !reduceMotion else { return content }
        return onCard
    }

    var body: some View {
        // One structure with the parts in either order, so when the callout flips to the other side of its target the
        // pair flows to the panel's other side instead of being rebuilt.
        VStack(alignment: .trailing, spacing: PieceLiquid.apart) {
            ForEach(pairOnTop ? [Part.pair, .panel] : [Part.panel, .pair], id: \.self) { part in
                switch part {
                case .panel: panel.zIndex(1)  // above the pair, so a bubble at home sits under it
                case .pair: pair
                }
            }
        }
        .coordinateSpace(.named("spotlight.callout"))
        .fontWeight(.medium)
        .accessibilityElement(children: .contain)
        .onChange(of: content, initial: true) { old, new in
            guard old.key != new.key, !reduceMotion else {
                onCard = new
                return
            }
            // The dip's quick fades are deliberate: the words are gone before the card has gone far and back as it
            // lands, so the next stop reads at once. The card resizes to the new text on the morph.
            dips += 1
            let dip = dips
            withAnimation(.easeIn(duration: 0.1)) {
                textOpacity = 0
            } completion: {
                // A step change during the dip finishes on its own: an earlier dip ending later must not put back
                // a step the tour has already left.
                guard dip == dips else { return }
                withAnimation(PieceMotion(reduceMotion: reduceMotion).morph) { onCard = new }
                withAnimation(.easeOut(duration: 0.22)) { textOpacity = 1 }
            }
        }
        .onAppear {
            let ids = isLast ? ["next"] : ["next", "skip"]
            // Under Reduce Motion the callout crossfades in, and is made again for each stop, so the pair is simply
            // there. Otherwise it buds out of the panel once the panel has nearly arrived.
            // The delay is the bloom's own, so a last stop reached before it ends still calls Skip home.
            if reduceMotion {
                buds.place(ids)
            } else {
                Task { await buds.bloom(ids, reduceMotion: reduceMotion, delay: 0.32) }
            }
        }
        // Flipping sides, the pair's glass melts through the panel's on the trail and out the other side. Its words leave
        // at once and come back as it lands, so they never cross the panel's.
        .onChange(of: pairOnTop) {
            guard !reduceMotion else { return }
            flows += 1
            let flow = flows
            flowing = true
            Task {
                try? await Task.sleep(for: .milliseconds(400))
                if flow == flows { flowing = false }
            }
        }
        // The last stop has no Skip: it melts into Next as Next becomes Done, and buds back out of Next on the way back.
        .onChange(of: isLast) { _, last in
            skipIntoNext = true
            Task {
                if last {
                    await buds.gather(["skip"], reduceMotion: reduceMotion)
                } else {
                    await buds.bloom(["skip"], reduceMotion: reduceMotion)
                }
            }
        }
    }

    /// The glass panel: the step's words and its progress. It faces the target, and its nub joins it there.
    private var panel: some View {
        VStack(alignment: .leading, spacing: 14) {
            header(shownHeader)
                // The dip hides the swap, so the words change in place instead of crossfading over each other.
                .contentTransition(.identity)
                // The symbol and the layout too, which contentTransition alone doesn't hold: nothing slides across the
                // tile or smears one symbol into the next. Only the card around them resizes on the morph.
                .transaction(value: shownHeader.key) { $0.animation = nil }
                .opacity(textOpacity)
            if count > 1 { progress }
        }
        .padding(.horizontal, 18)
        .padding(.vertical, 16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background { keys }
        .contentShape(RoundedRectangle(cornerRadius: style.cornerRadius, style: .continuous))
        .pieceLiquid(RoundedRectangle(cornerRadius: style.cornerRadius, style: .continuous), tint: style.surface == .clear ? nil : style.surface, interactive: false)
        .onGeometryChange(for: CGRect.self) { $0.frame(in: .named("spotlight.callout")) } action: { frames["panel"] = $0 }
        // Read first wherever the pair sits.
        .accessibilitySortPriority(1)
    }

    /// Skip and Next, separate actions resting apart. At accessibility sizes they stack full width, Next first.
    @ViewBuilder
    private var pair: some View {
        let skipShown = !isLast || buds.contains("skip")
        if typeSize.isAccessibilitySize {
            VStack(spacing: PieceLiquid.apart) {
                // Above Skip, so Skip melting home slips under it.
                primary(fullWidth: true).zIndex(1)
                if skipShown { secondary(fullWidth: true) }
            }
        } else {
            HStack(spacing: PieceLiquid.apart) {
                if skipShown { secondary(fullWidth: false) }
                primary(fullWidth: false).zIndex(1)
            }
        }
    }

    private func header(_ content: SpotlightHeader) -> some View {
        let step = content.step
        return HStack(alignment: .top, spacing: 12) {
            // Decoration: at accessibility sizes the text gets the whole width instead.
            if let symbol = step.systemImage, !typeSize.isAccessibilitySize {
                Image(systemName: symbol)
                    .font(.body.weight(.medium))
                    .foregroundStyle(style.label)
                    .frame(width: tileSide, height: tileSide)
                    .background(style.track, in: .rect(cornerRadius: 12, style: .continuous))
                    .accessibilityHidden(true)
                    // Leaves at once, so it never lingers under the next step's text.
                    .transition(.asymmetric(insertion: .opacity, removal: .identity))
            }
            VStack(alignment: .leading, spacing: 4) {
                if content.count > 1 {
                    Text(messages.progress(content.position, content.count))
                        .font(.caption.weight(.medium))
                        .textCase(.uppercase)
                        .tracking(0.6)
                        .monospacedDigit()
                        .foregroundStyle(style.secondaryLabel)
                }
                Text(step.title)
                    .font(.title3.weight(.medium))
                    .tracking(-0.3)
                    .foregroundStyle(style.label)
                Text(step.message)
                    .font(.subheadline.weight(.medium))
                    .foregroundStyle(style.secondaryLabel)
            }
            .fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        // VoiceOver reads the live step, not the text still fading.
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: accessibilityText))
        .accessibilityAddTraits(.isStaticText)
        .accessibilityFocused(textFocus)
        .modifier(SpotlightPreviousAction(title: canGoBack ? messages.previous : nil, perform: back))
    }

    private var accessibilityText: String {
        let parts = (count > 1 ? [messages.stepLabel(position, count)] : []) + [step.title, step.message]
        return parts.joined(separator: ". ")
    }

    /// A hardware keyboard works the tour without taking focus from anything: Return is Next or Done,
    /// Escape skips, and the arrow keys move along the steps in reading order.
    private var keys: some View {
        ZStack {
            SpotlightKey(.return) { send(.next) }
            SpotlightKey(.escape) { send(.skip) }
            SpotlightKey(.rightArrow) { send(direction == .rightToLeft ? .back : .next) }
            SpotlightKey(.leftArrow) { send(direction == .rightToLeft ? .next : .back) }
        }
    }

    private var progress: some View {
        HStack(spacing: 5) {
            ForEach(0..<count, id: \.self) { i in
                PieceSquircle()
                    .fill(i == position - 1 ? style.accent : style.track)
                    .frame(width: i == position - 1 ? dot * 3 : dot, height: dot)
            }
        }
        .accessibilityHidden(true)
    }

    /// From a bubble's centre to just inside the panel's nearest edge, shrunk, where the two are one shape.
    private func homeInPanel(_ id: String) -> CGSize {
        guard let panel = frames["panel"], let bubble = frames[id] else { return .zero }
        let inset = bubble.height * PieceLiquid.homeScale / 2
        let y = bubble.midY > panel.midY ? panel.maxY - inset : panel.minY + inset
        return CGSize(width: 0, height: y - bubble.midY)
    }

    /// From Skip's centre to just inside Next's nearest end: beside it in a row, above it when they stack.
    private func homeInNext(fullWidth: Bool) -> CGSize {
        guard let skip = frames["skip"], let next = frames["next"] else { return .zero }
        if fullWidth {
            return CGSize(width: 0, height: next.maxY - skip.height * PieceLiquid.homeScale / 2 - skip.midY)
        }
        // Toward the trailing side, which an offset follows in either layout direction.
        return CGSize(width: skip.width / 2 + PieceLiquid.apart + skip.width * PieceLiquid.homeScale / 2, height: 0)
    }

    /// Next, on ink glass. Its label morphs letter by letter into Done on the last stop.
    private func primary(fullWidth: Bool) -> some View {
        let out = buds.isOut("next")
        return Button(action: next) {
            SpotlightLabel(text: isLast ? messages.done : messages.next, font: .subheadline.weight(.medium))
                .foregroundStyle(style.accentInk)
                .pieceBudContent(out: out && !flowing)
                .padding(.horizontal, 20)
                .frame(maxWidth: fullWidth ? .infinity : nil, minHeight: 44)
                .contentShape(PieceSquircle())
                // Its tint drains as it melts or flows through the panel, so it never sits ink over the panel's words.
                .pieceLiquid(PieceSquircle(), tint: out && !flowing ? style.action : nil, interactive: false)
        }
        // The liquid press, so the label sinks with its glass.
        .buttonStyle(PieceLiquidPressStyle())
        .pieceBud(out: out, home: homeInPanel("next"))
        .onGeometryChange(for: CGRect.self) { $0.frame(in: .named("spotlight.callout")) } action: { frames["next"] = $0 }
    }

    /// Skip, on neutral glass.
    private func secondary(fullWidth: Bool) -> some View {
        let out = buds.isOut("skip")
        return Button(action: skip) {
            Text(messages.skip)
                .font(.subheadline.weight(.medium))
                .foregroundStyle(style.secondaryLabel)
                .pieceBudContent(out: out && !flowing)
                .padding(.horizontal, 16)
                .frame(minWidth: 44, maxWidth: fullWidth ? .infinity : nil, minHeight: 44)
                .contentShape(PieceSquircle())
                .pieceLiquid(PieceSquircle(), interactive: false)
        }
        .buttonStyle(PieceLiquidPressStyle())
        .pieceBud(out: out, home: skipIntoNext ? homeInNext(fullWidth: fullWidth) : homeInPanel("skip"))
        .onGeometryChange(for: CGRect.self) { $0.frame(in: .named("spotlight.callout")) } action: { frames["skip"] = $0 }
    }
}

/// A label that morphs letter by letter when it changes. At accessibility text sizes it is plain text that can wrap,
/// and blurs from the old word to the new instead.
private struct SpotlightLabel: View {
    let text: String
    let font: Font
    @Environment(\.dynamicTypeSize) private var typeSize
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        if typeSize.isAccessibilitySize {
            Text(text)
                .font(font)
                .multilineTextAlignment(.center)
                .id(text)
                .transition(PieceMotion(reduceMotion: reduceMotion).swap)
        } else {
            PieceMorphText(text: text, font: font)
        }
    }
}

/// An invisible button that only carries a keyboard shortcut.
private struct SpotlightKey: View {
    let key: KeyEquivalent
    let action: () -> Void

    init(_ key: KeyEquivalent, action: @escaping () -> Void) {
        self.key = key
        self.action = action
    }

    var body: some View {
        Button("", action: action)
            .keyboardShortcut(key, modifiers: [])
            .opacity(0)
            .frame(width: 0, height: 0)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}

/// What the callout's text shows: the step and where it sits.
private struct SpotlightHeader: Equatable {
    var key: Int
    var step: SpotlightTour.Step
    var position: Int
    var count: Int
}

/// A named VoiceOver action that goes back a step, only when there is one. One structure either way: a branch
/// would rebuild the callout's text when the first step gains a way back, tearing it off the travelling card.
private struct SpotlightPreviousAction: ViewModifier {
    let title: String?
    let perform: () -> Void

    func body(content: Content) -> some View {
        content.accessibilityActions {
            if let title { Button(title, action: perform) }
        }
    }
}

/// A house-palette color that follows the interface style.
private func adaptive(light: UInt32, dark: UInt32) -> Color {
    Color(uiColor: UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: - Example

/// Plain placeholders to point at (a search capsule, three rows, a round add button) and a three-step
/// tour over them that starts again a moment after it ends.
private struct SpotlightTourExample: View {
    @State private var touring = false

    var body: some View {
        VStack(spacing: 14) {
            HStack(spacing: 10) {
                Image(systemName: "magnifyingglass")
                    .font(.subheadline.weight(.medium))
                    .foregroundStyle(adaptive(light: 0x404040, dark: 0xB8B8B8))
                PieceSquircle()
                    .fill(adaptive(light: 0xD5D5D5, dark: 0x3A3A3A))
                    .frame(width: 96, height: 8)
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 16)
            .frame(height: 46)
            .background(adaptive(light: 0xECECEC, dark: 0x262626), in: PieceSquircle())
            .spotlightAnchor("search")

            ForEach(0..<3, id: \.self) { row in
                SpotlightTourExampleRow(isFirst: row == 0)
            }

            Spacer(minLength: 0)

            Image(systemName: "plus")
                .font(.title3.weight(.medium))
                .foregroundStyle(adaptive(light: 0xFAFAFA, dark: 0x0A0A0A))
                .frame(width: 56, height: 56)
                .background(adaptive(light: 0x0A0A0A, dark: 0xFAFAFA), in: .circle)
                .spotlightAnchor("add")
                .frame(maxWidth: .infinity, alignment: .trailing)
        }
        .padding(20)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(adaptive(light: 0xF5F5F5, dark: 0x121212))
        .spotlightTour(isPresented: $touring, steps: [
            .init("add", title: "Start a note", message: "Tap here to write something new.", systemImage: "square.and.pencil"),
            .init("search", title: "Find it fast", message: "Search every note by title, tag or person."),
            .init("pin", title: "Keep it on top", message: "Pin a note and it stays first in the list."),
        ]) { _ in
            Task {
                try? await Task.sleep(for: .seconds(1.6))
                touring = true
            }
        }
        .task {
            try? await Task.sleep(for: .seconds(0.8))
            touring = true
        }
    }
}

private struct SpotlightTourExampleRow: View {
    let isFirst: Bool

    var body: some View {
        HStack(spacing: 12) {
            Circle()
                .fill(adaptive(light: 0xECECEC, dark: 0x2A2A2A))
                .frame(width: 40, height: 40)
            VStack(alignment: .leading, spacing: 7) {
                PieceSquircle().fill(adaptive(light: 0xD5D5D5, dark: 0x3A3A3A)).frame(width: 128, height: 8)
                PieceSquircle().fill(adaptive(light: 0xECECEC, dark: 0x2E2E2E)).frame(width: 84, height: 8)
            }
            Spacer(minLength: 0)
            Image(systemName: "pin")
                .font(.subheadline.weight(.medium))
                .foregroundStyle(adaptive(light: 0x404040, dark: 0xB8B8B8))
                .frame(width: 36, height: 36)
                .background(adaptive(light: 0xECECEC, dark: 0x2A2A2A), in: .circle)
                .spotlightAnchor(isFirst ? "pin" : "pin.other")
        }
        .padding(12)
        .background(adaptive(light: 0xFFFFFF, dark: 0x1C1C1C), in: .rect(cornerRadius: 18, style: .continuous))
    }
}

#Preview("Light") {
    SpotlightTourExample()
}

#Preview("Dark") {
    SpotlightTourExample()
        .preferredColorScheme(.dark)
}

// MARK: - Piece motion
//
// The SwiftPieces motion language: shared spring tokens and gesture physics, with the same values in every
// piece. Each piece carries a copy of only the parts it uses, so this file stands alone. Generated from
// registry/foundation/PieceMotion.swift in the SwiftPieces repo; edit it there, not here.
// swiftpieces-motion: 1.1.0 (core, follow, momentum, rubberBand, pressMath)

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
    /// Follow-through: rank 0 leads, each later rank arrives a beat later on a slightly looser spring. Safe to reverse.
    func follow(_ spring: Spring = PieceMotion.elastic, rank: Int) -> Animation {
        guard !reduceMotion else { return .spring(duration: 0.25, bounce: 0) }
        let k = Double(min(max(rank, 0), 6))
        return .spring(duration: spring.duration + 0.04 * k, bounce: min(spring.bounce + 0.02 * k, 0.55))
    }

    /// One-shot entrances only: item `index` waits 30ms per place, capped at the seventh. Exits go together.
    func cascade(_ animation: Animation, index: Int, step: Double = 0.03) -> Animation {
        guard !reduceMotion, index > 0 else { return animation }
        return animation.delay(step * Double(min(index, 7)))
    }
}

extension PieceMotion {
    /// Where a flick at `velocity` (pt/s) coasts to. 0.998 coasts like a scroll view; 0.99 suits detents.
    nonisolated static func project(_ position: CGFloat, velocity: CGFloat, decelerationRate: CGFloat = 0.99) -> CGFloat {
        position + velocity / 1000 * decelerationRate / (1 - decelerationRate)
    }

    /// The candidate closest to `value`.
    nonisolated static func nearest(_ value: CGFloat, in candidates: [CGFloat]) -> CGFloat {
        candidates.min { abs($0 - value) < abs($1 - value) } ?? value
    }

    /// A settle that leaves at the finger's speed (pt/s). One per axis, each on its own `.offset(x:)` / `.offset(y:)`:
    /// a spring takes one velocity. SwiftUI's own velocity carry-over is unreliable; this always carries it.
    func settle(velocity: CGFloat, from current: CGFloat, to target: CGFloat, spring: Spring = PieceMotion.elastic) -> Animation {
        let spring = reduceMotion ? Spring(duration: 0.25, bounce: 0) : spring
        let distance = target - current
        guard abs(distance) >= 1 else { return .spring(spring) }
        // In whole distances per second, capped near the spring's frequency: a hard flick adds give, not a slingshot.
        // At exactly the frequency a critically damped spring cannot pass its target, so Reduce Motion stops there.
        let cap = 2 * Double.pi / spring.duration * (reduceMotion ? 1 : 1.5)
        let relative = min(max(Double(velocity / distance), -cap), cap)
        return .interpolatingSpring(spring, initialVelocity: relative)
    }
}

extension PieceMotion {
    /// A scroll view's edge resistance for a pull `overshoot` points past a limit; never reaches `limit`.
    /// About 24 to 40 for thumbs and toggles, 60 to 120 for cards and sheets. Band the total pull, not deltas.
    nonisolated static func rubberBand(_ overshoot: CGFloat, limit: CGFloat, coefficient: CGFloat = 0.55) -> CGFloat {
        guard limit > 0, overshoot != 0 else { return 0 }
        let banded = (1 - 1 / (abs(overshoot) * coefficient / limit + 1)) * limit
        return overshoot < 0 ? -banded : banded
    }

    /// `value` inside `range` passes through unchanged; past either end it moves with rubber-band resistance.
    nonisolated static func rubberBand(_ value: CGFloat, in range: ClosedRange<CGFloat>, limit: CGFloat, coefficient: CGFloat = 0.55) -> CGFloat {
        if value < range.lowerBound { return range.lowerBound + rubberBand(value - range.lowerBound, limit: limit, coefficient: coefficient) }
        if value > range.upperBound { return range.upperBound + rubberBand(value - range.upperBound, limit: limit, coefficient: coefficient) }
        return value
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
