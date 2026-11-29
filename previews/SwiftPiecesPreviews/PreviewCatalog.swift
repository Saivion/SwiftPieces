import MapKit
import SwiftUI

/// One representative scene per registry piece. scripts/build-registry.ts verifies
/// every piece has an entry here so previews never silently go missing.
enum PreviewCatalog {
    static let names: [String] = [
        "TextReveal", "GlassText", "Silk",
        "TouchGrid", "GlassSurface", "GlassActionMenu", "GlassSegments", "GlassModeBar", "GlassQuickAdd", "ElasticButton",
        "CommitButton", "HoldToConfirm", "FanStack", "TimerDial", "ExpandingTrack", "ScrubStepper",
        "FilterRail", "SecureEntry", "FlipCard", "ParallaxCard", "MotionCard", "SwipeDeck",
        "SwipeActionRow", "DepthCarousel", "TaskRow", "StatusTimeline", "StretchHeader", "TrackingTabs",
        "FloatingDock", "Toast", "ConfirmSheet", "PermissionSheet", "ReactionToggle",
        "RatingScrub", "StatusMorph", "SkeletonLoader", "OutcomeScreen", "DragToDismiss", "ScrubChart",
        "RingBreakdown", "LiveStat", "Odometer", "PhotoViewer", "StoryStrip", "StreamingReply",
        "ThinkingState", "PromptChips", "SourceStack",
        "AssistantOrb", "ThoughtOrb",
        // everyday inputs, text and lists
        "RangeSlider", "DateRangePicker", "TokenField", "AmountField", "FormField", "ExpandableText", "PagedList",
        // everyday utilities
        "IndexScrubber", "DragSelectGrid", "AttachmentTray", "FollowScroll", "AddressField", "SignaturePad", "LinkPreview",
        // everyday utilities, second wave
        "PhotoCropper", "LocationPicker", "SpotlightTour", "ActivityHeatmap",
        // text, 2026-10-01
        "PictureHeadline",
        // crafted interactions, 2026-10-12
        "ScrollIsland", "StepTrail", "WaveformScrub", "VoiceRecorder", "NowPlaying", "WalletStack", "NoticeStack", "RangeLens",
        // pickers and controls, 2026-10-27
        "LiquidSwitch", "PageDots", "ChoiceGroup", "SwatchPicker", "TimeSlotPicker", "LevelPicker", "DateStrip", "InterestChips",
        // everyday pieces, 2026-11-08
        "SelectMenu", "ZoomDial", "ReorderList", "SizePicker", "UnitToggle", "ViewToggle", "QRCode",
        "ReadAlongText", "RelativeTime", "TranslateToggle",
        // replaced Path Bar, 2026-11-12
        "SmartText", "MatchHighlight", "TextDiff",
        // moving pieces, 2026-11-23
        "Snapshot", "MapExpand",
        // pills and aura controls, 2026-11-24
        "DatePill", "GuestsPill", "ReminderPill", "SlideToPay", "SplitStepper",
        // 2026-12
        "FlipCountdown", "StepTray", "SplitButton", "PullToSearch", "UndoPill",
        "SortReflow", "FilterReflow", "PinToTop", "DoneSinks", "InlineAdd", "SectionFold", "Regroup",
        "MentionField", "RescheduleDrag", "FaceIDButton",
    ]

    @MainActor @ViewBuilder
    static func scene(for name: String) -> some View {
        switch name {
        // visual
        case "TextReveal":
            Stage { TextRevealLoop() }
        case "GlassText":
            Stage { GlassTextDemo() }
        case "Silk":
            SilkScene()
        case "TouchGrid":
            TouchGridLoop()
        // glass-controls
        case "GlassSurface":
            Stage { GlassSurfaceLoop() }
        case "GlassActionMenu":
            Stage { GlassActionMenuLoop() }
        case "GlassSegments":
            Stage { GlassSegmentsLoop() }
        case "GlassModeBar":
            Stage { GlassModeBarLoop() }
        case "GlassQuickAdd":
            Stage { GlassQuickAddLoop() }
        case "ElasticButton":
            Stage { ElasticButtonDemo() }
        case "CommitButton":
            Stage { CommitButtonLoop() }
        case "HoldToConfirm":
            Stage { HoldToConfirmLoop() }
        case "FanStack":
            Stage { FanStackLoop() }
        case "TimerDial":
            Stage { TimerDialLoop() }
        // inputs-cards
        case "ExpandingTrack":
            Stage { ExpandingTrackLoop() }
        case "ScrubStepper":
            Stage { ScrubStepperLoop() }
        case "FilterRail":
            Stage { FilterRailLoop() }
        case "SecureEntry":
            Stage { SecureEntryLoop() }
        case "FlipCard":
            Stage { FlipCardLoop().frame(maxWidth: .infinity, maxHeight: .infinity).background(CardsMediaPalette.ground) }
        case "ParallaxCard":
            Stage { ParallaxCardLoop().frame(maxWidth: .infinity, maxHeight: .infinity).background(CardsMediaPalette.ground) }
        case "MotionCard":
            Stage { MotionCardLoop().frame(maxWidth: .infinity, maxHeight: .infinity).background(CardsMediaPalette.ground) }
        case "SwipeDeck":
            Stage { SwipeDeckLoop().frame(maxWidth: .infinity, maxHeight: .infinity).background(CardsMediaPalette.ground) }
        // lists-nav
        case "SwipeActionRow":
            Stage { SwipeActionRowLoop() }
        case "DepthCarousel":
            Stage { DepthCarouselLoop() }
        case "TaskRow":
            Stage { TaskRowLoop() }
        case "StatusTimeline":
            Stage { StatusTimelineLoop() }
        case "StretchHeader":
            Stage { StretchHeaderLoop() }
        case "TrackingTabs":
            Stage { TrackingTabsLoop() }
        case "FloatingDock":
            Stage { FloatingDockLoop() }
        // sheets-feedback
        case "Toast":
            Stage { ToastLoop() }
        case "ConfirmSheet":
            Stage { ConfirmSheetLoop() }
        case "PermissionSheet":
            Stage { PermissionSheetLoop() }
        case "ReactionToggle":
            ReactionToggleLoop()
        case "RatingScrub":
            RatingScrubLoop()
        case "StatusMorph":
            StatusMorphLoop()
        case "SkeletonLoader":
            SkeletonLoaderLoop()
        case "OutcomeScreen":
            OutcomeScreenLoop()
        // motion-data-media
        case "DragToDismiss":
            DragToDismissLoop()
        case "ScrubChart":
            Stage { ScrubChartLoop() }
        case "RingBreakdown":
            Stage { RingBreakdownLoop() }
        case "LiveStat":
            Stage { LiveStatLoop() }
        case "Odometer":
            Stage { OdometerLoop() }
        case "PhotoViewer":
            Stage { PhotoViewerLoop().frame(maxWidth: .infinity, maxHeight: .infinity).background(CardsMediaPalette.ground) }
        case "StoryStrip":
            Stage { StoryStripLoop().frame(maxWidth: .infinity, maxHeight: .infinity).background(CardsMediaPalette.ground) }
        // ai
        case "StreamingReply":
            Stage { StreamingReplyLoop() }
        case "ThinkingState":
            Stage { ThinkingStateLoop() }
        case "PromptChips":
            Stage { PromptChipsLoop() }
        case "SourceStack":
            Stage { SourceStackLoop() }
        // orbs
        case "AssistantOrb":
            Stage(dark: true) { AssistantOrbLoop() }
        case "ThoughtOrb":
            Stage(dark: true) { ThoughtOrbLoop() }
        // everyday inputs, text and lists
        case "RangeSlider":
            Stage { RangeSliderScene() }
        case "DateRangePicker":
            Stage { DateRangePickerScene() }
        case "TokenField":
            Stage { TokenFieldScene() }
        case "AmountField":
            Stage { AmountFieldScene() }
        case "FormField":
            Stage { FormFieldScene() }
        case "ExpandableText":
            Stage { ExpandableTextScene() }
        case "PagedList":
            Stage { PagedListScene() }
        // everyday utilities
        case "IndexScrubber":
            Stage { IndexScrubberScene() }
        case "DragSelectGrid":
            Stage { DragSelectGridScene() }
        case "AttachmentTray":
            Stage { AttachmentTrayScene() }
        case "FollowScroll":
            Stage { FollowScrollScene() }
        case "AddressField":
            Stage { AddressFieldScene() }
        case "PictureHeadline":
            Stage { PictureHeadlineScene() }
        case "SignaturePad":
            Stage { SignaturePadScene() }
        case "LinkPreview":
            Stage { LinkPreviewScene() }
        // everyday utilities, second wave
        case "PhotoCropper":
            Stage { PhotoCropperScene() }
        case "LocationPicker":
            Stage { LocationPickerScene() }
        case "SpotlightTour":
            Stage { SpotlightTourScene() }
        case "ActivityHeatmap":
            Stage { ActivityHeatmapScene() }
        // crafted interactions, 2026-10-12
        case "ScrollIsland":
            Stage { ScrollIslandScene() }
        case "StepTrail":
            Stage { StepTrailScene() }
        case "WaveformScrub":
            Stage { WaveformScrubScene() }
        case "VoiceRecorder":
            Stage { VoiceRecorderScene() }
        case "NowPlaying":
            Stage { NowPlayingScene() }
        case "WalletStack":
            Stage { WalletStackScene() }
        case "NoticeStack":
            Stage { NoticeStackScene() }
        case "RangeLens":
            Stage { RangeLensScene() }
        case "LiquidSwitch":
            Stage { LiquidSwitchScene() }
        case "PageDots":
            Stage { PageDotsScene() }
        case "ChoiceGroup":
            Stage { ChoiceGroupScene() }
        case "SwatchPicker":
            Stage { SwatchPickerScene() }
        case "TimeSlotPicker":
            Stage { TimeSlotPickerScene() }
        case "LevelPicker":
            Stage { LevelPickerScene() }
        case "DateStrip":
            Stage { DateStripScene() }
        case "InterestChips":
            Stage { InterestChipsScene() }
        case "SelectMenu":
            Stage { SelectMenuScene() }
        case "ZoomDial":
            Stage { ZoomDialScene() }
        case "ReorderList":
            Stage { ReorderListScene() }
        case "SizePicker":
            Stage { SizePickerScene() }
        case "UnitToggle":
            Stage { UnitToggleScene() }
        case "ViewToggle":
            Stage { ViewToggleScene() }
        case "QRCode":
            Stage { QRCodeScene() }
        case "ReadAlongText":
            Stage { ReadAlongTextScene() }
        case "RelativeTime":
            Stage { RelativeTimeScene() }
        case "TranslateToggle":
            Stage { TranslateToggleScene() }
        case "SmartText":
            Stage { SmartTextScene() }
        case "MatchHighlight":
            Stage { MatchHighlightScene() }
        case "TextDiff":
            Stage { TextDiffScene() }
        case "Snapshot":
            Stage { SnapshotScene() }
        case "MapExpand":
            MapExpandScene()
        case "DatePill":
            DatePillScene()
        case "GuestsPill":
            GuestsPillScene()
        case "ReminderPill":
            ReminderPillScene()
        case "SlideToPay":
            SlideToPayScene()
        case "SplitStepper":
            SplitStepperScene()
        case "FlipCountdown":
            FlipCountdownScene()
        case "StepTray":
            StepTrayScene()
        case "SplitButton":
            SplitButtonScene()
        case "PullToSearch":
            PullToSearchScene()
        case "UndoPill":
            UndoPillScene()
        case "SortReflow":
            SortReflowScene()
        case "FilterReflow":
            FilterReflowScene()
        case "PinToTop":
            PinToTopScene()
        case "DoneSinks":
            DoneSinksScene()
        case "InlineAdd":
            InlineAddScene()
        case "SectionFold":
            SectionFoldScene()
        case "Regroup":
            RegroupScene()
        case "MentionField":
            MentionFieldScene()
        case "RescheduleDrag":
            RescheduleDragScene()
        case "FaceIDButton":
            FaceIDButtonScene()
        default:
            Text("Unknown piece: \(name)")
        }
    }
}

/// Centers content over a neutral stage.
private struct Stage<Content: View>: View {
    var dark = false
    @ViewBuilder var content: Content

    var body: some View {
        ZStack {
            (dark ? Color.black : Color(.systemBackground))
            content
        }
        .preferredColorScheme(dark ? .dark : nil)
    }
}

// MARK: - visual scenes

/// The component alone: one headline rising word by word with its key phrase landing on a butter
/// block, and the same reveal as `.blur` underneath.
private struct TextRevealLoop: View {
    @State private var replay = 0

    var body: some View {
        let palette = TextRevealPaletteTG.self
        VStack(alignment: .leading, spacing: 16) {
            TextReveal("Plan the week in one calm glance.", trigger: replay, highlights: ["one calm glance"])
                .font(.system(size: 40, weight: .semibold))
                .tracking(-1.3)
                .foregroundStyle(palette.text)
            TextReveal("Three priorities, two open loops and a clear Monday.", preset: .blur, delay: 0.45, trigger: replay)
                .font(.system(size: 19))
                .foregroundStyle(palette.muted)
        }
        .frame(maxWidth: 360, alignment: .leading)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(palette.ground)
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(4.5))
                replay += 1
            }
        }
    }
}

/// House palette values for the scene, adapting to light and dark.
private enum TextRevealPaletteTG {
    static let ground = adaptive(light: 0xF3F2EE, dark: 0x121212)
    static let text = adaptive(light: 0x141414, dark: 0xF4F3EF)
    static let muted = adaptive(light: 0x5C5A56, dark: 0xA6A49F)

    private static func adaptive(light: UInt32, dark: UInt32) -> Color {
        Color(UIColor { traits in
            let hex = traits.userInterfaceStyle == .dark ? dark : light
            return UIColor(red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
        })
    }
}

/// The component alone: glass numerals over plain color blocks that drift underneath and fill the stage.
private struct GlassTextDemo: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        TimelineView(.animation(paused: reduceMotion)) { context in
            let t = context.date.timeIntervalSinceReferenceDate
            GlassText("07:30", font: .systemFont(ofSize: 112, weight: .semibold), scalesWithDynamicType: false)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background { GlassTextBlocksTG(t: t).clipped() }
        }
    }
}

/// Plain shapes in the house blocks: a sky field, a tangerine sun, a butter bar and a lilac slab.
private struct GlassTextBlocksTG: View {
    let t: TimeInterval

    var body: some View {
        let drift = CGFloat(sin(t * 0.5))
        ZStack {
            GlassTextPaletteTG.sky.ignoresSafeArea()
            Circle()
                .fill(GlassTextPaletteTG.tangerine)
                .frame(width: 190)
                .offset(x: -70 + drift * 46, y: 8 + CGFloat(cos(t * 0.35)) * 14)
            Capsule()
                .fill(GlassTextPaletteTG.butter)
                .frame(width: 240, height: 64)
                .rotationEffect(.degrees(-12))
                .offset(x: 110 - drift * 60, y: -30)
            RoundedRectangle(cornerRadius: 26, style: .continuous)
                .fill(GlassTextPaletteTG.lilac)
                .frame(width: 200, height: 110)
                .offset(x: 90 + drift * 30, y: 130)
        }
    }
}

private enum GlassTextPaletteTG {
    static let sky = Color(red: 0.18, green: 0.545, blue: 1)
    static let tangerine = Color(red: 1, green: 0, blue: 0)
    static let butter = Color(red: 1, green: 0.761, blue: 0.102)
    static let lilac = Color(red: 1, green: 0, blue: 0.361)
}

// MARK: - glass-controls scenes

/// The component alone: three surfaces floating on full-bleed color blocks, so the glass has
/// something to refract.
private struct GlassSurfaceLoop: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        let ink = Color(red: 0.078, green: 0.078, blue: 0.078)
        TimelineView(.animation(paused: reduceMotion)) { context in
            // The house rest: parts of one control 6pt apart in a 20pt group, so the necks hold.
            GlassSurface.Group(spacing: 20) {
                HStack(spacing: 6) {
                    Button {} label: {
                        Image(systemName: "chevron.left")
                            .font(.title3.weight(.semibold))
                            .frame(width: 76, height: 76)
                    }
                    .glassSurface(.circle, interactive: true)
                    .accessibilityLabel("Previous")
                    Button {} label: {
                        Image(systemName: "play.fill")
                            .font(.title.weight(.semibold))
                            .frame(width: 190, height: 76)
                    }
                    .glassSurface(.capsule, tint: Color(red: 1, green: 0, blue: 0), interactive: true)
                    .accessibilityLabel("Play")
                    Button {} label: {
                        Image(systemName: "chevron.right")
                            .font(.title3.weight(.semibold))
                            .frame(width: 76, height: 76)
                    }
                    .glassSurface(.circle, interactive: true)
                    .accessibilityLabel("Next")
                }
                .buttonStyle(.plain)
                .foregroundStyle(ink)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background { GlassSurfaceCoverTG(t: context.date.timeIntervalSinceReferenceDate).clipped() }
        }
    }
}

/// Plain shapes that drift under the glass: a lilac field, a butter disc, a sage slab and a sky bar.
private struct GlassSurfaceCoverTG: View {
    let t: TimeInterval

    var body: some View {
        let drift = CGFloat(sin(t * 0.45))
        ZStack {
            Color(red: 1, green: 0, blue: 0.361).ignoresSafeArea()
            Circle()
                .fill(Color(red: 1, green: 0.761, blue: 0.102))
                .frame(width: 230)
                .offset(x: 96 + drift * 34, y: -74 + CGFloat(cos(t * 0.3)) * 16)
            RoundedRectangle(cornerRadius: 34, style: .continuous)
                .fill(Color(red: 0, green: 0.769, blue: 0.655))
                .frame(width: 250, height: 170)
                .rotationEffect(.degrees(-8))
                .offset(x: -94 - drift * 26, y: 104)
            Capsule()
                .fill(Color(red: 0.18, green: 0.545, blue: 1))
                .frame(width: 300, height: 50)
                .offset(x: 46 - drift * 44, y: 78)
        }
    }
}

/// The component alone: the trigger in the corner of the stage, the arc expanding into empty ground.
private struct GlassActionMenuLoop: View {
    @State private var expanded = false

    var body: some View {
        GlassActionMenu(items: [
            .init(symbol: "square.and.pencil", label: "Note", tint: GlassActionMenuPaletteTG.butter) {},
            .init(symbol: "mic.fill", label: "Voice memo", tint: GlassActionMenuPaletteTG.lilac) {},
            .init(symbol: "camera.fill", label: "Photo", tint: GlassActionMenuPaletteTG.sky) {},
        ], arrangement: .arc, isExpanded: $expanded)
        .padding(28)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomTrailing)
        .background(GlassActionMenuPaletteTG.ground)
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.2))
                expanded = true
                try? await Task.sleep(for: .seconds(2.8))
                expanded = false
            }
        }
    }
}

private enum GlassActionMenuPaletteTG {
    static let butter = Color(red: 1, green: 0.761, blue: 0.102)
    static let lilac = Color(red: 1, green: 0, blue: 0.361)
    static let sky = Color(red: 0.18, green: 0.545, blue: 1)
    static let ground = Color(UIColor { $0.userInterfaceStyle == .dark
        ? UIColor(red: 0.071, green: 0.071, blue: 0.071, alpha: 1)
        : UIColor(red: 0.953, green: 0.949, blue: 0.933, alpha: 1) })
}

/// The component alone: the picker centred on the stage, cycling through its options.
/// Quick add folding up into its menu, then a Task capture that fills in and saves, on the house ground.
private struct GlassQuickAddLoop: View {
    @State private var stage: GlassQuickAddStage = .closed
    @State private var text = ""
    @State private var save = 0
    private static func hex(_ v: UInt32) -> Color { Color(red: Double((v >> 16) & 0xFF) / 255, green: Double((v >> 8) & 0xFF) / 255, blue: Double(v & 0xFF) / 255) }
    private let kinds: [GlassQuickAddKind] = [
        .init(id: "note", systemImage: "note.text", title: "Note", prompt: "Write it down", tint: hex(0x2E8BFF)),
        .init(id: "task", systemImage: "checkmark", title: "Task", prompt: "What needs doing?", options: ["Today", "Tomorrow", "Flag"], tint: hex(0xFFC21A)),
        .init(id: "link", systemImage: "link", title: "Link", prompt: "Paste a link", options: ["Read later"], tint: hex(0xFF005C)),
        .init(id: "reminder", systemImage: "bell", title: "Reminder", prompt: "Remind me to…", options: ["9:00", "13:00", "18:00"], tint: hex(0x00C4A7)),
    ]

    var body: some View {
        GlassQuickAdd(kinds: kinds, stage: $stage, text: $text, saveTrigger: save) { _, _, _ in }
            .padding(20)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom)
            .padding(.bottom, 120)
            .background(GlassSegmentsStyle.adaptive(light: 0xF3F2EE, dark: 0x121212))
            .task {
                while !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(1.0))
                    stage = .menu
                    try? await Task.sleep(for: .seconds(1.2))
                    stage = .capture("task")
                    try? await Task.sleep(for: .seconds(0.5))
                    for character in "Call the bakery" {
                        text.append(character)
                        try? await Task.sleep(for: .milliseconds(50))
                    }
                    try? await Task.sleep(for: .seconds(0.7))
                    save += 1
                    try? await Task.sleep(for: .seconds(2.4))
                }
            }
    }
}

/// The mode bar turning into voice, timer and photo controls in turn, on the house ground.
private struct GlassModeBarLoop: View {
    @Environment(\.colorScheme) private var colorScheme
    @State private var mode: String?

    private let modes: [GlassModeBarMode] = [
        .init(id: "text", systemImage: "textformat", title: "Text"),
        .init(id: "voice", systemImage: "mic", title: "Voice"),
        .init(id: "photo", systemImage: "photo", title: "Photo"),
        .init(id: "timer", systemImage: "timer", title: "Timer"),
    ]

    var body: some View {
        let ink = colorScheme == .dark ? Color(red: 0.957, green: 0.953, blue: 0.937) : Color(red: 0.078, green: 0.078, blue: 0.078)
        GlassModeBar(modes: modes, selection: $mode) { mode in
            // Each mode's controls span the whole inside of the capsule.
            switch mode.id {
            case "voice":
                HStack(spacing: 12) {
                    HStack(spacing: 0) {
                        ForEach(0..<28, id: \.self) { i in
                            Capsule().fill(Color(red: 1, green: 0, blue: 0)).frame(width: 3, height: 6 + 18 * abs(sin(Double(i) * 0.9))).frame(maxWidth: .infinity)
                        }
                    }
                    Text("0:07").monospacedDigit().foregroundStyle(ink)
                }
            case "photo":
                HStack(spacing: 6) {
                    ForEach([Color(red: 0.18, green: 0.545, blue: 1), Color(red: 1, green: 0.761, blue: 0.102), Color(red: 0, green: 0.769, blue: 0.655), Color(red: 1, green: 0, blue: 0.361), Color(red: 1, green: 0.541, blue: 0.122)], id: \.self) { tint in
                        RoundedRectangle(cornerRadius: 8, style: .continuous).fill(tint).frame(maxWidth: .infinity).frame(height: 38)
                    }
                }
            case "timer":
                HStack(spacing: 8) {
                    ForEach(["5m", "15m", "25m", "45m"], id: \.self) { label in
                        Text(label).foregroundStyle(ink).frame(maxWidth: .infinity).frame(height: 34)
                            .background(ink.opacity(label == "15m" ? 0.18 : 0.08), in: .capsule)
                    }
                }
            default:
                HStack(spacing: 0) {
                    ForEach(["bold", "italic", "underline", "strikethrough", "list.bullet"], id: \.self) { symbol in
                        Image(systemName: symbol).frame(maxWidth: .infinity)
                    }
                }
                .foregroundStyle(ink)
            }
        }
        .padding(.horizontal, 20)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(GlassSegmentsStyle.adaptive(light: 0xF3F2EE, dark: 0x121212))
        .task {
            while !Task.isCancelled {
                for next in ["voice", "timer", "photo"] {
                    try? await Task.sleep(for: .seconds(0.8))
                    mode = next
                    try? await Task.sleep(for: .seconds(1.9))
                    mode = nil
                }
            }
        }
    }
}

private struct GlassSegmentsLoop: View {
    enum Period: String, CaseIterable { case day, week, month, year }
    @State private var period: Period = .week

    var body: some View {
        GlassSegments(options: Period.allCases, selection: $period) { $0.rawValue.capitalized }
            .frame(maxWidth: 350)
            .padding(.horizontal, 24)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            // Glass shows what is behind it: the control floats over colour blocks, as on the site.
            .background {
                GeometryReader { proxy in
                    let w = proxy.size.width, h = proxy.size.height
                    ZStack {
                        Color(red: 1, green: 0, blue: 0.361)
                        Circle().fill(Color(red: 1, green: 0.761, blue: 0.102)).frame(width: w * 0.8).position(x: w * 0.82, y: h * 0.36)
                        RoundedRectangle(cornerRadius: 40, style: .continuous).fill(Color(red: 0, green: 0.769, blue: 0.655))
                            .frame(width: w * 0.8, height: h * 0.34).rotationEffect(.degrees(-8)).position(x: w * 0.18, y: h * 0.66)
                        Capsule().fill(Color(red: 0.18, green: 0.545, blue: 1)).frame(width: w * 0.9, height: 64).position(x: w * 0.58, y: h * 0.56)
                    }
                }
                .ignoresSafeArea()
            }
            .task {
                while !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(1.8))
                    let all = Period.allCases
                    period = all[(all.firstIndex(of: period)! + 1) % all.count]
                }
            }
    }
}

/// House palette for the controls scenes; mirrors the pieces' `Style.standard` values.
private enum ControlsHouse {
    typealias House = TimerDial.Style.House
    static let text = House.adaptive(light: 0x141414, dark: 0xF4F3EF)
    static let ground = House.adaptive(light: 0xF3F2EE, dark: 0x121212)
}

/// The house ground with the piece centred on it, and nothing else.
private struct ControlsStage<Content: View>: View {
    var width: CGFloat? = 340
    @ViewBuilder var content: Content
    var body: some View {
        ZStack {
            ControlsHouse.ground.ignoresSafeArea()
            content
                .foregroundStyle(ControlsHouse.text)
                .frame(maxWidth: width)
                .padding(24)
        }
    }
}

private struct ElasticButtonDemo: View {
    var body: some View {
        ControlsStage {
            VStack(spacing: 12) {
                Button {} label: {
                    HStack(spacing: 8) { Text("Reserve table"); Image(systemName: "arrow.right") }.frame(maxWidth: .infinity)
                }
                .buttonStyle(.elastic(.signal))
                HStack(spacing: 12) {
                    Button {} label: { Label("Add guest", systemImage: "plus").frame(maxWidth: .infinity) }
                        .buttonStyle(.elastic(squash: 0.94, bounce: 0.3, style: .block(.lilac)))
                    Button {} label: { Text("Waitlist").frame(maxWidth: .infinity) }
                        .buttonStyle(.elastic(.raised))
                        .disabled(true)
                }
            }
        }
    }
}

private struct CommitButtonLoop: View {
    @State private var phase: CommitButton.Phase = .idle
    var body: some View {
        ControlsStage {
            CommitButton("Save changes", phase: $phase, successHold: .seconds(1.4), successTitle: "Saved") {}
                .frame(maxWidth: .infinity)
        }
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.2))
                phase = .loading
                try? await Task.sleep(for: .seconds(1.3))
                phase = .success
                try? await Task.sleep(for: .seconds(2.6))
                phase = .loading
                try? await Task.sleep(for: .seconds(1.1))
                phase = .error("Couldn't save")
                try? await Task.sleep(for: .seconds(1.8))
                phase = .idle
            }
        }
    }
}

private struct HoldToConfirmLoop: View {
    @State private var phase: HoldToConfirm.Phase = .idle
    var body: some View {
        ControlsStage {
            VStack(spacing: 12) {
                HoldToConfirm("Hold to delete", systemImage: "trash", phase: $phase, committedTitle: "Deleted") {}
                HoldToConfirm("Hold to transfer", systemImage: "arrow.right", style: .butter) {}
                    .disabled(true)
            }
        }
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1))
                phase = .holding
                try? await Task.sleep(for: .seconds(0.6))
                phase = .idle
                try? await Task.sleep(for: .seconds(1))
                phase = .holding
                try? await Task.sleep(for: .seconds(3.4))
            }
        }
    }
}

private struct FanStackLoop: View {
    @State private var fanned = false
    var body: some View {
        ControlsStage(width: nil) {
            FanStack(
                // Five people, as the docs example: fanned at 52pt they span 364pt, inside a 393pt screen.
                names: ["Priya Raman", "Jonas Weber", "Amara Diallo", "Leo Brandt", "Sofia Marin"],
                size: 52,
                max: 3,
                isFanned: $fanned,
                style: .init(ring: ControlsHouse.ground)
            )
        }
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.4))
                fanned = true
                try? await Task.sleep(for: .seconds(2.6))
                fanned = false
            }
        }
    }
}

private struct TimerDialLoop: View {
    @State private var seconds = 45
    @State private var running = false
    var body: some View {
        ControlsStage(width: nil) {
            VStack(spacing: 22) {
                TimerDial(seconds: $seconds, isRunning: $running, step: 5, maxSeconds: 60)
                    .frame(width: 232)
                TimerDial(progress: running ? 0.72 : 0.36, lineWidth: 10, caption: "Uploaded", style: .init(fill: TimerDial.Style.House.hex(0x2E8BFF), showsTicks: false, digitSize: 26))
                    .frame(width: 104)
            }
        }
        .task {
            while !Task.isCancelled {
                seconds = 45
                try? await Task.sleep(for: .seconds(1.6))
                // The dial winds down in detents, then runs through the warning zone to the sage finish.
                for value in stride(from: 40, through: 10, by: -5) {
                    seconds = value
                    try? await Task.sleep(for: .milliseconds(140))
                }
                try? await Task.sleep(for: .seconds(0.5))
                running = true
                try? await Task.sleep(for: .seconds(12.5))
            }
        }
    }
}

// MARK: - inputs-cards scenes

/// House palette for the inputs and sheets scenes (FREE-V2 §3).
private func inputsSheetsColor(_ light: UInt32, _ dark: UInt32) -> Color {
    Color(uiColor: UIColor { traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

/// The house ground the inputs scenes stand on (FREE-V2 §3).
private struct InputsSheetsGround<Content: View>: View {
    var inset: CGFloat = 30
    @ViewBuilder var content: Content
    var body: some View {
        content
            .foregroundStyle(inputsSheetsColor(0x141414, 0xF4F3EF))
            .padding(.horizontal, inset)
            .frame(maxWidth: 420)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(inputsSheetsColor(0xF3F2EE, 0x121212))
    }
}

/// The track alone, in its three shapes, animating between values.
private struct ExpandingTrackLoop: View {
    @State private var volume = 0.62
    @State private var warmth = 3400.0
    @State private var price = 40.0...160.0
    var body: some View {
        InputsSheetsGround {
            VStack(alignment: .leading, spacing: 30) {
                ExpandingTrack(value: $volume, symbol: "speaker.wave.3.fill", title: "Volume") { ($0 * 100).formatted(.number.precision(.fractionLength(0))) }
                ExpandingTrack(value: $warmth, in: 2700...6500, step: 100, symbol: "sun.max.fill", title: "Warmth", style: .init(fill: inputsSheetsColor(0xFFC21A, 0xFFC21A))) { "\(Int($0))K" }
                ExpandingTrack(range: $price, in: 0...200, step: 5, minimumDistance: 10, title: "Price per night", style: .init(fill: inputsSheetsColor(0x2E8BFF, 0x2E8BFF))) { "$\(Int($0))" }
            }
        }
        .task {
            while !Task.isCancelled {
                for (v, w, r) in [(0.86, 4200.0, 60.0...140.0), (0.34, 3000.0, 20.0...180.0), (0.62, 3400.0, 40.0...160.0)] {
                    try? await Task.sleep(for: .seconds(1.6))
                    withAnimation(.smooth(duration: 0.8)) { volume = v; warmth = w; price = r }
                }
            }
        }
    }
}
/// The stepper alone: the numeral block counts up and down in two block colors.
private struct ScrubStepperLoop: View {
    @State private var guests = 4
    @State private var chairs = 0
    var body: some View {
        InputsSheetsGround {
            VStack(spacing: 24) {
                ScrubStepper(value: $guests, in: 1...10)
                ScrubStepper(value: $chairs, in: 0...3, style: .init(block: inputsSheetsColor(0x00C4A7, 0x00C4A7)))
            }
        }
        .task {
            while !Task.isCancelled {
                for v in [5, 6, 7] { try? await Task.sleep(for: .seconds(0.6)); guests = v }
                try? await Task.sleep(for: .seconds(0.9)); chairs = 1
                for v in [6, 5, 4] { try? await Task.sleep(for: .seconds(0.6)); guests = v }
                try? await Task.sleep(for: .seconds(0.9)); chairs = 0
            }
        }
    }
}
/// Two rails alone: the sort indicator glides, genre picks light up as blocks behind the Clear chip.
private struct FilterRailLoop: View {
    private let sorts = ["Recent", "Popular", "A to Z", "Longest", "Shortest", "Unplayed"]
    private let genres = ["All", "Jazz", "Hip-Hop", "Classical", "Electronic", "Folk", "Ambient"]
    private let counts = ["All": 412, "Jazz": 38, "Hip-Hop": 52, "Classical": 21, "Electronic": 64, "Folk": 17, "Ambient": 29]
    @State private var sort: Set<String> = ["Recent"]
    @State private var picked: Set<String> = []
    var body: some View {
        InputsSheetsGround(inset: 0) {
            VStack(alignment: .leading, spacing: 18) {
                FilterRail(options: sorts, selection: $sort)
                FilterRail(options: genres, selection: $picked, allowsMultiple: true, counts: counts)
            }
        }
        .task {
            var index = 0
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.4))
                index = (index + 2) % sorts.count
                withAnimation(.snappy) { sort = [sorts[index]] }
            }
        }
        .task {
            while !Task.isCancelled {
                for genre in ["Jazz", "Ambient", "Electronic"] {
                    try? await Task.sleep(for: .seconds(1.1))
                    withAnimation(.snappy) { _ = picked.insert(genre) }
                }
                try? await Task.sleep(for: .seconds(1.4))
                withAnimation(.snappy) { picked.removeAll() }
                try? await Task.sleep(for: .seconds(0.8))
            }
        }
    }
}
/// The field alone: the password types itself through the strength blocks, then the confirm field errors.
private struct SecureEntryLoop: View {
    @State private var password = ""
    @State private var confirm = "Juniper24!"
    @State private var error: String? = nil
    var body: some View {
        InputsSheetsGround {
            VStack(alignment: .leading, spacing: 26) {
                SecureEntry("New password", text: $password)
                SecureEntry("Confirm password", text: $confirm, error: error, showsStrength: false, showsRequirements: false)
            }
        }
        .task {
            let target = "Juniper42!"
            while !Task.isCancelled {
                error = nil
                password = ""
                try? await Task.sleep(for: .milliseconds(600))
                for index in target.indices {
                    guard !Task.isCancelled else { return }
                    password = String(target[...index])
                    try? await Task.sleep(for: .milliseconds(160))
                }
                try? await Task.sleep(for: .seconds(1))
                error = "Passwords do not match"
                try? await Task.sleep(for: .seconds(2))
            }
        }
    }
}

// MARK: - cards-media scenes

/// House palette for the cards and media scenes (FREE-V2 §3).
private enum CardsMediaPalette {
    static let ink = Color(red: 0.078, green: 0.078, blue: 0.078)
    static let signal = Color(red: 1, green: 0, blue: 0)
    static let tangerine = Color(red: 1, green: 0, blue: 0)
    static let sky = Color(red: 0.18, green: 0.545, blue: 1)
    static let butter = Color(red: 1, green: 0.761, blue: 0.102)
    static let sage = Color(red: 0, green: 0.769, blue: 0.655)
    static let lilac = Color(red: 1, green: 0, blue: 0.361)
    static let sand = Color(red: 1, green: 0.541, blue: 0.122)
    static let ground = Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 0.071, green: 0.071, blue: 0.071, alpha: 1) : UIColor(red: 0.953, green: 0.949, blue: 0.933, alpha: 1) })
    static let surface = Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 0.149, green: 0.149, blue: 0.149, alpha: 1) : .white })
}

private struct FlipCardLoop: View {
    @State private var flipped = false
    private typealias P = CardsMediaPalette
    var body: some View {
        FlipCard(isFlipped: $flipped) {
                    RoundedRectangle(cornerRadius: 26, style: .continuous)
                        .fill(P.butter)
                        .overlay(alignment: .topLeading) {
                            VStack(alignment: .leading, spacing: 0) {
                                HStack {
                                    Text("PORTUGUESE").font(.caption2.weight(.semibold)).tracking(1)
                                    Spacer()
                                    Text("3 / 12").font(.system(.caption, design: .monospaced).weight(.semibold))
                                }
                                Spacer()
                                Text("Saudade").font(.system(size: 46, weight: .semibold)).tracking(-1.8).lineLimit(1).minimumScaleFactor(0.6)
                                Text("noun  ·  sow-DAH-jee").font(.subheadline.weight(.semibold)).opacity(0.62)
                            }
                            .foregroundStyle(P.ink)
                            .padding(22)
                        }
                } back: {
                    RoundedRectangle(cornerRadius: 26, style: .continuous)
                        .fill(P.sky)
                        .overlay(alignment: .topLeading) {
                            VStack(alignment: .leading, spacing: 10) {
                                Text("MEANING").font(.caption2.weight(.semibold)).tracking(1)
                                Text("A deep longing for someone or something far away.").font(.system(size: 22, weight: .semibold)).tracking(-0.6).minimumScaleFactor(0.7)
                                Spacer(minLength: 0)
                                Text("Often heard in fado songs").font(.subheadline.weight(.semibold)).opacity(0.62)
                            }
                            .foregroundStyle(P.ink)
                            .padding(22)
                        }
        }
        .frame(width: 320, height: 214)
        .task { while !Task.isCancelled { try? await Task.sleep(for: .seconds(2.2)); flipped.toggle() } }
    }
}

private struct MotionCardLoop: View {
    @State private var tilt = CGSize(width: 0.4, height: -0.25)
    /// The tear line, as a fraction of the ticket's height; the notches are cut clean through the card on it.
    private let tear: CGFloat = 0.64
    var body: some View {
        MotionCard(attitude: tilt, style: .init(notchRadius: 11, notchPosition: tear)) {
            VStack(alignment: .leading, spacing: 0) {
                VStack(alignment: .leading, spacing: 0) {
                    HStack {
                        Text("ADMIT ONE").font(.caption2.weight(.semibold)).tracking(1.2)
                        Spacer()
                        Text("No. 0418").font(.system(.caption, design: .monospaced).weight(.semibold))
                    }
                    Spacer(minLength: 8)
                    Text("Late Show").font(.system(size: 40, weight: .semibold)).tracking(-1.6).lineLimit(1).minimumScaleFactor(0.6)
                    Text("Sat 14 Nov  ·  Screen 3").font(.subheadline.weight(.semibold)).opacity(0.62).lineLimit(1)
                }
                .padding([.horizontal, .top], 22)
                .padding(.bottom, 16)
                .frame(height: 244 * tear, alignment: .top)
                HStack(alignment: .firstTextBaseline, spacing: 24) {
                    ForEach([("ROW", "F"), ("SEAT", "12"), ("DOORS", "21:40")], id: \.0) { label, value in
                        VStack(alignment: .leading, spacing: 2) {
                            Text(label).font(.caption2.weight(.semibold)).tracking(1).opacity(0.62)
                            Text(value).font(.system(size: 30, weight: .semibold)).monospacedDigit()
                        }
                    }
                }
                .padding(.horizontal, 22)
                .frame(maxHeight: .infinity)
            }
            .frame(width: 330, height: 244, alignment: .topLeading)
            .overlay(alignment: .top) {
                MotionCardTearLine()
                    .stroke(style: StrokeStyle(lineWidth: 1.5, dash: [4, 5]))
                    .frame(height: 1.5)
                    .opacity(0.3)
                    .padding(.horizontal, 19)
                    .offset(y: 244 * tear - 0.75)
            }
        }
        .task {
            while !Task.isCancelled {
                for target in [CGSize(width: -0.5, height: 0.3), CGSize(width: 0.45, height: 0.4), CGSize(width: -0.3, height: -0.45), CGSize(width: 0.4, height: -0.25)] {
                    try? await Task.sleep(for: .seconds(1.6))
                    withAnimation(.smooth(duration: 1.4)) { tilt = target }
                }
            }
        }
    }
}

private struct MotionCardTearLine: Shape {
    func path(in rect: CGRect) -> Path {
        Path { $0.move(to: CGPoint(x: 0, y: rect.midY)); $0.addLine(to: CGPoint(x: rect.maxX, y: rect.midY)) }
    }
}

private struct ParallaxCardLoop: View {
    private typealias P = CardsMediaPalette
    private struct Walk: Identifiable {
        let id: Int
        let name: String
        let word: String
        let facts: [String]
        let sky: Color
        let sun: Color
        let caption: Color
    }
    private let walks = [
        Walk(id: 0, name: "Alfama at dusk", word: "ALFAMA", facts: ["3.2 km", "1 h 10 min"], sky: P.sky, sun: P.tangerine, caption: P.butter),
        Walk(id: 1, name: "River to Belém", word: "BELÉM", facts: ["6.8 km", "2 h"], sky: P.sage, sun: P.butter, caption: P.lilac),
        Walk(id: 2, name: "Graça viewpoints", word: "GRAÇA", facts: ["2.1 km", "45 min"], sky: P.lilac, sun: P.sky, caption: P.sand),
        Walk(id: 3, name: "Chiado bookshops", word: "CHIADO", facts: ["1.6 km", "40 min"], sky: P.tangerine, sun: P.sand, caption: P.sage)
    ]
    @State private var art: [Int: Image] = [:]
    @State private var position: Int?

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                ForEach(walks) { walk in
                    ParallaxCard(image: art[walk.id] ?? Image(systemName: "square"), eyebrow: "Walk 0\(walk.id + 1)", title: walk.name, metadata: walk.facts, trailingSymbol: "arrow.up.right", height: 250, style: ParallaxCard.Style(captionFill: walk.caption)) {}
                        .id(walk.id)
                }
            }
            .padding(20)
            .scrollTargetLayout()
        }
        .scrollPosition(id: $position, anchor: .center)
        .onAppear {
            for walk in walks {
                let renderer = ImageRenderer(content: ParallaxArtwork(word: walk.word, sky: walk.sky, sun: walk.sun))
                renderer.scale = 3
                if let image = renderer.uiImage { art[walk.id] = Image(uiImage: image) }
            }
        }
        .task {
            while !Task.isCancelled {
                for target in [1, 2, 3, 0] {
                    try? await Task.sleep(for: .seconds(1.8))
                    withAnimation(.smooth(duration: 1.4)) { position = target }
                }
            }
        }
    }
}

/// A flat composition for a parallax picture: a solid ground, one disc, and a giant word cropped by the edge.
private struct ParallaxArtwork: View {
    let word: String
    let sky: Color
    let sun: Color
    var body: some View {
        ZStack(alignment: .topLeading) {
            sky
            Circle().fill(sun).frame(width: 190, height: 190).offset(x: 196, y: 10)
            Text(word).font(.system(size: 128, weight: .semibold)).tracking(-6).foregroundStyle(CardsMediaPalette.ink).fixedSize().offset(x: -8, y: 24)
        }
        .frame(width: 400, height: 340)
        .clipped()
    }
}

private struct SwipeDeckLoopItem: Identifiable {
    let id: Int
    let title: String
    let detail: String
    let minutes: Int
    let fill: Color
    let bowl: Color
}

private struct SwipeDeckLoop: View {
    private typealias P = CardsMediaPalette
    @Environment(\.colorScheme) private var colorScheme
    @State private var recipes = [
        SwipeDeckLoopItem(id: 0, title: "Miso aubergine", detail: "Vegetarian  ·  Serves 2", minutes: 25, fill: P.sky, bowl: P.tangerine),
        SwipeDeckLoopItem(id: 1, title: "Lemon orzo", detail: "One pot  ·  Serves 4", minutes: 20, fill: P.butter, bowl: P.sage),
        SwipeDeckLoopItem(id: 2, title: "Green curry", detail: "Spicy  ·  Serves 3", minutes: 35, fill: P.sage, bowl: P.butter),
        SwipeDeckLoopItem(id: 3, title: "Harissa chickpeas", detail: "Vegan  ·  Serves 2", minutes: 30, fill: P.lilac, bowl: P.tangerine)
    ]
    @State private var command: Edge?

    var body: some View {
        SwipeDeck(items: $recipes, swipe: $command) { _, recipe in
            recipes.append(recipe)
        } card: { recipe in
            let shape = RoundedRectangle(cornerRadius: 34, style: .continuous)
            shape
                .fill(recipe.fill)
                .overlay(alignment: .topTrailing) {
                    // A plate of colour cropped by the corner: the card's one shape.
                    Circle().fill(recipe.bowl).frame(width: 220, height: 220).offset(x: 64, y: -70)
                }
                .overlay {
                    VStack(alignment: .leading, spacing: 0) {
                        Text("TONIGHT").font(.caption2.weight(.semibold)).tracking(1.2)
                        Spacer(minLength: 8)
                        HStack(alignment: .firstTextBaseline, spacing: 6) {
                            Text("\(recipe.minutes)").font(.system(size: 132, weight: .semibold)).tracking(-7).monospacedDigit()
                            Text("min").font(.headline.weight(.semibold))
                        }
                        .lineLimit(1)
                        .minimumScaleFactor(0.5)
                        Rectangle().fill(P.ink.opacity(0.18)).frame(height: 1).padding(.top, 4)
                        Text(recipe.title).font(.system(size: 29, weight: .semibold)).tracking(-1).lineLimit(1).minimumScaleFactor(0.6).padding(.top, 16)
                        Text(recipe.detail).font(.subheadline.weight(.semibold)).opacity(0.62).padding(.top, 2)
                    }
                    .foregroundStyle(P.ink)
                    .padding(22)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                }
                .clipShape(shape)
        }
        .frame(width: 300, height: 390)
        .task {
            let directions: [Edge] = [.trailing, .leading, .top]
            var index = 0
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.8))
                command = directions[index % directions.count]
                index += 1
            }
        }
    }
}

private struct PhotoViewerPrint: Identifiable {
    let id: Int
    let title: String
    let ground: Color
    let shape: Color
}

/// A flat poster: a solid ground, one disc, a bar, and the title set large.
private struct PhotoViewerPrintArt: View {
    let print: PhotoViewerPrint
    var body: some View {
        GeometryReader { proxy in
            let w = proxy.size.width
            ZStack(alignment: .topLeading) {
                print.ground
                Circle().fill(print.shape).frame(width: w * 0.62, height: w * 0.62).offset(x: w * 0.3, y: w * 0.16)
                Rectangle().fill(CardsMediaPalette.ink).frame(width: w * 0.46, height: w * 0.1).offset(x: w * 0.08, y: w * 0.62)
                VStack(alignment: .leading, spacing: 0) {
                    Text("No. 0\(print.id + 1)").font(.system(size: w * 0.05, weight: .semibold, design: .monospaced))
                    Spacer()
                    Text(print.title).font(.system(size: w * 0.26, weight: .semibold)).tracking(-w * 0.012).lineLimit(1)
                }
                .foregroundStyle(CardsMediaPalette.ink)
                .padding(w * 0.07)
            }
        }
    }
}

private struct PhotoViewerLoop: View {
    private typealias P = CardsMediaPalette
    private let prints = [
        PhotoViewerPrint(id: 0, title: "Noon", ground: P.tangerine, shape: P.butter),
        PhotoViewerPrint(id: 1, title: "Tide", ground: P.sky, shape: P.sage),
        PhotoViewerPrint(id: 2, title: "Dusk", ground: P.lilac, shape: P.tangerine)
    ]
    @State private var page: Int? = 0
    @State private var shown = true

    var body: some View {
        ZStack {
            if shown {
                PhotoViewer(items: prints, selection: $page, onDismiss: { shown = false }) { print in
                    PhotoViewerPrintArt(print: print)
                        .aspectRatio(3 / 4, contentMode: .fit)
                        .clipShape(.rect(cornerRadius: 12, style: .continuous))
                        .padding(.horizontal, 20)
                }
                .transition(.opacity)
            }
        }
        .task {
            while !Task.isCancelled {
                for next in [1, 2] {
                    try? await Task.sleep(for: .seconds(1.6))
                    withAnimation(.smooth(duration: 0.5)) { page = next }
                }
                try? await Task.sleep(for: .seconds(1.6))
                withAnimation(.easeOut(duration: 0.3)) { shown = false }
                try? await Task.sleep(for: .seconds(0.7))
                page = 0
                withAnimation(.easeOut(duration: 0.3)) { shown = true }
            }
        }
    }
}

private struct StoryStripLoop: View {
    private typealias P = CardsMediaPalette
    private let slides: [(meta: String, headline: String, figure: String?, fill: Color)] = [
        ("SATURDAY MARKET", "Out early for the good peaches", nil, P.tangerine),
        ("STALLS VISITED", "and one very long queue", "12", P.butter),
        ("SPENT", "on bread, figs and flowers", "€18.40", P.sage),
        ("NEXT WEEK", "Same time. Bring a bigger bag.", nil, P.lilac)
    ]
    @State private var current = 0
    @State private var paused = false

    var body: some View {
        let slide = slides[min(current, slides.count - 1)]
        ZStack(alignment: .topLeading) {
            slide.fill.animation(.smooth(duration: 0.35), value: current)
            VStack(alignment: .leading, spacing: 10) {
                Spacer()
                Text(slide.meta).font(.caption.weight(.semibold)).tracking(1.2)
                if let figure = slide.figure {
                    Text(figure).font(.system(size: 96, weight: .semibold)).tracking(-4).minimumScaleFactor(0.5).lineLimit(1)
                }
                Text(slide.headline)
                    .font(.system(size: slide.figure == nil ? 34 : 26, weight: .semibold))
                    .tracking(slide.figure == nil ? -1.2 : -0.8)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .foregroundStyle(P.ink)
            .padding(24)
            .padding(.bottom, 12)
            .id(current)
            .transition(.opacity)
            HStack(spacing: 8) {
                Text("MA")
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(slide.fill)
                    .frame(width: 28, height: 28)
                    .background(P.ink, in: Circle())
                Text("Mara")
                Text("2h").opacity(0.55)
            }
            .font(.subheadline.weight(.semibold))
            .foregroundStyle(P.ink)
            .padding(.horizontal, 12)
            .padding(.top, 12 + 3 + 12)
            StoryStrip(count: slides.count, current: $current, duration: 1.8, isPaused: $paused, tint: P.ink, style: StoryStrip.Style(ink: slide.fill)) {
                Task {
                    try? await Task.sleep(for: .seconds(0.6))
                    current = 0
                }
            }
        }
        .frame(width: 330, height: 560)
        .clipShape(.rect(cornerRadius: 20, style: .continuous))
    }
}

// MARK: - lists-nav scenes

/// House palette for the lists and ai scenes (FREE-V2 §3).
private enum LAPalette {
    static func adaptive(_ light: UInt32, _ dark: UInt32) -> Color {
        Color(UIColor { traits in
            let hex = traits.userInterfaceStyle == .dark ? dark : light
            return UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
        })
    }
    static let ground = adaptive(0xF3F2EE, 0x121212)
    static let surface = adaptive(0xFFFFFF, 0x1C1C1C)
    static let text = adaptive(0x141414, 0xF4F3EF)
    static let muted = adaptive(0x5C5A56, 0xA6A49F)
    static let ink = Color(red: 0.078, green: 0.078, blue: 0.078)
    static let signal = Color(red: 1, green: 0, blue: 0)
    static let tangerine = Color(red: 1, green: 0, blue: 0)
    static let sky = Color(red: 0.18, green: 0.545, blue: 1)
    static let butter = Color(red: 1, green: 0.761, blue: 0.102)
    static let sage = Color(red: 0, green: 0.769, blue: 0.655)
    static let lilac = Color(red: 1, green: 0, blue: 0.361)
    static let sand = Color(red: 1, green: 0.541, blue: 0.122)
}

private struct LAStage<Content: View>: View {
    var alignment: Alignment = .top
    @ViewBuilder var content: Content
    var body: some View {
        content
            .frame(maxWidth: 440)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: alignment)
            .background(LAPalette.ground.ignoresSafeArea())
    }
}

private struct SwipeActionRowLoop: View {
    @State private var open: AnyHashable? = nil
    private let messages: [(String, String, String, String, Color)] = [
        ("MA", "Mara Lindqvist", "Final cut of the launch film", "9:41", LAPalette.sand),
        ("JO", "Jonas Okafor", "Studio booking for Thursday", "8:12", LAPalette.sage),
        ("PR", "Priya Raman", "Notes from the pricing review", "Mon", LAPalette.lilac),
    ]

    var body: some View {
        LAStage(alignment: .center) {
            VStack(spacing: 8) {
                ForEach(messages, id: \.1) { initials, name, subject, time, color in
                    SwipeActionRow(
                        id: name,
                        leading: [.init("Read", systemImage: "envelope.open", tint: LAPalette.sky) {}],
                        trailing: [
                            .init("Delete", systemImage: "trash", tint: LAPalette.signal, role: .destructive) {},
                            .init("Snooze", systemImage: "moon.zzz", tint: LAPalette.butter) {},
                        ],
                        open: $open
                    ) {
                        HStack(spacing: 14) {
                            Text(initials)
                                .font(.system(size: 15, weight: .semibold, design: .rounded))
                                .foregroundStyle(LAPalette.ink)
                                .frame(width: 46, height: 46)
                                .background(color, in: Circle())
                            VStack(alignment: .leading, spacing: 3) {
                                Text(name).font(.headline).foregroundStyle(LAPalette.text)
                                Text(subject).font(.subheadline).foregroundStyle(LAPalette.muted).lineLimit(1)
                            }
                            Spacer(minLength: 8)
                            Text(time).font(.footnote.monospacedDigit()).foregroundStyle(LAPalette.muted)
                        }
                        .padding(.horizontal, 16)
                        .padding(.vertical, 14)
                    }
                }
            }
            .padding(20)
        }
        .task {
            // One row open at a time: opening the next row closes the previous one.
            let steps: [AnyHashable?] = ["Jonas Okafor", nil, "Priya Raman", nil]
            var step = 0
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.6))
                open = steps[step % steps.count]
                step += 1
            }
        }
    }
}

private struct DepthCarouselLoop: View {
    private struct Trip: Identifiable {
        let id: String
        let country: String
        let dates: String
        let nights: Int
        let block: Color
    }
    private let trips = [
        Trip(id: "Lisbon", country: "Portugal", dates: "Oct 12 – 16", nights: 4, block: LAPalette.tangerine),
        Trip(id: "Kyoto", country: "Japan", dates: "Nov 3 – 10", nights: 7, block: LAPalette.sky),
        Trip(id: "Oaxaca", country: "Mexico", dates: "Dec 1 – 6", nights: 5, block: LAPalette.butter),
        Trip(id: "Bergen", country: "Norway", dates: "Jan 18 – 21", nights: 3, block: LAPalette.lilac),
    ]
    @State private var selection: String? = nil

    var body: some View {
        LAStage(alignment: .center) {
            DepthCarousel(trips, itemWidth: 270, selection: $selection) { trip, phase in
                ZStack(alignment: .topLeading) {
                    trip.block
                    Circle()
                        .fill(LAPalette.ink)
                        .frame(width: 180, height: 180)
                        .offset(x: 150 + phase * 40, y: 64)
                    VStack(alignment: .leading, spacing: 0) {
                        HStack {
                            Text(trip.country.uppercased()).font(.caption.weight(.semibold)).tracking(1.2)
                            Spacer()
                            Text("\(trip.nights) NIGHTS").font(.caption.weight(.semibold)).tracking(1.2)
                        }
                        Spacer()
                        Text(trip.id).font(.system(size: 44, weight: .semibold)).tracking(-1.8)
                        Text(trip.dates).font(.subheadline.weight(.semibold)).opacity(0.7)
                    }
                    .foregroundStyle(LAPalette.ink)
                    .padding(22)
                    .offset(x: phase * 10)
                }
                .frame(height: 340)
                .clipShape(.rect(cornerRadius: 34, style: .continuous))
            }
        }
        .task {
            var index = 0
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.8))
                index = (index + 1) % trips.count
                withAnimation(.spring(duration: 0.7, bounce: 0.1)) { selection = trips[index].id }
            }
        }
    }
}

private struct TaskRowLoop: View {
    @State private var first: TaskRow.Status = .open
    @State private var second: TaskRow.Status = .open
    @State private var third: TaskRow.Status = .snoozed
    @State private var fourth: TaskRow.Status = .completed

    var body: some View {
        LAStage(alignment: .center) {
            VStack(spacing: 8) {
                TaskRow("Review the launch checklist", status: $first, due: "Today, 5 PM", priority: .high, onSnooze: {}, onDelete: {}, onMove: { _ in })
                TaskRow("Send Mara the final mockups", status: $second, due: "Today, 6 PM", priority: .medium, onSnooze: {}, onDelete: {})
                TaskRow("Book the studio for Thursday", status: $third, due: "Tomorrow", onSnooze: {}, onDelete: {})
                TaskRow("Renew the domain", status: $fourth, priority: .low, onSnooze: {}, onDelete: {})
            }
            .padding(20)
        }
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.6))
                first = .completed
                try? await Task.sleep(for: .seconds(1.8))
                second = .completed
                try? await Task.sleep(for: .seconds(2.2))
                first = .open
                second = .open
            }
        }
    }
}

private struct StatusTimelineLoop: View {
    @State private var stage = 2
    var body: some View {
        LAStage(alignment: .center) {
            StatusTimeline(steps: [
                .init("Order placed", detail: "Confirmation sent to sam.rivera@example.com.", timestamp: "9:41 AM", status: stage > 0 ? .complete : .current),
                .init("Packed", detail: "Three items packed at the Riverside warehouse.", timestamp: "11:20 AM", status: stage > 1 ? .complete : stage == 1 ? .current : .pending),
                .init("Out for delivery", detail: "Noor has your parcel. You are stop 6 of 14.", timestamp: "1:05 PM", status: stage > 2 ? .complete : stage == 2 ? .current : .pending),
                .init("Delivered", detail: "Left with the front desk. Signed by D. Alvarez.", timestamp: stage > 3 ? "4:12 PM" : nil, status: stage > 3 ? .complete : stage == 3 ? .current : .pending),
            ])
            .padding(24)
        }
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(2))
                stage = stage >= 4 ? 1 : stage + 1
            }
        }
    }
}
/// Free house palette for the navigation and data scenes.
private enum NDP {
    static func c(_ light: UInt32, _ dark: UInt32) -> Color {
        Color(uiColor: UIColor { t in
            let h = t.userInterfaceStyle == .dark ? dark : light
            return UIColor(red: CGFloat((h >> 16) & 0xFF) / 255, green: CGFloat((h >> 8) & 0xFF) / 255, blue: CGFloat(h & 0xFF) / 255, alpha: 1)
        })
    }
    static let ground = c(0xF3F2EE, 0x121212), surface = c(0xFFFFFF, 0x1C1C1C), raised = c(0xFFFFFF, 0x262626)
    static let muted = c(0x5C5A56, 0xA6A49F), ink = c(0x141414, 0x141414)
    static let tangerine = c(0xFF0000, 0xFF0000), sky = c(0x2E8BFF, 0x2E8BFF), butter = c(0xFFC21A, 0xFFC21A)
    static let sage = c(0x00C4A7, 0x00C4A7), lilac = c(0xFF005C, 0xFF005C), sand = c(0xFF8A1F, 0xFF8A1F), signal = c(0xFF0000, 0xFF0000)
    static func meta(_ text: String) -> some View {
        Text(text.uppercased()).font(.system(size: 12, weight: .semibold)).tracking(1.2).foregroundStyle(muted)
    }
}

/// The header itself: sage block hero with a butter disc, eyebrow and semibold title over plain placeholder content,
/// scrolled so the meta row pins and the solid bar fades in, then returned.
private struct StretchHeaderLoop: View {
    @State private var progress: CGFloat = 0
    var body: some View {
        NavigationStack {
            ScrollViewReader { proxy in
                ScrollView {
                    StretchHeader(title: "Mist Trail", height: 280, progress: $progress, eyebrow: "Yosemite · Hike 04") {
                        ZStack(alignment: .topTrailing) {
                            NDP.sage
                            Circle().fill(NDP.butter).frame(width: 180).offset(x: 50, y: -40)
                        }
                    } subtitle: {
                        StretchHeaderStats(["5.4 mi", "1,000 ft up", "3.5 hours"])
                    }
                    // Plain placeholder content, only so there is something to scroll.
                    VStack(spacing: 12) {
                        ForEach(0..<9, id: \.self) { index in
                            RoundedRectangle(cornerRadius: 18, style: .continuous)
                                .fill(NDP.surface)
                                .frame(height: 64)
                                .id(index)
                        }
                    }
                    .padding(16)
                    .accessibilityHidden(true)
                }
                .background(NDP.ground)
                .stretchHeaderBar(title: "Mist Trail", progress: progress)
                .task {
                    while !Task.isCancelled {
                        try? await Task.sleep(for: .seconds(1.4))
                        withAnimation(.smooth(duration: 1.6)) { proxy.scrollTo(4, anchor: .top) }
                        try? await Task.sleep(for: .seconds(2.2))
                        withAnimation(.smooth(duration: 1.4)) { proxy.scrollTo(0, anchor: .bottom) }
                        try? await Task.sleep(for: .seconds(1.4))
                    }
                }
            }
        }
        .frame(width: 360, height: 640)
        .clipShape(.rect(cornerRadius: 34, style: .continuous))
    }
}
/// Plain placeholder pages under the butter block; the selection walks Today, Upcoming, Done so the block tracks the pages.
private struct TrackingTabsLoop: View {
    @State private var selection = 0
    private let titles = ["Today", "Upcoming", "Done"]
    private let counts = [4, 6, 2]
    var body: some View {
        TrackingTabs(titles: titles, selection: $selection, counts: counts) { index in
            // Plain placeholder rows, only so each page has something to page through.
            VStack(spacing: 10) {
                ForEach(0..<counts[index], id: \.self) { _ in
                    RoundedRectangle(cornerRadius: 18, style: .continuous)
                        .fill(NDP.surface)
                        .frame(height: 56)
                }
                Spacer(minLength: 0)
            }
            .accessibilityHidden(true)
        }
        .padding(16)
        .frame(width: 360, height: 420)
        .background(NDP.ground)
        .clipShape(.rect(cornerRadius: 34, style: .continuous))
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.6))
                selection = (selection + 1) % titles.count
            }
        }
    }
}
/// The dock over plain placeholder content: the butter block walks the items, the inbox count ticks up, and the dock tucks away and back.
private struct FloatingDockLoop: View {
    @State private var selection = 0
    @State private var inbox = 3
    @State private var scrollProgress: CGFloat = 0
    var body: some View {
        ZStack(alignment: .bottom) {
            VStack(spacing: 12) {
                ForEach(0..<4, id: \.self) { _ in
                    RoundedRectangle(cornerRadius: 18, style: .continuous)
                        .fill(NDP.surface)
                        .frame(height: 62)
                }
                Spacer(minLength: 0)
            }
            .padding(20)
            .accessibilityHidden(true)
            FloatingDock(items: [
                .init("Home", systemImage: "house"),
                .init("Search", systemImage: "magnifyingglass"),
                .init("Inbox", systemImage: "tray", badge: inbox),
                .init("Profile", systemImage: "person"),
            ], selection: $selection, scrollProgress: scrollProgress)
            .padding(.bottom, 16)
        }
        .frame(width: 360, height: 360)
        .background(NDP.ground)
        .clipShape(.rect(cornerRadius: 34, style: .continuous))
        .task {
            while !Task.isCancelled {
                for index in [1, 2, 3, 0] {
                    try? await Task.sleep(for: .seconds(1.2))
                    selection = index
                    if index == 2 { inbox += 1 }
                }
                try? await Task.sleep(for: .seconds(0.6))
                scrollProgress = 1
                try? await Task.sleep(for: .seconds(0.8))
                scrollProgress = 0
                if inbox > 9 { inbox = 3 }
            }
        }
    }
}

// MARK: - sheets-feedback scenes

/// The toast alone on the ground: it arrives with Undo, drains its timer, dismisses, and returns.
private struct ToastLoop: View {
    @State private var shown = false
    var body: some View {
        Color.clear
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(inputsSheetsColor(0xF3F2EE, 0x121212))
            .toast(isPresented: $shown, message: "Conversation archived", detail: "Mira Reyes · Invoice 2291", style: .success, duration: 3, action: .init("Undo") {})
            .task {
                while !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(0.6))
                    shown = true
                    try? await Task.sleep(for: .seconds(4.4))
                }
            }
    }
}

/// The card alone, inline, over its own dimmed backdrop: bounce, spinner and success check.
private struct ConfirmSheetLoop: View {
    @State private var shown = false
    var body: some View {
        Color.clear
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(inputsSheetsColor(0xF3F2EE, 0x121212))
            .confirmSheet(isPresented: $shown, inline: true, systemImage: "trash", title: "Delete this note?", message: "It will be removed from your iPhone, iPad and Mac.", confirmTitle: "Delete note", isDestructive: true) {
                try? await Task.sleep(for: .seconds(0.8))
            }
            .task {
                while !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(0.5))
                    shown = true
                    try? await Task.sleep(for: .seconds(2.2))
                    shown = false
                    try? await Task.sleep(for: .seconds(0.6))
                }
            }
    }
}

/// The notification preview sheet; replays the present choreography (the banners dropping in) by re-identifying the view.
private struct PermissionSheetLoop: View {
    @State private var generation = 0
    var body: some View {
        PermissionSheet(
            systemImage: "bell.badge.fill",
            title: "Turn on notifications",
            message: "We only send what matters, and you can change this any time.",
            benefits: [
                .init(symbol: "clock.fill", text: "Design review in 30 minutes"),
                .init(symbol: "person.2.fill", text: "Mara replied to Groceries"),
                .init(symbol: "moon.fill", text: "Quiet hours from 10 PM to 7 AM"),
            ],
            allowTitle: "Allow notifications",
            request: { try? await Task.sleep(for: .seconds(1)); return true },
            onGranted: {},
            onSkip: {}
        )
        .id(generation)
        .fixedSize(horizontal: false, vertical: true)
        .frame(width: 370)
        .background(PermissionSheet.Style.standard.surface, in: .rect(cornerRadius: 34, style: .continuous))
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(inputsSheetsColor(0xF3F2EE, 0x121212))
        .task { while !Task.isCancelled { try? await Task.sleep(for: .seconds(6.5)); generation += 1 } }
    }
}

/// The feedback scenes show the component alone on the house ground, with nothing around it.
private struct FeedbackStage<Content: View>: View {
    @ViewBuilder var content: Content
    var body: some View {
        content
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(ReactionToggle.Style.adaptive(0xF3F2EE, 0x121212))
    }
}

/// The toggle in its three shapes: a count, a confirmation pill, and the bare symbol, toggled in turn.
private struct ReactionToggleLoop: View {
    @State private var liked = false
    @State private var saved = false
    @State private var starred = false
    var body: some View {
        FeedbackStage {
            HStack(spacing: 26) {
                ReactionToggle(isOn: $liked, count: 128, size: 36)
                ReactionToggle(isOn: $saved, systemImage: "bookmark", confirmation: "Saved", size: 36, style: .init(fill: ReactionToggle.Style.sky))
                ReactionToggle(isOn: $starred, systemImage: "star", size: 36, style: .init(fill: ReactionToggle.Style.butter, isContained: false))
            }
        }
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.4))
                liked = true
                try? await Task.sleep(for: .seconds(1.2))
                saved = true
                try? await Task.sleep(for: .seconds(1.6))
                starred = true
                try? await Task.sleep(for: .seconds(1.8))
                liked = false; saved = false; starred = false
            }
        }
    }
}

/// The rating alone: scrub up to five, settle on four, tap two.
private struct RatingScrubLoop: View {
    @State private var rating = 4.0
    var body: some View {
        FeedbackStage {
            RatingScrub(rating: $rating, labels: ["Poor", "Fair", "Good", "Very good", "Great"], size: 46)
        }
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.6))
                for value in [1.0, 2, 3, 4, 5] {
                    rating = value
                    try? await Task.sleep(for: .seconds(0.22))
                }
                try? await Task.sleep(for: .seconds(1.1))
                rating = 4
                try? await Task.sleep(for: .seconds(1.5))
                rating = 2
                try? await Task.sleep(for: .seconds(1.5))
                rating = 4
            }
        }
    }
}

/// The ring alone with its caption: idle, loading, then landing as a sage check and a tangerine cross.
private struct StatusMorphLoop: View {
    @State private var state: StatusMorph.State = .idle
    var body: some View {
        FeedbackStage {
            StatusMorph(state: state, captions: .saving, size: 196, lineWidth: 10)
        }
        .task {
            while !Task.isCancelled {
                state = .idle
                try? await Task.sleep(for: .seconds(1.1))
                state = .loading
                try? await Task.sleep(for: .seconds(1.8))
                state = .success
                try? await Task.sleep(for: .seconds(2.4))
                state = .loading
                try? await Task.sleep(for: .seconds(1.5))
                state = .failure
                try? await Task.sleep(for: .seconds(2.4))
            }
        }
    }
}

/// Only the rows the modifier replaces: they redact into one solid shape, reveal top to bottom, then fail once.
private struct SkeletonLoaderLoop: View {
    @State private var loading = true
    @State private var failed = false
    private let items: [(String, String, String, Color)] = [
        ("9:30", "Design review", "Studio B · 45 min", RatingScrub.Style.butter),
        ("11:00", "Lunch with Priya", "Ferro Kitchen · 1 h", RatingScrub.Style.sage),
        ("16:15", "Ship build 4.2", "Release room · 30 min", RatingScrub.Style.sky),
    ]
    var body: some View {
        FeedbackStage {
            VStack(alignment: .leading, spacing: 22) {
                ForEach(items.indices, id: \.self) { index in
                    let item = items[index]
                    HStack(spacing: 18) {
                        Text(item.0)
                            .font(.system(size: 21, design: .rounded).weight(.semibold))
                            .foregroundStyle(RatingScrub.Style.blockInk)
                            .frame(width: 92, height: 76)
                            .background(item.3, in: .rect(cornerRadius: 24, style: .continuous))
                        VStack(alignment: .leading, spacing: 4) {
                            Text(item.1).font(.system(size: 22, weight: .semibold))
                            Text(item.2).font(.system(size: 19)).foregroundStyle(.secondary)
                        }
                        Spacer(minLength: 0)
                    }
                    .skeleton(isLoading: loading, isFailed: failed, staggerIndex: index)
                }
            }
            .padding(.horizontal, 28)
        }
        .task {
            while !Task.isCancelled {
                loading = true; failed = false
                try? await Task.sleep(for: .seconds(2.2))
                loading = false
                try? await Task.sleep(for: .seconds(2.8))
                loading = true
                try? await Task.sleep(for: .seconds(1.8))
                failed = true
                try? await Task.sleep(for: .seconds(1.9))
            }
        }
    }
}

/// A full-view piece, so it fills the stage: success, failure and empty, re-identified so each replays.
private struct OutcomeScreenLoop: View {
    @State private var outcome: OutcomeScreen.Outcome = .success
    var body: some View {
        FeedbackStage {
            Group {
                switch outcome {
                case .success:
                    OutcomeScreen(outcome: .success, title: "Backup complete", message: "2,418 photos and 36 videos are safe in your library.", primaryTitle: "Done", eyebrow: "Synced 10:42")
                case .failure:
                    OutcomeScreen(outcome: .failure, title: "Couldn't sync", message: "Check your connection and try again.", retry: { try? await Task.sleep(for: .seconds(1)) }, secondary: .init("Not now") {}, details: "URLSessionTask failed: The Internet connection appears to be offline. (NSURLErrorDomain -1009)")
                case .empty:
                    OutcomeScreen(outcome: .empty, title: "No invoices yet", message: "Invoices you send to clients show up here.", primaryTitle: "New invoice", eyebrow: "Invoices")
                }
            }
            .id(outcome)
            .padding(.horizontal, 12)
        }
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(3.4))
                outcome = switch outcome { case .success: .failure; case .failure: .empty; case .empty: .success }
            }
        }
    }
}

// MARK: - motion-data-media scenes

/// Mirrors DragToDismiss on a timer with the registry example's card: the modifier is gesture-driven and the recorder
/// cannot drag, so this reproduces the follow, the rounding and shrink with progress, the scrim thinning, the spring
/// back, and a fly-off along the drag vector. Nothing but the card the modifier moves is on the stage.
private struct DragToDismissLoop: View {
    private enum Phase { case rest, pulled, armed, gone }
    @State private var phase: Phase = .rest

    var body: some View {
        let progress: CGFloat = switch phase { case .rest: 0; case .pulled: 0.5; case .armed: 1; case .gone: 1 }
        let offset: CGSize = switch phase {
        case .rest: .zero
        case .pulled: CGSize(width: 18, height: 55)
        case .armed: CGSize(width: 40, height: 150)
        case .gone: CGSize(width: 260, height: 980)
        }
        ZStack {
            bmColor(light: 0xF3F2EE, dark: 0x121212).ignoresSafeArea()
            bmColor(0x141414).opacity(0.5 * (1 - progress)).ignoresSafeArea()
            DragToDismissScene.pass
                .clipShape(.rect(cornerRadius: 40 * progress, style: .continuous))
                .scaleEffect(1 - 0.15 * progress)
                .offset(offset)
                .opacity(phase == .gone ? 0 : 1)
        }
        .sensoryFeedback(.impact(flexibility: .rigid), trigger: phase) { _, new in new == .armed }
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.2))
                withAnimation(.interactiveSpring(duration: 0.6)) { phase = .pulled }
                try? await Task.sleep(for: .seconds(0.8))
                withAnimation(.spring(duration: 0.45, bounce: 0.28)) { phase = .rest }
                try? await Task.sleep(for: .seconds(1.0))
                withAnimation(.interactiveSpring(duration: 0.7)) { phase = .armed }
                try? await Task.sleep(for: .seconds(1.1))
                withAnimation(.spring(duration: 0.32, bounce: 0)) { phase = .gone }
                try? await Task.sleep(for: .seconds(0.9))
                phase = .rest
            }
        }
    }
}

/// The card the modifier moves, and nothing else. Drag it anywhere: it rounds and shrinks as it travels, the modifier's
/// own scrim thins with it, and a far drag or a fast flick sends it off along the drag.
private struct DragToDismissScene: View {
    @State private var shown = true

    var body: some View {
        ZStack {
            if shown {
                Self.pass
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .dragToDismiss(cornerRadius: 40) { shown = false }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
        .ignoresSafeArea()
        .task(id: shown) {
            guard !shown else { return }
            try? await Task.sleep(for: .seconds(0.9))
            withAnimation(.smooth(duration: 0.35)) { shown = true }
        }
    }

    /// A butter boarding pass with the route as a heavy headline and times as light numerals.
    static var pass: some View {
        let ink = bmColor(0x141414)
        return VStack(alignment: .leading, spacing: 0) {
            HStack {
                Text("BOARDING PASS")
                    .font(.caption.weight(.semibold))
                    .tracking(1)
                Spacer()
                Text("Group 2")
                    .font(.footnote.weight(.semibold))
                    .padding(.horizontal, 12)
                    .padding(.vertical, 6)
                    .background(bmColor(0x2E8BFF), in: .capsule)
            }
            Text("SFO\n\(Text("to LIS").foregroundStyle(ink.opacity(0.55)))")
                .font(.system(size: 56, weight: .semibold))
                .tracking(-2.4)
                .padding(.top, 28)
            HStack(alignment: .firstTextBaseline, spacing: 28) {
                field("DEPARTS", "07:45")
                field("GATE", "B12")
                field("SEAT", "14A")
            }
            .padding(.top, 28)
            Rectangle()
                .fill(ink.opacity(0.14))
                .frame(height: 1.5)
                .padding(.vertical, 22)
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("Maya Lindqvist").font(.headline)
                    Text("Flight SP 208 · Boards 07:10").font(.subheadline).opacity(0.62)
                }
                Spacer()
                Image(systemName: "qrcode")
                    .font(.system(size: 40))
            }
        }
        .foregroundStyle(ink)
        .padding(24)
        .frame(width: 330)
        .background(bmColor(0xFFC21A), in: .rect(cornerRadius: 34, style: .continuous))
        .shadow(color: .black.opacity(0.28), radius: 30, y: 16)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("Boarding pass, San Francisco to Lisbon, departs 7:45, gate B12, seat 14A")
        .accessibilityHint("Drag or use the escape gesture to close")
    }

    private static func field(_ label: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(label).font(.caption2.weight(.semibold)).tracking(1).opacity(0.6)
            Text(value).font(.system(size: 30, weight: .semibold)).monospacedDigit().tracking(-0.8)
        }
    }
}

/// The chart itself: the light readout with dimmed cents, the sage delta block, and the butter picker cycling so the line morphs.
private struct ScrubChartLoop: View {
    @State private var range = 1
    private let now = Date(timeIntervalSince1970: 1_789_560_000)

    private func series(_ label: String, step: TimeInterval, values: [Double]) -> ScrubChart<FloatingPointFormatStyle<Double>.Currency>.Series {
        .init(label: label, points: values.enumerated().map {
            .init(date: now.addingTimeInterval(-step * Double(values.count - 1 - $0.offset)), value: $0.element)
        })
    }

    var body: some View {
        ScrubChart(
            series: [
                series("1D", step: 1_800, values: [182.1, 182.6, 181.9, 183.4, 184.0, 183.2, 184.8, 185.3, 184.9, 186.1, 185.7, 186.4, 187.0]),
                series("1W", step: 21_600, values: [176.3, 177.8, 179.1, 178.2, 180.4, 181.0, 179.7, 182.5, 183.9, 182.8, 184.6, 186.1, 185.4, 187.0]),
                series("1M", step: 86_400, values: [191.2, 189.4, 188.0, 186.7, 184.1, 185.9, 183.3, 181.8, 180.2, 182.6, 179.5, 178.1, 180.9, 182.4, 184.7, 187.0]),
                series("1Y", step: 86_400 * 24, values: [142.0, 150.3, 147.8, 158.2, 163.9, 160.1, 171.4, 176.0, 168.3, 179.9, 183.5, 187.0]),
            ],
            format: .currency(code: "USD"),
            range: $range
        )
        .frame(height: 300)
        .padding(20)
        // The chart's style rings its dot in `ground`, so it sits on that surface.
        .background(NDP.surface, in: .rect(cornerRadius: 34, style: .continuous))
        .frame(width: 360)
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(2))
                withAnimation(.spring(duration: 0.35, bounce: 0.2)) { range = (range + 1) % 4 }
            }
        }
    }
}

/// Walks the selection around the block ring so the lift, the resting slices, the center figure, and the legend block all fire.
private struct RingBreakdownLoop: View {
    @State private var selection: String?
    private let labels = ["Housing", "Food", "Transport", "Leisure", "Other"]

    var body: some View {
        RingBreakdown(
            slices: [
                .init(label: "Housing", value: 1450), .init(label: "Food", value: 620), .init(label: "Transport", value: 310),
                .init(label: "Leisure", value: 270), .init(label: "Other", value: 150)
            ],
            format: .currency(code: "USD").precision(.fractionLength(0)),
            selection: $selection
        )
        .padding(24)
        .frame(width: 340)
        .task {
            var index = -1
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(index < 0 ? 1.4 : 1.0))
                index += 1
                selection = index < labels.count ? labels[index] : nil
                if index >= labels.count { index = -1 }
            }
        }
    }
}

/// The tile alone: the revenue rolls, then the tile expands into the taller chart with low and high.
private struct LiveStatLoop: View {
    @State private var revenue: Double = 48_250.40
    @State private var expanded = false

    var body: some View {
        LiveStat(label: "Revenue", value: revenue, format: .currency(code: "USD"), delta: 0.124, series: [31.2, 34.8, 33.1, 38.4, 41.0, 39.7, 43.5, 46.9, 45.2, 48.25], expanded: $expanded)
            .frame(width: 340)
            .task {
                while !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(1.6))
                    revenue = 51_940.15
                    try? await Task.sleep(for: .seconds(1.4))
                    expanded = true
                    try? await Task.sleep(for: .seconds(1.8))
                    expanded = false
                    try? await Task.sleep(for: .seconds(1.0))
                    revenue = 48_250.40
                }
            }
    }
}

/// The number alone: loads with dashes, rolls up, then a deposit and a rent payment roll the digits with sage and tangerine delta blocks.
private struct OdometerLoop: View {
    @State private var balance: Double = 12_480.55
    @State private var loading = true

    var body: some View {
        Odometer(value: balance, format: .currency(code: "USD"), isLoading: loading)
            .font(.system(size: 48, weight: .semibold))
            .frame(minHeight: 60)
            .padding(24)
            .task {
                while !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(1.0))
                    loading = false
                    try? await Task.sleep(for: .seconds(2.2))
                    balance += 517
                    try? await Task.sleep(for: .seconds(2.4))
                    balance -= 1_450
                    try? await Task.sleep(for: .seconds(2.4))
                    balance = 12_480.55; loading = true
                }
            }
    }
}

// MARK: - ai scenes

private struct StreamingReplyLoop: View {
    @State private var prompt = "Summarize the **Q3 report** in two lines."
    @State private var reply = ""
    @State private var phase: StreamingReply.Phase = .thinking
    @State private var cycle = 0
    private let full = "Revenue grew **12%** quarter over quarter and churn fell to 1.8%. The new `Insights` tab drove most of the engagement lift."

    var body: some View {
        LAStage(alignment: .center) {
            VStack(spacing: 26) {
                StreamingReply(text: $prompt, role: .user)
                StreamingReply(text: $reply, phase: phase)
                    .frame(minHeight: 150, alignment: .top)
            }
            .id(cycle)
            .padding(24)
        }
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.4))
                phase = .streaming
                for word in full.split(separator: " ") {
                    reply += (reply.isEmpty ? "" : " ") + word
                    try? await Task.sleep(for: .milliseconds(110))
                }
                phase = .done
                try? await Task.sleep(for: .seconds(2.2))
                reply = ""
                phase = .thinking
                cycle += 1
            }
        }
    }
}

private struct ThinkingStateLoop: View {
    @State private var active = true
    private var quiet: ThinkingState.Style {
        var style = ThinkingState.Style()
        style.showsHeader = false
        return style
    }

    var body: some View {
        LAStage(alignment: .center) {
            VStack(alignment: .leading, spacing: 30) {
                ThinkingState(.dots)
                ThinkingState(.sheen, lineCount: 2)
                ThinkingState(.text("Reading the Q3 report"), style: quiet)
                Label("Drafting reply", systemImage: "sparkle")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(LAPalette.ink)
                    .padding(.horizontal, 16)
                    .frame(height: 44)
                    .background(LAPalette.butter, in: Capsule())
                    .thinkingState(active)
            }
            .padding(24)
        }
        .task { while !Task.isCancelled { try? await Task.sleep(for: .seconds(3)); active.toggle() } }
    }
}

private struct PromptChipsLoop: View {
    @State private var selection: String?
    @State private var cycle = 0

    var body: some View {
        LAStage(alignment: .center) {
            PromptChips(
                ["Summarize", "Draft a reply", "Action items", "Plan my week", "Translate", "Make it shorter"],
                symbols: ["text.alignleft", "arrowshape.turn.up.left", "checklist", "calendar", "globe", "arrow.down.right.and.arrow.up.left"],
                layout: .grid(columns: 2),
                selection: $selection
            ) { _ in }
            .id(cycle)
        }
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(2))
                selection = "Draft a reply"
                try? await Task.sleep(for: .seconds(1.4))
                selection = nil
                cycle += 1
            }
        }
    }
}

private struct SourceStackLoop: View {
    @State private var expanded = false
    private let sources: [SourceStack.Source] = [
        .init(title: "Why the old trams still run", site: "The Lisbon Review", detail: "2 days ago"),
        .init(title: "Tram 28, stop by stop", site: "Tram Notes", detail: "Updated May"),
        .init(title: "How the funiculars climb", site: "Hill & Harbour"),
        .init(title: "A short history of the tram", site: "City Rails Journal", detail: "2019")
    ]

    var body: some View {
        LAStage(alignment: .center) {
            SourceStack(sources, isExpanded: $expanded, alignment: .center) { _ in }
                .padding(20)
        }
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(expanded ? 2.6 : 1.2))
                expanded.toggle()
            }
        }
    }
}

// MARK: - orbs scenes

private struct AssistantOrbLoop: View {
    var body: some View {
        VStack(spacing: 24) {
            AssistantOrb(size: 180, palette: .siri)
            Text("Thinking")
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(.secondary)
        }
    }
}

private struct ThoughtOrbLoop: View {
    /// Each step is a kind of work; the mark's colour follows it while the motion stays the same.
    private static let steps: [(String, ThoughtOrb.Palette)] = [
        ("Thinking", .siri), ("Searching sources", .searching), ("Reading the thread", .reading), ("Drafting a reply", .writing),
    ]
    @State private var index = 0

    var body: some View {
        VStack(spacing: 28) {
            ThoughtOrb(size: 120, palette: Self.steps[index].1)
            ThoughtOrb.Pill(Self.steps[index].0, palette: Self.steps[index].1, tint: .white)
        }
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.5))
                index = (index + 1) % Self.steps.count
            }
        }
    }
}

// MARK: - backgrounds-motion scenes (mirror each registry file's Example)

private func bmColor(_ hex: UInt32) -> Color {
    Color(uiColor: bmUIColor(hex))
}

private func bmColor(light: UInt32, dark: UInt32) -> Color {
    let l = bmUIColor(light), d = bmUIColor(dark)
    return Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ? d : l })
}

private func bmUIColor(_ hex: UInt32) -> UIColor {
    UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
}

/// A finger sweeps an arc (0–3 s), releases into the spring, then taps once for a ripple.
private struct TouchGridLoop: View {
    var body: some View {
        TimelineView(.animation) { context in
            let t = context.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 6)
            TouchGridScene(probe: t < 3 ? CGPoint(x: 90 + t / 3 * 220, y: 520 - sin(t / 3 * .pi) * 160) : (t >= 4.4 && t < 4.55 ? CGPoint(x: 200, y: 460) : nil))
        }
    }
}

/// The fabric, full bleed, with nothing on top.
private struct SilkScene: View {
    var body: some View {
        Silk(style: .tangerine, scale: 2.6)
            .ignoresSafeArea()
    }
}

/// The grid on the house ground, full bleed, with nothing on top.
private struct TouchGridScene: View {
    /// A programmatic finger for demos; nil leaves the grid to real touches.
    var probe: CGPoint? = nil

    var body: some View {
        ZStack {
            bmColor(light: 0xF3F2EE, dark: 0x121212)
            TouchGrid(spacing: 26, dotSize: 4, radius: 130, probe: probe)
        }
        .ignoresSafeArea()
    }
}

// MARK: - Everyday inputs, text and lists

/// A price filter with a header readout and an age range with chips, mirroring the web preview:
/// the price thumbs close in from both ends, then the age thumbs meet at the five-year gap and their chips merge.
private struct RangeSliderScene: View {
    @State private var price: ClosedRange<Double> = 120...480
    @State private var age: ClosedRange<Double> = 24...41

    var body: some View {
        VStack(alignment: .leading, spacing: 40) {
            RangeSlider(value: $price, in: 0...1000, step: 10, readout: .header, lowerLabel: "Minimum price", upperLabel: "Maximum price", format: .currency(code: "USD").precision(.fractionLength(0)))
            RangeSlider(value: $age, in: 18...80, step: 1, minimumDistance: 5, lowerLabel: "Youngest age", upperLabel: "Oldest age", style: .init(fill: bmColor(light: 0x00C4A7, dark: 0x00C4A7))) { "\(Int($0))" }
        }
        .padding(.horizontal, 30)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
        .task {
            let glide = Animation.smooth(duration: 0.18)
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.5))
                for lo in [170.0, 220, 260] { try? await Task.sleep(for: .seconds(0.18)); withAnimation(glide) { price = lo...price.upperBound } }
                try? await Task.sleep(for: .seconds(0.7))
                for hi in [420.0, 370, 340] { try? await Task.sleep(for: .seconds(0.18)); withAnimation(glide) { price = price.lowerBound...hi } }
                try? await Task.sleep(for: .seconds(0.8))
                for lo in [28.0, 32, 36] { try? await Task.sleep(for: .seconds(0.17)); withAnimation(glide) { age = lo...age.upperBound } }
                try? await Task.sleep(for: .seconds(1.0))
                for hi in [47.0, 54] { try? await Task.sleep(for: .seconds(0.17)); withAnimation(glide) { age = age.lowerBound...hi } }
                try? await Task.sleep(for: .seconds(1.2))
                withAnimation(.smooth(duration: 0.5)) { price = 120...480; age = 24...41 }
            }
        }
    }
}

// MARK: - DateRangePicker scene

/// Mirrors the web preview: a start, an end with the band sweeping across rows, then a range reset, on a loop.
/// Paging is driven by the user in the real piece (it owns its page state), so the scene loops the selection only.
private struct DateRangePickerScene: View {
    @State private var stay: ClosedRange<Date>?
    private let calendar = Calendar.current

    private func day(_ offset: Int) -> Date {
        calendar.startOfDay(for: calendar.date(byAdding: .day, value: offset, to: calendar.startOfDay(for: .now)) ?? .now)
    }

    var body: some View {
        let soldOut: Set<Date> = [day(16), day(17)]
        DateRangePicker(
            selection: $stay,
            in: day(0)...(calendar.date(byAdding: .month, value: 11, to: day(0)) ?? day(0)),
            isDateDisabled: { soldOut.contains(calendar.startOfDay(for: $0)) },
            maximumLength: 14,
            counting: .nights
        )
        .padding(.horizontal, 20)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
        .task {
            // The picker reads outside writes as a fresh selection, which is how the loop replays the start, end and sweep.
            while !Task.isCancelled {
                stay = day(1)...day(4)
                try? await Task.sleep(for: .seconds(1.8))
                stay = nil
                try? await Task.sleep(for: .seconds(0.8))
                stay = day(3)...day(12)
                try? await Task.sleep(for: .seconds(2.4))
            }
        }
    }
}

/// The field alone on the house ground: a suggestion is picked, a token is typed and committed, the chips
/// wrap to a second line, then the last chip is removed. Mirrors the web preview.
private struct TokenFieldScene: View {
    private static let base = ["Swift", "SwiftUI", "Figma"]
    @State private var skills = TokenFieldScene.base

    var body: some View {
        TokenField(
            "Add skills",
            tokens: $skills,
            suggestions: ["Swift", "SwiftData", "SwiftUI", "Combine", "Core Data", "CloudKit", "Figma", "Framer", "Metal", "Accessibility"]
        )
        .padding(.horizontal, 30)
        .frame(maxWidth: 420)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
        .task {
            // The binding is driven from outside, so chips animate in and out exactly as when typed.
            while !Task.isCancelled {
                skills = Self.base
                try? await Task.sleep(for: .seconds(1.4))
                for token in ["Combine", "Metal", "Accessibility"] {
                    skills.append(token)
                    try? await Task.sleep(for: .seconds(1.1))
                }
                try? await Task.sleep(for: .seconds(1.2))
                skills.removeLast()
                try? await Task.sleep(for: .seconds(1.6))
            }
        }
    }
}

/// The hero amount alone: it fills digit by digit with grouping appearing, a quick amount lands, then it goes over the limit.
private struct AmountFieldScene: View {
    @State private var amount: Decimal = 0
    var body: some View {
        AmountField("Send", value: $amount, currencyCode: "USD", limit: 2500)
            .environment(\.locale, Locale(identifier: "en_US"))
            .padding(.horizontal, 30)
            .frame(maxWidth: 420)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
            .task {
                // Driven through the binding, which the field renders in its resting form ("$1,250.50").
                let script: [(Decimal, Int)] = [(0, 900), (1, 330), (12, 330), (125, 330), (1250, 330), (1250.5, 1600), (50, 1100), (5000, 1800)]
                while !Task.isCancelled {
                    for (value, ms) in script {
                        guard !Task.isCancelled else { return }
                        amount = value
                        try? await Task.sleep(for: .milliseconds(ms))
                    }
                }
            }
    }
}

/// The field alone: Email fills in and turns invalid, the Bio counter ticks, then the email is fixed and lands the check.
/// Drives the bound text and `formFieldRevealsErrors`, since the catalog cannot move keyboard focus by itself.
private struct FormFieldScene: View {
    @State private var email = ""
    @State private var bio = ""
    @State private var reveal = false

    var body: some View {
        VStack(spacing: 16) {
            FormField("Email", text: $email, prompt: "you@example.com", help: "We send a sign-in link here.", leading: Image(systemName: "envelope"), validate: Self.check, keyboardType: .emailAddress)
            FormField("Bio", text: $bio, prompt: "A line or two about you", limit: 160, axis: .vertical)
        }
        .formFieldRevealsErrors(reveal)
        .padding(.horizontal, 30)
        .frame(maxWidth: 420)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
        .task {
            let broken = "maya@studio"
            let fixed = "maya@studio.com"
            let about = "Type designer in Lisbon. Tea, trains, kerning."
            while !Task.isCancelled {
                email = ""; bio = ""; reveal = false
                try? await Task.sleep(for: .milliseconds(1200))
                for index in broken.indices {
                    guard !Task.isCancelled else { return }
                    email = String(broken[...index])
                    try? await Task.sleep(for: .milliseconds(120))
                }
                try? await Task.sleep(for: .milliseconds(600))
                reveal = true
                try? await Task.sleep(for: .milliseconds(900))
                for index in about.indices where about.distance(from: about.startIndex, to: index) % 3 == 2 || index == about.index(before: about.endIndex) {
                    guard !Task.isCancelled else { return }
                    bio = String(about[...index])
                    try? await Task.sleep(for: .milliseconds(110))
                }
                try? await Task.sleep(for: .milliseconds(1000))
                for index in fixed.indices.dropFirst(broken.count) {
                    guard !Task.isCancelled else { return }
                    email = String(fixed[...index])
                    try? await Task.sleep(for: .milliseconds(150))
                }
                try? await Task.sleep(for: .milliseconds(2600))
            }
        }
    }

    private static func check(_ email: String) -> String? {
        let parts = email.split(separator: "@", omittingEmptySubsequences: false)
        guard parts.count == 2, !parts[0].isEmpty, parts[1].contains("."), (parts[1].split(separator: ".").last?.count ?? 0) >= 2 else {
            return "That doesn't look like an email"
        }
        return nil
    }
}

/// The component alone: a review clamped to three lines with its fade and "more", expanding to full height,
/// showing "less", then collapsing back. Mirrors components/previews/expandable-text.tsx.
private struct ExpandableTextScene: View {
    @State private var expanded = false

    private let review = "I have tried every planning app on the store and this is the first one I have kept past a month. The weekly view fits on one screen, the widgets actually update, and adding a task from the lock screen takes two taps. Sync between my phone and iPad has been instant, even on hotel Wi-Fi. My only wish is a darker theme for the calendar grid, but that is a small thing next to how calm the whole app feels."

    var body: some View {
        ZStack {
            bmColor(light: 0xF3F2EE, dark: 0x121212).ignoresSafeArea()
            ExpandableText(review, isExpanded: $expanded)
                .font(.body)
                .foregroundStyle(bmColor(light: 0x141414, dark: 0xF4F3EF))
                .padding(.horizontal, 30)
        }
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .milliseconds(2100))
                expanded = true
                try? await Task.sleep(for: .milliseconds(3000))
                expanded = false
            }
        }
    }
}

// MARK: - Paged List scene

/// The piece alone on the ground: skeleton, pages of two rows loading through the footer spinner, then on alternate
/// cycles either page 3 failing into the inline "Couldn't load more" chip or the list ending on "You're all caught up".
/// Pages are small so the footer stays on screen and the list keeps loading by itself.
private struct PagedListScene: View {
    @State private var cycle = 0

    var body: some View {
        PagedList(pageSize: 2) { [cycle] (page: Int) async throws -> [PagedListSceneItem] in
            try await Task.sleep(for: .milliseconds(page == 1 ? 1100 : 750))
            if page == 3 && cycle.isMultiple(of: 2) { throw URLError(.networkConnectionLost) }
            guard page <= 4 else { return [] }
            return (0..<2).map { PagedListSceneItem(id: (page - 1) * 2 + $0) }
        } row: { item in
            PagedListSceneRow(item: item)
        }
        .id(cycle)
        .scrollContentBackground(.hidden)
        .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(cycle.isMultiple(of: 2) ? 6 : 7.5))
                cycle += 1
            }
        }
    }
}

nonisolated private struct PagedListSceneItem: Identifiable, Sendable {
    let id: Int
    static let merchants = ["Juniper Coffee", "Riverside Books", "Northline Transit", "Maison Bakery", "Studio Nine", "Fieldhouse Gym", "Almanac Market", "Sprig Florist"]
    static let tiles: [UInt32] = [0xFFC21A, 0x2E8BFF, 0x00C4A7, 0xFF005C, 0xFF8A1F, 0xFF0000]
    var merchant: String { Self.merchants[id % Self.merchants.count] }
    var amount: Double { Double((id * 37) % 90) + 4.5 }
}

private struct PagedListSceneRow: View {
    let item: PagedListSceneItem

    var body: some View {
        HStack(spacing: 12) {
            Text(String(item.merchant.prefix(1)))
                .font(.headline)
                .foregroundStyle(bmColor(0x141414))
                .frame(width: 44, height: 44)
                .background(bmColor(PagedListSceneItem.tiles[item.id % PagedListSceneItem.tiles.count]), in: .rect(cornerRadius: 13, style: .continuous))
            VStack(alignment: .leading, spacing: 2) {
                Text(item.merchant)
                    .font(.body.weight(.semibold))
                    .foregroundStyle(bmColor(light: 0x141414, dark: 0xF4F3EF))
                Text("Receipt \(1040 + item.id)")
                    .font(.subheadline)
                    .foregroundStyle(bmColor(light: 0x5C5A56, dark: 0xA6A49F))
            }
            Spacer(minLength: 8)
            Text(item.amount, format: .currency(code: "USD"))
                .font(.body.weight(.semibold))
                .monospacedDigit()
                .foregroundStyle(bmColor(light: 0x141414, dark: 0xF4F3EF))
        }
        .padding(.vertical, 6)
        .listRowBackground(Color.clear)
        .listRowSeparator(.hidden)
    }
}

// MARK: - IndexScrubber

/// The rail beside a contacts list, nothing else. The scrub itself needs a finger (the block, the roll and the
/// ticks follow a real touch), so this scene is interactive rather than self-running: touch or drag the rail.
private struct IndexScrubberScene: View {
    private struct ContactGroup: Identifiable {
        let title: String
        let names: [String]
        var id: String { title }
    }

    private static let groups: [ContactGroup] = {
        let names = [
            "Aiko Tanaka", "Amara Okafor", "Anders Lind", "Beatriz Souza", "Bram de Vries", "Camille Roche", "Chen Wei",
            "Cora Whitfield", "Dalia Haddad", "Dmitri Volkov", "Elena Petrova", "Emeka Obi", "Farah Siddiqui", "Felix Brandt",
            "Grace Holloway", "Hana Kobayashi", "Hugo Marchetti", "Ines Castillo", "Isla Mackenzie", "Jonah Reyes", "Julia Novak",
            "Kofi Mensah", "Leila Farouk", "Liam Gallagher", "Lucia Ferraro", "Mateo Alvarez", "Maya Lindqvist", "Mira Sato",
            "Nadia Rahman", "Noor Aziz", "Oscar Bergman", "Priya Raman", "Rafael Duarte", "Rosa Delgado", "Sofia Esposito",
            "Soren Dahl", "Tariq Nasser", "Uma Iyer", "Vera Lindgren", "Wren Calloway", "Yusuf Demir", "4th Floor Reception",
        ]
        return Dictionary(grouping: names) { name -> String in
            let first = String(name.prefix(1))
            return first.first?.isLetter == true ? first : "#"
        }
        .map { ContactGroup(title: $0.key, names: $0.value.sorted()) }
        .sorted { ($0.title == "#" ? "~" : $0.title) < ($1.title == "#" ? "~" : $1.title) }
    }()

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 0, pinnedViews: .sectionHeaders) {
                    ForEach(Self.groups) { group in
                        Section {
                            ForEach(group.names, id: \.self) { name in
                                Text(name)
                                    .font(.body)
                                    .frame(maxWidth: .infinity, minHeight: 48, alignment: .leading)
                                    .padding(.leading, 24)
                            }
                        } header: {
                            Text(group.title)
                                .font(.subheadline.weight(.semibold))
                                .foregroundStyle(bmColor(light: 0x5C5A56, dark: 0xA6A49F))
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .padding(.horizontal, 24)
                                .padding(.vertical, 6)
                                .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
                        }
                    }
                }
            }
            .indexScrubber(Self.groups.map(\.title), proxy: proxy, index: .alphabet)
        }
        .foregroundStyle(bmColor(light: 0x141414, dark: 0xF4F3EF))
        .frame(maxWidth: 520)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
    }
}

// MARK: - DragSelectGrid

/// The component alone: a grid in selection mode. The selection is driven from outside through the
/// binding, the way a drag writes it: a range paints item by item from item 5, runs down a row,
/// shrinks back as the finger returns, then a single tap deselects one. Cells inset and badge exactly
/// as they do under a real drag; a finger on the grid paints and scrolls for real.
private struct DragSelectGridScene: View {
    private struct Shot: Identifiable {
        let id: Int
        let kind: Int
        let way: Int
        let duration: String?
    }

    private static let base: Set<Int> = [1, 2, 13]
    /// Seven prints a cycle against the columns, so no scene lines up with itself; the same library as the site.
    private static let shots: [Shot] = (0..<40).map { i in
        let order = [0, 4, 1, 2, 5, 3, 1]
        return Shot(id: i, kind: order[i % order.count], way: (i / order.count + i) % 3, duration: i % 7 == 3 ? String(format: "0:%02d", (12 + i) % 60) : nil)
    }

    @State private var selection = DragSelectGridScene.base
    @State private var isSelecting = true

    var body: some View {
        DragSelectGrid(Self.shots, selection: $selection, isSelecting: $isSelecting, minimumCellWidth: 84) { shot, _ in
            DragSelectScenePrint(kind: shot.kind, way: shot.way, duration: shot.duration)
        }
        .contentMargins(.horizontal, 14, for: .scrollContent)
        .contentMargins(.vertical, 14, for: .scrollContent)
        .frame(maxWidth: 460)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
        .task {
            // The same rule the grid applies under a finger: the starting snapshot with anchor...current painted.
            let base = Self.base
            func paint(to current: Int) -> Set<Int> {
                base.union(min(5, current)...max(5, current))
            }
            while !Task.isCancelled {
                selection = base
                try? await Task.sleep(for: .seconds(1.6))
                for current in [5, 6, 7, 11, 15, 14] {
                    selection = paint(to: current)
                    try? await Task.sleep(for: .milliseconds(current > 7 ? 320 : 170))
                }
                try? await Task.sleep(for: .seconds(0.6))
                for current in [10, 9] {
                    selection = paint(to: current)
                    try? await Task.sleep(for: .milliseconds(300))
                }
                try? await Task.sleep(for: .seconds(1.0))
                selection.remove(2)
                try? await Task.sleep(for: .seconds(1.8))
            }
        }
    }
}

/// A flat scene in the house blocks standing in for a photo: hills, a sunset, a portrait, a night sky, an arch or fields.
private struct DragSelectScenePrint: View {
    let kind: Int
    let way: Int
    let duration: String?

    private static func hex(_ value: UInt32) -> Color {
        Color(red: Double((value >> 16) & 0xFF) / 255, green: Double((value >> 8) & 0xFF) / 255, blue: Double(value & 0xFF) / 255)
    }
    private static let red = hex(0xFF0000), sky = hex(0x2E8BFF), butter = hex(0xFFC21A), sage = hex(0x00C4A7)
    private static let lilac = hex(0xFF005C), sand = hex(0xFF8A1F), ink = hex(0x141414), dusk = hex(0x262626)

    var body: some View {
        Canvas { context, size in
            let unit = max(size.width, size.height) / 100
            context.translateBy(x: (size.width - unit * 100) / 2, y: (size.height - unit * 100) / 2)
            context.scaleBy(x: unit, y: unit)
            func fill(_ path: Path, _ color: Color, _ opacity: Double = 1) { context.fill(path, with: .color(color.opacity(opacity))) }
            func circle(_ x: CGFloat, _ y: CGFloat, _ r: CGFloat) -> Path { Path(ellipseIn: CGRect(x: x - r, y: y - r, width: r * 2, height: r * 2)) }
            func oval(_ x: CGFloat, _ y: CGFloat, _ rx: CGFloat, _ ry: CGFloat) -> Path { Path(ellipseIn: CGRect(x: x - rx, y: y - ry, width: rx * 2, height: ry * 2)) }
            func band(_ y: CGFloat, _ rise: CGFloat) -> Path {
                Path {
                    $0.move(to: CGPoint(x: 0, y: y)); $0.addQuadCurve(to: CGPoint(x: 100, y: y), control: CGPoint(x: 50, y: y - rise))
                    $0.addLine(to: CGPoint(x: 100, y: 100)); $0.addLine(to: CGPoint(x: 0, y: 100)); $0.closeSubpath()
                }
            }
            let all = Path(CGRect(x: 0, y: 0, width: 100, height: 100))
            switch kind {
            case 0:
                let c = [[Self.sky, Self.butter, Self.sage, Self.lilac], [Self.sand, Self.red, Self.butter, Self.sage], [Self.lilac, Self.butter, Self.sky, Self.sand]][way]
                fill(all, c[0]); fill(circle(70, 32, 13), c[1]); fill(oval(82, 104, 64, 34), c[3]); fill(oval(22, 108, 70, 38), c[2])
            case 1:
                let c = [[Self.butter, Self.red, Self.sky], [Self.lilac, Self.butter, Self.sky], [Self.sand, Self.red, Self.lilac]][way]
                fill(all, c[0]); fill(circle(50, 62, 20), c[1]); fill(Path(CGRect(x: 0, y: 62, width: 100, height: 38)), c[2])
                fill(Path(roundedRect: CGRect(x: 38, y: 70, width: 24, height: 3), cornerRadius: 1.5), c[1], 0.7)
                fill(Path(roundedRect: CGRect(x: 44, y: 78, width: 12, height: 3), cornerRadius: 1.5), c[1], 0.5)
            case 2:
                let c = [[Self.lilac, Self.ink], [Self.sage, Self.dusk], [Self.butter, Self.ink]][way]
                fill(all, c[0]); fill(circle(50, 42, 15), c[1]); fill(oval(50, 106, 36, 34), c[1])
            case 3:
                fill(all, Self.dusk); fill(circle(66, 32, 12), Self.butter)
                for (x, y, r) in [(24.0, 22.0, 1.6), (38, 40, 1.2), (16, 46, 1)] { fill(circle(x, y, r), .white, 0.9) }
                fill(oval(30, 106, 72, 30), Self.hex(0x1C1C1C))
            case 4:
                let c = [[Self.sand, Self.sky], [Self.red, Self.butter], [Self.sage, Self.lilac]][way]
                fill(all, c[0]); fill(Path(CGRect(x: 30, y: 52, width: 40, height: 48)), c[1]); fill(circle(50, 52, 20), c[1]); fill(circle(58, 50, 6), c[0], 0.5)
            default:
                let c = [[Self.sky, Self.butter, Self.sage, Self.red], [Self.lilac, Self.sand, Self.butter, Self.sky], [Self.butter, Self.sage, Self.sky, Self.red]][way]
                fill(all, c[0]); fill(circle(74, 28, 9), c[3]); fill(band(52, 20), c[1]); fill(band(74, 24), c[2])
            }
        }
        .overlay(alignment: .bottomLeading) {
            if let duration {
                Text(duration)
                    .font(.caption.weight(.semibold))
                    .monospacedDigit()
                    .foregroundStyle(.white)
                    .padding(8)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(LinearGradient(colors: [.black.opacity(0.45), .clear], startPoint: .bottom, endPoint: .top))
            }
        }
    }
}

// MARK: - AttachmentTray

/// The tray alone: three photos, then two picks land as loading tiles, one fills its ring and settles,
/// the other fails once and retries, the tray reaches its limit, and both new tiles are removed.
private struct AttachmentTrayScene: View {
    @State private var attachments: [AttachmentTray.Attachment] = []

    var body: some View {
        AttachmentTray(attachments: $attachments, limit: 5)
            .contentMargins(.horizontal, 30, for: .scrollContent)
            .frame(maxWidth: 520)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(ATScenePhoto.ground)
            .task {
                // Driven through the binding, exactly as an app appends picks, retries and removes.
                while !Task.isCancelled {
                    attachments = (0..<3).map { .init(data: ATScenePhoto.data($0)) }
                    try? await Task.sleep(for: .seconds(1.6))
                    let flaky = ATScenePhoto.Flaky()
                    attachments.append(ATScenePhoto.download(3, seconds: 1.4))
                    attachments.append(.init { progress in
                        progress.totalUnitCount = 10
                        for step in 1...5 {
                            try await Task.sleep(for: .milliseconds(160))
                            progress.completedUnitCount = Int64(step)
                        }
                        if await flaky.failsOnce() { throw URLError(.networkConnectionLost) }
                        return ATScenePhoto.data(4)
                    })
                    try? await Task.sleep(for: .seconds(2.6))
                    if let last = attachments.indices.last { attachments[last].retry() }
                    try? await Task.sleep(for: .seconds(2.2))
                    attachments.removeLast()
                    try? await Task.sleep(for: .seconds(0.9))
                    attachments.removeLast()
                    try? await Task.sleep(for: .seconds(1.2))
                }
            }
    }
}

/// Flat drawn scenes standing in for photos (the same ones the web preview draws).
private enum ATScenePhoto {
    static let ground = Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 0.071, green: 0.071, blue: 0.071, alpha: 1) : UIColor(red: 0.953, green: 0.949, blue: 0.933, alpha: 1) })
    nonisolated static let scenes: [(UInt32, UInt32, UInt32)] = [
        (0x2E8BFF, 0xFFC21A, 0x00C4A7), (0xFF8A1F, 0xFF0000, 0xFF005C), (0x00C4A7, 0xF4F3EF, 0x2E8BFF), (0xFF005C, 0xFFC21A, 0x2E8BFF), (0xFFC21A, 0xF4F3EF, 0xFF8A1F),
    ]

    actor Flaky {
        private var failed = false
        func failsOnce() -> Bool {
            defer { failed = true }
            return !failed
        }
    }

    static func download(_ index: Int, seconds: Double) -> AttachmentTray.Attachment {
        .init { progress in
            progress.totalUnitCount = 10
            for step in 1...10 {
                try await Task.sleep(for: .seconds(seconds / 10))
                progress.completedUnitCount = Int64(step)
            }
            return data(index)
        }
    }

    nonisolated static func data(_ index: Int) -> Data {
        let (sky, sun, land) = scenes[index % scenes.count]
        let size = CGSize(width: 1200, height: 900)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        let image = UIGraphicsImageRenderer(size: size, format: format).image { context in
            func fill(_ hex: UInt32) { UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1).setFill() }
            fill(sky); context.fill(CGRect(origin: .zero, size: size))
            fill(sun); UIBezierPath(ovalIn: CGRect(x: 480, y: 160, width: 260, height: 260)).fill()
            fill(land)
            let hill = UIBezierPath()
            hill.move(to: CGPoint(x: 0, y: 640))
            hill.addQuadCurve(to: CGPoint(x: 1200, y: 560), controlPoint: CGPoint(x: 520, y: 420))
            hill.addLine(to: CGPoint(x: 1200, y: 900))
            hill.addLine(to: CGPoint(x: 0, y: 900))
            hill.fill()
        }
        return image.jpegData(compressionQuality: 0.9) ?? Data()
    }
}

// MARK: - FollowScroll

/// The thread alone on the house ground, mirroring components/previews/follow-scroll.tsx: a reply arrives and scrolls
/// in, the reader scrolls up, three replies land below without moving anything and count into the "3 new" pill, then
/// the pill's jump brings the thread back to the latest. Loops by replacing the thread, which starts again at the bottom.
private struct FollowScrollScene: View {
    private static let lines = ["Boarding in ten, gate 32", "Grabbed you a flat white", "Seats 14A and 14B", "They moved us to gate 35", "Running, save my spot", "Made it. Window or aisle?", "Window please", "Landing at 6:40 local", "Taxi or train?", "Train, it's faster at rush hour", "Dinner at Tasca do Rio at 8?", "Booked for four, under Maya"]
    private static let replies = ["Just parked, coming up", "Table by the window", "Order the clams for me", "Five minutes away"]
    private static let base = (0..<24).map { FollowScrollSceneMessage(id: $0, text: lines[$0 % lines.count], isMine: $0 % 3 == 1) }

    @State private var messages = FollowScrollScene.base
    @State private var following = true
    @State private var cycle = 0

    var body: some View {
        ScrollViewReader { proxy in
            FollowScroll(messages, isFollowing: $following) { message in
                Text(message.text)
                    .font(.body)
                    .foregroundStyle(message.isMine ? bmColor(0x141414) : bmColor(light: 0x141414, dark: 0xF4F3EF))
                    .padding(.horizontal, 14)
                    .padding(.vertical, 10)
                    .background(message.isMine ? bmColor(0xFF0000) : bmColor(light: 0xFFFFFF, dark: 0x262626), in: .rect(cornerRadius: 18, style: .continuous))
                    .frame(maxWidth: .infinity, alignment: message.isMine ? .trailing : .leading)
                    .id(message.id)
            }
            .frame(maxWidth: 420)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
            .task {
                while !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(1.5))
                    append(0)
                    try? await Task.sleep(for: .seconds(1.3))
                    // The reader scrolls up to read.
                    withAnimation(.smooth(duration: 0.6)) { proxy.scrollTo(messages[messages.count - 7].id, anchor: .bottom) }
                    try? await Task.sleep(for: .seconds(1.1))
                    for k in 1...3 {
                        append(k)
                        try? await Task.sleep(for: .milliseconds(k == 3 ? 1600 : 800))
                    }
                    // What tapping the pill does.
                    following = true
                    try? await Task.sleep(for: .seconds(2.2))
                    guard !Task.isCancelled else { return }
                    cycle += 1
                    messages = Self.base.map { FollowScrollSceneMessage(id: $0.id + cycle * 1000, text: $0.text, isMine: $0.isMine) }
                }
            }
        }
    }

    private func append(_ k: Int) {
        let id = (messages.last?.id ?? 0) + 1
        messages.append(FollowScrollSceneMessage(id: id, text: Self.replies[k % Self.replies.count], isMine: false))
    }
}

private struct FollowScrollSceneMessage: Identifiable {
    let id: Int
    let text: String
    let isMine: Bool
}

// MARK: - AddressField

/// The field alone: a query typed letter by letter, four suggestions with the match in bold, then the resolved address.
private struct AddressFieldScene: View {
    @State private var query = ""
    @State private var address: AddressField.Address?

    private static let resolved = AddressField.Address(
        street: "48 Juniper Lane", city: "Bellmont", state: "OR", postalCode: "97321",
        country: "United States", isoCountryCode: "US",
        coordinate: CLLocationCoordinate2D(latitude: 44.61, longitude: -123.12)
    )

    // Computed, so it also builds in an app that defaults to MainActor isolation, where a stored
    // initializer whose closures read `resolved` cannot be both main actor-isolated and nonisolated.
    private static var source: AddressField.Source { AddressField.Source(
        suggest: { query in
            try await Task.sleep(for: .milliseconds(350))
            let all = [
                AddressField.Suggestion(title: "48 Juniper Lane", subtitle: "Bellmont, OR, United States"),
                AddressField.Suggestion(title: "48 Juniper Court", subtitle: "Ashford, WA, United States"),
                AddressField.Suggestion(title: "480 Juniper Avenue", subtitle: "Bellmont, OR, United States"),
                AddressField.Suggestion(title: "48 Juniper Row", subtitle: "Harlow, ON, Canada"),
            ]
            return all.filter { $0.title.localizedStandardContains(query) }
        },
        resolve: { _ in
            try await Task.sleep(for: .milliseconds(700))
            return AddressFieldScene.resolved
        }
    ) }

    var body: some View {
        AddressField("Delivery address", text: $query, address: $address, source: Self.source)
            .padding(.horizontal, 30)
            .frame(maxWidth: 440)
            // Pinned from the top so the field stays put while the list opens and closes under it.
            .padding(.top, 140)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
            .task {
                while !Task.isCancelled {
                    address = nil
                    query = ""
                    try? await Task.sleep(for: .seconds(1.4))
                    for character in "48 Juni" {
                        guard !Task.isCancelled else { return }
                        query.append(character)
                        try? await Task.sleep(for: .milliseconds(170))
                    }
                    try? await Task.sleep(for: .seconds(2.2))
                    // Setting the address from outside is what a pick ends in: the field shows the street and locality.
                    address = Self.resolved
                    try? await Task.sleep(for: .seconds(2.6))
                }
            }
    }
}

// MARK: - PictureHeadline

/// The headline alone on the house ground: words rise and three built-in scenes open between them,
/// keep drifting, and the reveal replays. Mirrors the web preview.
private struct PictureHeadlineScene: View {
    @State private var replay = 0

    var body: some View {
        PictureHeadline(
            ["Slow", .art(.sun, label: "a sunrise"), "mornings, long", .art(.waves, label: "the sea"), "walks and", .art(.hills, width: 1.8, label: "hills"), "early", .art(.moon, label: "the moon"), "nights."],
            alignment: .center,
            trigger: replay
        )
        .font(.system(size: 40, weight: .semibold))
        .tracking(-1.2)
        .foregroundStyle(bmColor(light: 0x141414, dark: 0xF4F3EF))
        .padding(.horizontal, 24)
        .frame(maxWidth: 400)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(5.5))
                replay += 1
            }
        }
    }
}

// MARK: - SignaturePad

/// The pad alone: it rests with its hint, then "SwiftPieces" is signed through the binding with real handwriting
/// timing (so the ink thins on quick sweeps and runs full in slow turns), Undo fades the flourish, it is
/// drawn again, and Clear wipes the pad.
private struct SignaturePadScene: View {
    @State private var signature = SignaturePad.Signature()

    var body: some View {
        SignaturePad(signature: $signature)
            .padding(.horizontal, 24)
            .frame(maxWidth: 440)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
            .task {
                let strokes = SignaturePadScript.sampled
                while !Task.isCancelled {
                    signature = SignaturePad.Signature()
                    try? await Task.sleep(for: .seconds(1.1))
                    signature.canvasSize = SignaturePadScript.canvas
                    for stroke in strokes {
                        await play(stroke)
                        try? await Task.sleep(for: .milliseconds(170))
                    }
                    try? await Task.sleep(for: .seconds(1.3))
                    withAnimation(.easeOut(duration: 0.22)) { _ = signature.strokes.popLast() }
                    try? await Task.sleep(for: .milliseconds(800))
                    await play(strokes[strokes.count - 1])
                    try? await Task.sleep(for: .seconds(1.5))
                    withAnimation(.easeOut(duration: 0.3)) { signature.strokes = [] }
                    try? await Task.sleep(for: .seconds(1.3))
                }
            }
    }

    /// Appends one stroke's samples through the binding as their timestamps come due, like live touches.
    private func play(_ points: [SignaturePad.Signature.Point]) async {
        let clock = ContinuousClock()
        let start = clock.now
        signature.strokes.append(SignaturePad.Signature.Stroke(points: [points[0]]))
        let index = signature.strokes.count - 1
        var shown = 1
        while shown < points.count, !Task.isCancelled {
            let elapsed = (clock.now - start) / .seconds(1)
            let due = points[shown...].prefix { $0.time <= elapsed }.count
            if due > 0, index < signature.strokes.count {
                signature.strokes[index].points.append(contentsOf: points[shown..<(shown + due)])
                shown += due
            }
            try? await Task.sleep(for: .milliseconds(16))
        }
    }
}

/// Synthesized handwriting for the scene: pass-through points (Catmull-Rom) of "SwiftPieces", its dots, t cross
/// and a flourish, with a speed profile after the two-thirds power law (slow in tight turns, fast on sweeps),
/// sampled at 120 Hz like touch input.
private enum SignaturePadScript {
    static let canvas = CGSize(width: 360, height: 200)

    /// Pass-through points in a 360 x 150 box, placed on the 360 x 200 pad.
    private static let raw: [[(CGFloat, CGFloat)]] = [
        [(53.6, 50), (45.8, 40), (33, 44), (28.3, 56), (35.7, 68), (45, 80), (45.5, 96), (34.4, 110), (19.6, 114),
         (11.3, 106)],
        [(51.7, 86), (54.6, 100), (56, 112), (64.6, 100), (70.2, 93), (71.8, 104), (74, 112), (83.1, 98), (89.7, 86),
         (93.5, 96), (94.4, 110), (100, 112), (108.6, 100), (113.7, 86), (110.9, 108), (116, 112), (124.6, 100), (139.2, 70),
         (151, 44), (156.7, 36), (159, 44), (147.9, 76), (136, 112), (126.3, 138), (120.1, 148), (117.8, 140), (128.2, 120),
         (140.4, 110), (147.3, 106), (153.5, 96), (164.1, 66), (156.6, 100), (158, 112), (166.9, 108), (175.1, 98)],
        [(116.4, 74)],
        [(148.6, 82), (175, 80)],
        [(211, 44), (201.5, 78), (189.6, 114)],
        [(205.6, 50), (221.8, 40), (237, 44), (237.9, 58), (223.2, 70), (204.4, 74)],
        [(206.9, 108), (217.1, 98), (225.7, 86), (221.3, 106), (226, 112), (234.9, 108), (244.2, 102), (254, 94), (255.3, 88),
         (249.7, 86), (240, 94), (237.3, 106), (244, 112), (256.4, 110), (263.8, 104)],
        [(283.6, 91), (277.9, 85), (269.1, 89), (262.9, 99), (263.7, 109), (272, 112), (282.4, 110), (291.8, 104), (301.5, 96),
         (303.3, 88), (297.7, 86), (290, 94), (288.9, 108), (296, 112), (306.9, 108), (315.5, 96), (323.7, 86), (324.1, 98),
         (323.1, 107), (314.8, 113), (305.2, 111)],
        [(229.4, 74)],
        [(20, 134), (90, 140), (180, 138), (260, 132), (316, 124), (346, 116)],
    ]

    static let sampled: [[SignaturePad.Signature.Point]] = raw.map { stroke in
        sample(stroke.map { CGPoint(x: $0.0 * 0.9 + 36, y: $0.1 * 0.9 + 56) })
    }

    private static func sample(_ p: [CGPoint]) -> [SignaturePad.Signature.Point] {
        if p.count == 1 { return [.init(x: p[0].x, y: p[0].y, time: 0)] }
        var dense: [CGPoint] = []
        for i in 0..<(p.count - 1) {
            let p0 = p[max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[min(p.count - 1, i + 2)]
            let b1 = CGPoint(x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6)
            let b2 = CGPoint(x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6)
            for j in (i == 0 ? 0 : 1)...24 {
                let t = CGFloat(j) / 24, u = 1 - t
                dense.append(CGPoint(
                    x: u * u * u * p1.x + 3 * u * u * t * b1.x + 3 * u * t * t * b2.x + t * t * t * p2.x,
                    y: u * u * u * p1.y + 3 * u * u * t * b1.y + 3 * u * t * t * b2.y + t * t * t * p2.y))
            }
        }
        let m = dense.count
        var kappa = [CGFloat](repeating: 0, count: m)
        for i in 1..<(m - 1) {
            let a = dense[i - 1], b = dense[i], c = dense[i + 1]
            var d = atan2(c.y - b.y, c.x - b.x) - atan2(b.y - a.y, b.x - a.x)
            while d > .pi { d -= 2 * .pi }
            while d < -.pi { d += 2 * .pi }
            kappa[i] = abs(d) / max((hypot(b.x - a.x, b.y - a.y) + hypot(c.x - b.x, c.y - b.y)) / 2, 0.001)
        }
        var length: [CGFloat] = [0]
        for i in 1..<m { length.append(length[i - 1] + hypot(dense[i].x - dense[i - 1].x, dense[i].y - dense[i - 1].y)) }
        let total = length[m - 1]
        var time: [Double] = [0]
        for i in 1..<m {
            let window = max(0, i - 4)...min(m - 1, i + 4)
            let curvature = window.map { kappa[$0] }.reduce(0, +) / CGFloat(window.count)
            var speed = min(2400, max(110, 300 * pow(curvature + 0.0001, -1.0 / 3)))
            speed *= 0.35 + 0.65 * min(1, length[i] / 18)
            if total - length[i] < 30 { speed *= 1 + (1 - (total - length[i]) / 30) * 0.9 }
            time.append(time[i - 1] + Double((length[i] - length[i - 1]) / speed))
        }
        var out: [SignaturePad.Signature.Point] = []
        var j = 0
        var t = 0.0
        while t <= time[m - 1] {
            while j < m - 2 && time[j + 1] < t { j += 1 }
            let f = CGFloat(min(1, max(0, (t - time[j]) / max(1e-6, time[j + 1] - time[j]))))
            out.append(.init(x: dense[j].x + (dense[j + 1].x - dense[j].x) * f, y: dense[j].y + (dense[j + 1].y - dense[j].y) * f, time: t))
            t += 1.0 / 120
        }
        out.append(.init(x: dense[m - 1].x, y: dense[m - 1].y, time: time[m - 1]))
        return out
    }
}

// MARK: - LinkPreview

/// The cards alone on the house ground: a large card and a compact one hold their size as skeletons, then the
/// image settles in and the text fades up, hold, and go round again. Mirrors the web preview.
private struct LinkPreviewScene: View {
    @State private var loaded = false
    @State private var round = 0

    /// An unroutable address keeps the fetch pending, so the skeleton shows exactly as it does on a slow network.
    private static let pending = URL(string: "https://10.255.255.1/loading")!
    private static let article = URL(string: "https://fieldnotes.travel/lisbon-tram-28")!
    private static let note = URL(string: "https://slowdesk.co/notes/quiet-mornings")!

    var body: some View {
        VStack(spacing: 14) {
            LinkPreview(
                url: loaded ? Self.article : Self.pending,
                layout: .large,
                metadata: loaded ? .init(title: "Twelve stops on the old tram line through Lisbon", image: LinkPreviewSceneArt.cover) : nil,
                timeout: 60
            )
            LinkPreview(
                url: loaded ? Self.note : Self.pending,
                metadata: loaded ? .init(title: "Quiet mornings: a note-taking routine that sticks") : nil,
                timeout: 60
            )
        }
        .id(round)
        .padding(.horizontal, 30)
        .frame(maxWidth: 420)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.8))
                withAnimation(.spring(duration: 0.45, bounce: 0.12)) { loaded = true }
                try? await Task.sleep(for: .seconds(3.6))
                loaded = false
                round += 1
            }
        }
    }
}

/// Sample cover art drawn in code: a red tram under its wire, in front of Lisbon rooftops.
@MainActor
private enum LinkPreviewSceneArt {
    static let cover: Image? = {
        let art = Canvas { context, _ in
            let butter = Color(red: 1, green: 0.761, blue: 0.102), lilac = Color(red: 1, green: 0, blue: 0.361)
            let red = Color(red: 1, green: 0, blue: 0), ink = Color(red: 0.078, green: 0.078, blue: 0.078)
            func rect(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, _ r: CGFloat = 0) -> Path {
                Path(roundedRect: CGRect(x: x, y: y, width: w, height: h), cornerRadius: r, style: .continuous)
            }
            func house(_ x: CGFloat, _ top: CGFloat, _ eave: CGFloat, _ w: CGFloat) -> Path {
                Path { p in p.move(to: CGPoint(x: x, y: eave)); p.addLine(to: CGPoint(x: x + w / 2, y: top)); p.addLine(to: CGPoint(x: x + w, y: eave)); p.addLine(to: CGPoint(x: x + w, y: 300)); p.addLine(to: CGPoint(x: x, y: 300)); p.closeSubpath() }
            }
            context.fill(rect(0, 0, 573, 300), with: .color(butter))
            for p in [house(0, 112, 140, 70), rect(78, 116, 64, 184), house(384, 100, 128, 70), rect(462, 104, 60, 196), house(530, 128, 146, 43)] {
                context.fill(p, with: .color(lilac))
            }
            context.stroke(Path { p in p.move(to: CGPoint(x: 0, y: 46)); p.addLine(to: CGPoint(x: 573, y: 36)) }, with: .color(ink), lineWidth: 3)
            context.stroke(Path { p in
                p.move(to: CGPoint(x: 262, y: 118)); p.addLine(to: CGPoint(x: 292, y: 80)); p.addLine(to: CGPoint(x: 270, y: 44))
                p.move(to: CGPoint(x: 322, y: 118)); p.addLine(to: CGPoint(x: 292, y: 80))
                p.move(to: CGPoint(x: 254, y: 42)); p.addLine(to: CGPoint(x: 288, y: 42))
            }, with: .color(ink), style: StrokeStyle(lineWidth: 4, lineCap: .round, lineJoin: .round))
            context.fill(rect(170, 114, 230, 22, 8), with: .color(red))
            context.fill(rect(150, 130, 270, 116, 20), with: .color(red))
            context.fill(UnevenRoundedRectangle(bottomLeadingRadius: 20, bottomTrailingRadius: 20, style: .continuous).path(in: CGRect(x: 150, y: 222, width: 270, height: 24)), with: .color(ink.opacity(0.16)))
            for x in [168, 218, 268, 318] as [CGFloat] { context.fill(rect(x, 148, 40, 42, 7), with: .color(butter)) }
            context.fill(rect(370, 148, 34, 84, 7), with: .color(butter))
            context.fill(rect(0, 256, 573, 44), with: .color(ink))
            context.stroke(Path { p in p.move(to: CGPoint(x: 0, y: 272)); p.addLine(to: CGPoint(x: 573, y: 272)) }, with: .color(butter.opacity(0.5)), lineWidth: 3)
            for x in [200, 244, 326, 370] as [CGFloat] { context.fill(Path(ellipseIn: CGRect(x: x - 13, y: 235, width: 26, height: 26)), with: .color(ink)) }
        }
        .frame(width: 573, height: 300)
        .clipped()
        let renderer = ImageRenderer(content: art)
        renderer.scale = 2
        return renderer.uiImage.map { Image(uiImage: $0) }
    }()
}

// MARK: - PhotoCropper

/// The cropper alone, driven through its framing binding exactly as an app restores or adjusts a crop: it rests on
/// the square frame, zooms in on the tram, glides along the track and back onto it, morphs to 4:5, turns a quarter, then settles back
/// to the square. Mirrors the web preview's storyboard (the web adds the fingers, the grid and Choose).
private struct PhotoCropperScene: View {
    @State private var framing = PhotoCropper.Framing(aspect: .square)

    var body: some View {
        PhotoCropper(image: PhotoCropperScenePhoto.photo, framing: $framing, onCancel: {}) { _ in }
            .frame(maxWidth: 520)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(PhotoCropperScenePhoto.ground)
            .task {
                while !Task.isCancelled {
                    framing = PhotoCropper.Framing(aspect: .square)
                    try? await Task.sleep(for: .seconds(1.4))
                    // Zoom in on the tram, as a pinch about it would.
                    withAnimation(.spring(duration: 0.9, bounce: 0)) { framing.zoom = 1.9; framing.center = CGPoint(x: 0.5, y: 0.66) }
                    try? await Task.sleep(for: .seconds(1.3))
                    // Along the track towards the left edge, and back a little.
                    withAnimation(.spring(duration: 0.8, bounce: 0)) { framing.center = CGPoint(x: 0.28, y: 0.66) }
                    try? await Task.sleep(for: .seconds(1.0))
                    withAnimation(.spring(duration: 0.6, bounce: 0)) { framing.center = CGPoint(x: 0.47, y: 0.68) }
                    try? await Task.sleep(for: .seconds(1.0))
                    // The 4:5 chip: the frame morphs and the photo keeps the tram in frame.
                    withAnimation(.spring(duration: 0.46, bounce: 0)) { framing.aspect = .portrait }
                    try? await Task.sleep(for: .seconds(1.3))
                    // Rotate left.
                    withAnimation(.spring(duration: 0.5, bounce: 0)) { framing.quarterTurns = 1 }
                    try? await Task.sleep(for: .seconds(1.5))
                    // Back to rest: upright (the short way round), square, filling the frame.
                    withAnimation(.spring(duration: 0.6, bounce: 0)) { framing = PhotoCropper.Framing(aspect: .square) }
                    try? await Task.sleep(for: .seconds(1.2))
                }
            }
    }
}

/// The same photo the piece's own preview and the web preview draw: a sky, the sun, clouds, layered hills, cypresses
/// and a red tram under its wire, 2400 by 1800 pixels.
private enum PhotoCropperScenePhoto {
    static let ground = Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 0.071, green: 0.071, blue: 0.071, alpha: 1) : UIColor(red: 0.953, green: 0.949, blue: 0.933, alpha: 1) })
    static let photo: UIImage = draw(scale: 1.5)

    static func draw(scale: CGFloat) -> UIImage {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        return UIGraphicsImageRenderer(size: CGSize(width: 1600 * scale, height: 1200 * scale), format: format).image { context in
            context.cgContext.scaleBy(x: scale, y: scale)
            func paint(_ hex: UInt32) -> UIColor {
                UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
            }
            func fill(_ hex: UInt32, _ path: UIBezierPath) {
                paint(hex).setFill()
                path.fill()
            }
            func oval(_ x: CGFloat, _ y: CGFloat, _ rx: CGFloat, _ ry: CGFloat) -> UIBezierPath {
                UIBezierPath(ovalIn: CGRect(x: x - rx, y: y - ry, width: rx * 2, height: ry * 2))
            }
            func box(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, _ r: CGFloat) -> UIBezierPath {
                UIBezierPath(roundedRect: CGRect(x: x, y: y, width: w, height: h), cornerRadius: r)
            }
            func land(_ start: CGPoint, _ curves: [(CGPoint, CGPoint, CGPoint)]) -> UIBezierPath {
                let path = UIBezierPath()
                path.move(to: start)
                for (c1, c2, end) in curves { path.addCurve(to: end, controlPoint1: c1, controlPoint2: c2) }
                path.addLine(to: CGPoint(x: 1600, y: 1200))
                path.addLine(to: CGPoint(x: 0, y: 1200))
                path.close()
                return path
            }
            let ink: UInt32 = 0x141414, paper: UInt32 = 0xF4F3EF
            fill(0x2E8BFF, UIBezierPath(rect: CGRect(x: 0, y: 0, width: 1600, height: 1200)))
            fill(0xFFC21A, oval(1215, 285, 105, 105))
            for cloud in [box(262, 300, 268, 56, 28), oval(352, 300, 50, 50), oval(436, 286, 62, 62), box(930, 212, 176, 38, 19), oval(990, 212, 32, 32), oval(1046, 204, 40, 40)] {
                fill(paper, cloud)
            }
            fill(0xFF005C, land(CGPoint(x: 0, y: 690), [
                (CGPoint(x: 180, y: 560), CGPoint(x: 380, y: 560), CGPoint(x: 560, y: 650)),
                (CGPoint(x: 720, y: 730), CGPoint(x: 860, y: 560), CGPoint(x: 1060, y: 590)),
                (CGPoint(x: 1260, y: 620), CGPoint(x: 1380, y: 540), CGPoint(x: 1600, y: 600)),
            ]))
            fill(0x00C4A7, land(CGPoint(x: 0, y: 840), [
                (CGPoint(x: 260, y: 720), CGPoint(x: 520, y: 760), CGPoint(x: 760, y: 820)),
                (CGPoint(x: 1000, y: 880), CGPoint(x: 1260, y: 760), CGPoint(x: 1600, y: 790)),
            ]))
            for tree in [oval(196, 770, 16, 48), oval(236, 784, 12, 36), oval(1372, 752, 15, 46), oval(1408, 766, 11, 32)] {
                fill(ink, tree)
            }
            fill(0xFF8A1F, land(CGPoint(x: 0, y: 980), [
                (CGPoint(x: 400, y: 900), CGPoint(x: 1000, y: 930), CGPoint(x: 1600, y: 960)),
            ]))
            fill(ink, UIBezierPath(rect: CGRect(x: 0, y: 1048, width: 1600, height: 7)))
            fill(ink, UIBezierPath(rect: CGRect(x: 0, y: 1070, width: 1600, height: 7)))
            let wire = UIBezierPath()
            wire.move(to: CGPoint(x: 0, y: 790))
            wire.addCurve(to: CGPoint(x: 1600, y: 786), controlPoint1: CGPoint(x: 540, y: 812), controlPoint2: CGPoint(x: 1060, y: 812))
            wire.lineWidth = 5
            paint(ink).setStroke()
            wire.stroke()
            let pantograph = UIBezierPath()
            pantograph.move(to: CGPoint(x: 748, y: 838))
            pantograph.addLine(to: CGPoint(x: 790, y: 806))
            pantograph.addLine(to: CGPoint(x: 832, y: 838))
            pantograph.lineWidth = 5
            pantograph.lineJoinStyle = .round
            pantograph.stroke()
            fill(0xFF0000, box(560, 858, 440, 170, 34))
            fill(paper, box(588, 838, 384, 30, 15))
            for x in [592, 680, 768, 856] as [CGFloat] { fill(ink, box(x, 888, 70, 58, 12)) }
            fill(ink, box(944, 888, 40, 58, 12))
            fill(paper, UIBezierPath(rect: CGRect(x: 560, y: 964, width: 440, height: 12)))
            fill(ink, oval(640, 1030, 24, 24))
            fill(ink, oval(920, 1030, 24, 24))
            fill(0xFFC21A, oval(986, 996, 9, 9))
        }
    }
}

// MARK: - LocationPicker

/// The picker alone over central Lisbon, framed as it sits in a screen. On its own the map moves between nearby
/// spots: the pin lifts while the camera travels and drops with a bounce, the card goes Locating…, shows its
/// loading lines and names the street. Each round ends back on a spot it has already looked up, so that address
/// lands at once. Addresses come from MapKit, so record with a network connection.
private struct LocationPickerScene: View {
    @State private var place: LocationPicker.Place?

    var body: some View {
        LocationPicker(selection: $place, initialCenter: LocationPickerSceneStops.stop(0, round: 0)) { _ in }
            .frame(height: 560)
            .clipShape(.rect(cornerRadius: 26, style: .continuous))
            .padding(.horizontal, 20)
            .frame(maxWidth: 460)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
            .task {
                var round = 0
                while !Task.isCancelled {
                    // Three fresh spots, then back to the first of them: it is already looked up, so its address lands at once.
                    for index in [1, 2, 3, 1] {
                        try? await Task.sleep(for: .seconds(3.4))
                        guard !Task.isCancelled else { return }
                        // Setting the selection from outside moves the map there, as a search result or saved place would.
                        place = LocationPicker.Place(coordinate: LocationPickerSceneStops.stop(index, round: round))
                    }
                    round += 1
                }
            }
    }
}

/// Nearby stops in the Baixa, a street or two apart, so each move reads as a short drag. Each round sits about
/// 11 m from the last, so its stops are looked up afresh (the picker caches answers by position).
private enum LocationPickerSceneStops {
    private static let base = [
        CLLocationCoordinate2D(latitude: 38.7105, longitude: -9.1366),
        CLLocationCoordinate2D(latitude: 38.7117, longitude: -9.1381),
        CLLocationCoordinate2D(latitude: 38.7129, longitude: -9.1369),
        CLLocationCoordinate2D(latitude: 38.7114, longitude: -9.1352),
    ]

    static func stop(_ index: Int, round: Int) -> CLLocationCoordinate2D {
        let shift = Double(round % 12) * 0.0001
        return CLLocationCoordinate2D(latitude: base[index].latitude + shift, longitude: base[index].longitude - shift)
    }
}

// MARK: - ActivityHeatmap

/// The heatmap alone: the weeks fill in with a wave, a finger runs along today's row week by week with the
/// callout following, stops on today, and today fills in as the streak rolls from 11 to 12 days. Driven
/// through the selection binding and the data, so it loops on its own. Mirrors the web preview.
private struct ActivityHeatmapScene: View {
    @State private var minutes = ActivityHeatmapSceneData.minutes()
    @State private var day: Date?
    @State private var loop = 0

    var body: some View {
        ActivityHeatmap(minutes, selection: $day) { value in
            Measurement(value: value, unit: UnitDuration.minutes).formatted(.measurement(width: .abbreviated, usage: .asProvided))
        }
        // A new identity each loop, so the entrance wave plays again.
        .id(loop)
        .padding(.horizontal, 24)
        .frame(maxWidth: 460)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
        .task {
            let calendar = Calendar.current
            let today = calendar.startOfDay(for: .now)
            while !Task.isCancelled {
                minutes = ActivityHeatmapSceneData.minutes()
                day = nil
                loop += 1
                try? await Task.sleep(for: .seconds(1.6))
                // Along today's row, five weeks back to today.
                for weeksBack in stride(from: 5, through: 0, by: -1) {
                    day = calendar.date(byAdding: .day, value: -7 * weeksBack, to: today)
                    try? await Task.sleep(for: .milliseconds(170))
                }
                try? await Task.sleep(for: .seconds(0.7))
                minutes[today] = 70
                try? await Task.sleep(for: .seconds(1.8))
                day = nil
                try? await Task.sleep(for: .seconds(1.8))
            }
        }
    }
}

/// Minutes of practice for the last 20 weeks: a slow start, a week off, a 31 day run, and an 11 day streak
/// that is still waiting on today. The same shape as the piece's own example.
private enum ActivityHeatmapSceneData {
    static func minutes(calendar: Calendar = .current, now: Date = .now) -> [Date: Double] {
        var seed: UInt64 = 0x9E37_79B9_7F4A_7C15
        func random() -> Double {
            seed = seed &* 6_364_136_223_846_793_005 &+ 1_442_695_040_888_963_407
            return Double(seed >> 33) / Double(UInt64(1) << 31)
        }
        let today = calendar.startOfDay(for: now)
        var result: [Date: Double] = [:]
        for back in 0..<140 {
            let r = random()
            guard back > 0, let day = calendar.date(byAdding: .day, value: -back, to: today) else { continue }
            let weekend = calendar.isDateInWeekend(day)
            let active: Bool
            switch back {
            case 1...11, 48...78: active = true
            case 12, 41...47, 79: active = false
            case 13...40: active = r > (weekend ? 0.45 : 0.18)
            default: active = r > (weekend ? 0.7 : 0.45)
            }
            guard active else { continue }
            result[day] = ((back > 80 ? 15.0 : 25.0) + (r * 70).rounded()).rounded()
        }
        return result
    }
}

// MARK: - SpotlightTour

/// The tour alone over plain placeholders (a search capsule, three rows, a round add button): it rests,
/// presents on the add button as the red ring draws in, springs up to the search capsule with the callout
/// flipping below it, moves on to the first row's pin, finishes and rests again. Driven through the step
/// binding, the way an app moves a tour on. Mirrors components/previews/spotlight-tour.tsx.
private struct SpotlightTourScene: View {
    @State private var touring = false
    @State private var step = 0

    var body: some View {
        VStack(spacing: 14) {
            SpotlightTourSceneSearch()
                .spotlightAnchor("search")
            ForEach(0..<3, id: \.self) { row in
                SpotlightTourSceneRow(anchor: row == 0 ? "pin" : "pin.\(row)")
            }
            Spacer(minLength: 0)
            Image(systemName: "plus")
                .font(.title3.weight(.semibold))
                .foregroundStyle(bmColor(light: 0xF4F3EF, dark: 0x141414))
                .frame(width: 56, height: 56)
                .background(bmColor(light: 0x141414, dark: 0xF4F3EF), in: .circle)
                .spotlightAnchor("add")
                .frame(maxWidth: .infinity, alignment: .trailing)
        }
        .padding(24)
        .frame(maxWidth: 440)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
        .spotlightTour(isPresented: $touring, step: $step, steps: [
            .init("add", title: "Start a note", message: "Tap here to write something new.", systemImage: "square.and.pencil"),
            .init("search", title: "Find it fast", message: "Search every note by title, tag or person."),
            .init("pin", title: "Keep it on top", message: "Pin a note and it stays first in the list."),
        ])
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.4))
                step = 0
                touring = true
                try? await Task.sleep(for: .seconds(2.6))
                step = 1
                try? await Task.sleep(for: .seconds(2.3))
                step = 2
                try? await Task.sleep(for: .seconds(2.3))
                touring = false
                try? await Task.sleep(for: .seconds(0.9))
            }
        }
    }
}

/// A search field placeholder: a glyph and a bar in a capsule, no copy.
private struct SpotlightTourSceneSearch: View {
    var body: some View {
        HStack(spacing: 10) {
            Image(systemName: "magnifyingglass")
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(bmColor(light: 0x5C5A56, dark: 0xA6A49F))
            Capsule()
                .fill(bmColor(light: 0xD9D6CF, dark: 0x3A3A3A))
                .frame(width: 96, height: 8)
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 16)
        .frame(height: 46)
        .background(bmColor(light: 0xE9E7E1, dark: 0x262626), in: .capsule)
    }
}

/// A row placeholder: an avatar disc, two bars and a round pin control at the trailing edge.
private struct SpotlightTourSceneRow: View {
    let anchor: String

    var body: some View {
        HStack(spacing: 12) {
            Circle()
                .fill(bmColor(light: 0xE9E7E1, dark: 0x2A2A2A))
                .frame(width: 40, height: 40)
            VStack(alignment: .leading, spacing: 7) {
                Capsule().fill(bmColor(light: 0xD9D6CF, dark: 0x3A3A3A)).frame(width: 128, height: 8)
                Capsule().fill(bmColor(light: 0xE9E7E1, dark: 0x2E2E2E)).frame(width: 84, height: 8)
            }
            Spacer(minLength: 0)
            Image(systemName: "pin")
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(bmColor(light: 0x5C5A56, dark: 0xA6A49F))
                .frame(width: 36, height: 36)
                .background(bmColor(light: 0xE9E7E1, dark: 0x2A2A2A), in: .circle)
                .spotlightAnchor(anchor)
        }
        .padding(12)
        .background(bmColor(light: 0xFFFFFF, dark: 0x1C1C1C), in: .rect(cornerRadius: 18, style: .continuous))
    }
}

// MARK: - Crafted interactions

// MARK: ScrollIsland

/// The island over a recipe page drawn as plain placeholder blocks (a heading bar and paragraph lines per section),
/// only so it has something to float over. A self-running loop through its bindings, mirroring the web preview: the
/// page scrolls into Ingredients (the ring grows, the title morphs, the back-to-top bubble buds out), the island opens
/// into the contents, the puck walks down to Serving and the page follows, the contents close, and back to top.
private struct ScrollIslandScene: View {
    @State private var section: String?
    @State private var read: Double?
    @State private var open = false

    var body: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 28) {
                ForEach(ScrollIslandSceneData.parts, id: \.id) { part in
                    ScrollIslandScenePart(lines: part.lines)
                        .id(part.id)
                }
            }
            .scrollTargetLayout()
            .padding(.horizontal, 22)
            .padding(.top, 22)
            .padding(.bottom, 300)
        }
        .scrollIndicators(.hidden)
        .scrollPosition(id: $section, anchor: .top)
        .scrollIslandSceneReading($read)
        .overlay(alignment: .bottom) {
            ScrollIsland(sections: ScrollIslandSceneData.parts.map { .init(id: $0.id, title: $0.title, detail: $0.detail) },
                         selection: $section, progress: read, isExpanded: $open)
        }
        .frame(width: 360, height: 540)
        .background(bmColor(light: 0xF3F2EE, dark: 0x121212))
        .clipShape(.rect(cornerRadius: 34, style: .continuous))
        .task {
            let parts = ScrollIslandSceneData.parts.map(\.id)
            while !Task.isCancelled {
                section = parts[0]
                open = false
                try? await Task.sleep(for: .seconds(1.6))
                withAnimation(.easeInOut(duration: 1.1)) { section = parts[1] }
                try? await Task.sleep(for: .seconds(1.8))
                open = true
                try? await Task.sleep(for: .seconds(1.2))
                section = parts[2]
                try? await Task.sleep(for: .seconds(0.45))
                section = parts[3]
                try? await Task.sleep(for: .seconds(0.8))
                open = false
                try? await Task.sleep(for: .seconds(2.0))
                section = parts[0]
                try? await Task.sleep(for: .seconds(1.8))
            }
        }
    }
}

/// One section of the placeholder page: a heading bar and paragraph lines, no text.
private struct ScrollIslandScenePart: View {
    let lines: [CGFloat]

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Capsule()
                .fill(bmColor(light: 0xDCD9D1, dark: 0x3A3A3A))
                .frame(width: 132, height: 16)
                .padding(.bottom, 4)
            ForEach(lines.indices, id: \.self) { i in
                Capsule()
                    .fill(bmColor(light: 0xFFFFFF, dark: 0x262626))
                    .frame(width: 316 * lines[i], height: 10)
            }
        }
        .accessibilityHidden(true)
    }
}

private enum ScrollIslandSceneData {
    struct Part {
        let id: String
        let title: String
        let detail: String
        let lines: [CGFloat]
    }

    static let parts: [Part] = [
        Part(id: "overview", title: "Overview", detail: "1 min", lines: [1, 0.94, 0.98, 0.62, 1, 0.9, 0.48]),
        Part(id: "ingredients", title: "Ingredients", detail: "2 min", lines: [0.96, 1, 0.88, 0.54, 1, 0.92, 0.97, 0.7, 0.86, 0.4]),
        Part(id: "method", title: "Method", detail: "5 min", lines: [1, 0.9, 0.97, 1, 0.66, 0.94, 1, 0.88, 0.5, 1, 0.96, 0.72]),
        Part(id: "serving", title: "Serving", detail: "2 min", lines: [0.98, 1, 0.84, 0.58, 0.92, 0.46]),
        Part(id: "notes", title: "Notes", detail: "1 min", lines: [1, 0.9, 0.62, 0.86, 0.38]),
    ]
}

private extension View {
    /// How far through the page the reader is, from the scroll offset (iOS 18). Before that the island estimates it.
    @ViewBuilder func scrollIslandSceneReading(_ read: Binding<Double?>) -> some View {
        if #available(iOS 18, *) {
            onScrollGeometryChange(for: Double.self) { geometry in
                let travel = geometry.contentSize.height + geometry.contentInsets.top + geometry.contentInsets.bottom - geometry.containerSize.height
                return travel > 0 ? (geometry.contentOffset.y + geometry.contentInsets.top) / travel : 1
            } action: { _, value in
                read.wrappedValue = min(max(value, 0), 1)
            }
        } else {
            self
        }
    }
}

// MARK: StepTrail

/// The component alone on the plain ground: a checkout that moves on, goes back to Cart with Payment still reached,
/// lands on Payment again and finishes on Review, over a six-step verification compressed to numbers.
private struct StepTrailScene: View {
    @State private var checkout = 0
    @State private var furthest = 0
    @State private var verification = 3

    var body: some View {
        VStack(alignment: .leading, spacing: 34) {
            StepTrail(steps: ["Cart", "Address", "Payment", "Review"], selection: $checkout, reached: furthest)
            // Narrower than the titles need, so it shows the compressed form: numbers, and the step named below.
            StepTrail(steps: ["Email", "Phone", "Address", "ID photo", "Selfie", "Review"], selection: $verification)
                .frame(maxWidth: 236, alignment: .leading)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(stepTrailSceneColor(light: 0xF3F2EE, dark: 0x121212))
        .onChange(of: checkout) { _, step in furthest = max(furthest, step) }
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.4))
                checkout = 1
                try? await Task.sleep(for: .seconds(1.1))
                checkout = 2
                verification = 4
                try? await Task.sleep(for: .seconds(1.3))
                // Back to Cart: Address and Payment stay reached.
                checkout = 0
                try? await Task.sleep(for: .seconds(1.8))
                // Forward again to Payment, as a drag along the trail lands there.
                checkout = 2
                try? await Task.sleep(for: .seconds(1.2))
                checkout = 3
                try? await Task.sleep(for: .seconds(1.4))
                furthest = 0
                checkout = 0
                verification = 3
            }
        }
    }
}

/// A house-palette color that follows the interface style.
private func stepTrailSceneColor(light: UInt32, dark: UInt32) -> Color {
    Color(uiColor: UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: WaveformScrub

/// A 42 second voice note on the plain ground, played by a stand-in player: it starts, speeds up to 1.5×, pauses,
/// seeks while paused (the playhead lands without overshoot), plays out to the end (play turns to replay), and
/// rests again. Scrubbing needs a finger, so the scene shows everything the app drives.
private struct WaveformScrubScene: View {
    @State private var time: TimeInterval = 0
    @State private var isPlaying = false
    @State private var rate = 1.0
    private let duration: TimeInterval = 42

    var body: some View {
        WaveformScrub(samples: WaveformScrubSceneData.samples, duration: duration, time: time, isPlaying: isPlaying, rate: $rate,
                      onPlayPause: { isPlaying.toggle() }, onSeek: { time = $0 })
            .padding(.horizontal, 24)
            .frame(maxWidth: 440)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(waveformScrubSceneColor(light: 0xF3F2EE, dark: 0x121212))
            // The app's player: moves the time on while playing, at the chosen speed, and stops at the end.
            .task(id: isPlaying) {
                while isPlaying, !Task.isCancelled {
                    try? await Task.sleep(for: .milliseconds(250))
                    guard isPlaying else { break }
                    time = min(time + 0.25 * rate, duration)
                    if time >= duration { isPlaying = false }
                }
            }
            .task {
                while !Task.isCancelled {
                    time = 0
                    rate = 1
                    isPlaying = false
                    try? await Task.sleep(for: .seconds(1.4))
                    isPlaying = true
                    try? await Task.sleep(for: .seconds(2.6))
                    withAnimation(.spring(duration: 0.4, bounce: 0.2)) { rate = 1.5 }
                    try? await Task.sleep(for: .seconds(2.2))
                    isPlaying = false
                    try? await Task.sleep(for: .seconds(1.0))
                    // A seek while paused, as a VoiceOver step or a chapter link would send.
                    time = 38.5
                    try? await Task.sleep(for: .seconds(1.2))
                    isPlaying = true
                    // Plays out to the end at 1.5×: the button turns to replay.
                    try? await Task.sleep(for: .seconds(4.0))
                }
            }
    }
}

private enum WaveformScrubSceneData {
    /// A spoken note: five phrases with short pauses between them. The same envelope as the web preview.
    static let samples: [Float] = [
        0.05, 0.32, 0.45, 0.27, 0.6, 0.8, 0.17, 0.42, 0.55, 0.22, 0.78, 0.99, 0.06, 0.04, 0.37, 0.49, 0.25,
        0.67, 0.83, 0.29, 0.5, 0.63, 0.22, 0.31, 0.37, 0.19, 0.59, 0.73, 0.05, 0.04, 0.26, 0.33, 0.27, 0.47,
        0.6, 0.26, 0.73, 0.88, 0.06, 0.06, 0.46, 0.54, 0.29, 0.67, 0.84, 0.2, 0.33, 0.41, 0.22, 0.72, 0.91,
        0.28, 0.49, 0.62, 0.05, 0.06, 0.38, 0.46, 0.23, 0.55, 0.68, 0.23, 0.27, 0.35, 0.05,
    ]
}

private func waveformScrubSceneColor(light: UInt32, dark: UInt32) -> Color {
    Color(uiColor: UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: VoiceRecorder

/// The composer alone on the plain ground, recording the simulated source (the catalog has no microphone), driven
/// through its session exactly as push-to-talk code would: it rests, a held take starts (the mic swells red, the
/// capsule buds out over the field with the clock and the speech bars, the lock lane buds up), locks hands-free (the
/// lane melts home, the trash bubble buds out, the mic turns into the red send button), sends (everything melts back
/// into the mic), then a second take is discarded: the capsule gathers into the bin, which tips closed and melts
/// away. Mirrors the web storyboard; the drags themselves need a finger.
private struct VoiceRecorderScene: View {
    @State private var draft = ""
    @State private var session = VoiceRecorder.Session(source: .simulated)

    var body: some View {
        VoiceRecorder(session: session) { recording in
            // The scene sends nowhere: the take's file is deleted at once.
            try? FileManager.default.removeItem(at: recording.url)
        } content: {
            TextField("Message", text: $draft)
                .padding(.horizontal, 18)
                .frame(height: 52)
                .background(Capsule().fill(voiceRecorderSceneColor(light: 0xEBE9E3, dark: 0x262626)))
        }
        .padding(.horizontal, 24)
        .frame(maxWidth: 460)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(voiceRecorderSceneColor(light: 0xF3F2EE, dark: 0x121212))
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.5))
                session.press()
                try? await Task.sleep(for: .seconds(2.2))
                session.lock()
                try? await Task.sleep(for: .seconds(1.8))
                session.send()
                try? await Task.sleep(for: .seconds(1.4))
                session.press()
                try? await Task.sleep(for: .seconds(1.6))
                session.cancel()
                try? await Task.sleep(for: .seconds(1.6))
            }
        }
    }
}

private func voiceRecorderSceneColor(light: UInt32, dark: UInt32) -> Color {
    Color(uiColor: UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: NowPlaying

/// The mini player on a plain ground, playing, with an app's clock ticking twice a second. It opens into the full
/// player, skips to the next track (the title morphs, the artwork blurs into the new one), pauses, folds back into
/// the bar and plays on.
private struct NowPlayingScene: View {
    @State private var track = 0
    @State private var playing = true
    @State private var time: TimeInterval = 48
    @State private var open = false

    private let tracks: [(title: String, artist: String, duration: TimeInterval)] = [
        ("Slow Mornings", "Aster Vale", 222),
        ("Paper Lanterns", "Aster Vale", 245),
    ]

    var body: some View {
        let current = tracks[track]
        NowPlayingSceneColor.ground
            .ignoresSafeArea()
            .safeAreaInset(edge: .bottom) {
                NowPlaying(title: current.title, artist: current.artist, isPlaying: playing, time: time, duration: current.duration, expanded: $open,
                           onPlayPause: { playing.toggle() },
                           onSkip: { skip in
                               track = (track + (skip == .next ? 1 : tracks.count - 1)) % tracks.count
                               time = 0
                           },
                           onSeek: { time = $0 }) {
                    NowPlayingSceneArtwork(track: track)
                }
                .frame(maxWidth: 440)
                .padding(.horizontal, 12)
                .padding(.bottom, 8)
            }
            .task(id: playing) {
                while playing, !Task.isCancelled {
                    try? await Task.sleep(for: .milliseconds(500))
                    guard playing else { break }
                    time = min(time + 0.5, tracks[track].duration)
                }
            }
            .task {
                while !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(1.6))
                    open = true
                    try? await Task.sleep(for: .seconds(2.2))
                    track = 1
                    time = 0
                    try? await Task.sleep(for: .seconds(2.0))
                    playing = false
                    try? await Task.sleep(for: .seconds(1.2))
                    open = false
                    try? await Task.sleep(for: .seconds(1.6))
                    track = 0
                    time = 48
                    playing = true
                    try? await Task.sleep(for: .seconds(0.6))
                }
            }
    }
}

/// The scene's ground, the house paper and charcoal.
private enum NowPlayingSceneColor {
    static let ground = Color(uiColor: UIColor { @Sendable traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0.071, green: 0.071, blue: 0.071, alpha: 1)
            : UIColor(red: 0.953, green: 0.949, blue: 0.933, alpha: 1)
    })
}

/// Block art drawn in code, as the piece's own example: a butter sun over a sage hill on sky, then lilac with three
/// hanging lanterns.
private struct NowPlayingSceneArtwork: View {
    var track: Int

    var body: some View {
        Canvas { context, size in
            let w = size.width, h = size.height
            func color(_ hex: UInt32) -> Color {
                Color(red: Double((hex >> 16) & 0xFF) / 255, green: Double((hex >> 8) & 0xFF) / 255, blue: Double(hex & 0xFF) / 255)
            }
            if track % 2 == 0 {
                context.fill(Path(CGRect(origin: .zero, size: size)), with: .color(color(0x2E8BFF)))
                context.fill(Path(ellipseIn: CGRect(x: w * 0.52, y: h * 0.16, width: w * 0.3, height: w * 0.3)), with: .color(color(0xFFC21A)))
                var hill = Path()
                hill.move(to: CGPoint(x: 0, y: h * 0.7))
                hill.addCurve(to: CGPoint(x: w, y: h * 0.62), control1: CGPoint(x: w * 0.3, y: h * 0.48), control2: CGPoint(x: w * 0.62, y: h * 0.5))
                hill.addLine(to: CGPoint(x: w, y: h))
                hill.addLine(to: CGPoint(x: 0, y: h))
                hill.closeSubpath()
                context.fill(hill, with: .color(color(0x00C4A7)))
                var near = Path()
                near.move(to: CGPoint(x: 0, y: h * 0.86))
                near.addCurve(to: CGPoint(x: w, y: h * 0.84), control1: CGPoint(x: w * 0.36, y: h * 0.74), control2: CGPoint(x: w * 0.7, y: h * 0.8))
                near.addLine(to: CGPoint(x: w, y: h))
                near.addLine(to: CGPoint(x: 0, y: h))
                near.closeSubpath()
                context.fill(near, with: .color(color(0xFF8A1F)))
            } else {
                context.fill(Path(CGRect(origin: .zero, size: size)), with: .color(color(0xFF005C)))
                let lanterns: [(x: CGFloat, y: CGFloat, r: CGFloat, hex: UInt32)] = [(0.26, 0.5, 0.15, 0xFFC21A), (0.56, 0.36, 0.12, 0xFF8A1F), (0.78, 0.6, 0.1, 0x2E8BFF)]
                for lantern in lanterns {
                    var string = Path()
                    string.move(to: CGPoint(x: w * lantern.x, y: 0))
                    string.addLine(to: CGPoint(x: w * lantern.x, y: h * (lantern.y - lantern.r)))
                    context.stroke(string, with: .color(color(0x141414)), lineWidth: max(w * 0.008, 0.5))
                    context.fill(Path(ellipseIn: CGRect(x: w * (lantern.x - lantern.r), y: h * lantern.y - w * lantern.r, width: w * lantern.r * 2, height: w * lantern.r * 2)), with: .color(color(lantern.hex)))
                }
            }
        }
    }
}

// MARK: WalletStack

/// The wallet alone on the plain ground: four passes stacked, the Rail pass rises and opens to its code while the
/// others tuck into the pile and the close bubble buds out of its corner, it goes back, then the red concert ticket
/// does the same. Driven through the selection binding, so it loops on its own. Mirrors the web preview.
private struct WalletStackScene: View {
    @State private var presented: String?

    var body: some View {
        WalletStack(passes: WalletStackScenePasses.all, selection: $presented)
            .padding(.horizontal, 24)
            .padding(.top, 24)
            .frame(maxWidth: 440)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(WalletStackScenePasses.ground)
            .task {
                while !Task.isCancelled {
                    presented = nil
                    try? await Task.sleep(for: .seconds(1.4))
                    presented = "rail"
                    try? await Task.sleep(for: .seconds(2.8))
                    presented = nil
                    try? await Task.sleep(for: .seconds(1.6))
                    presented = "concert"
                    try? await Task.sleep(for: .seconds(2.8))
                    presented = nil
                    try? await Task.sleep(for: .seconds(1.2))
                }
            }
    }
}

/// Four fictional passes, back to front, and the house ground.
private enum WalletStackScenePasses {
    static let ground = Color(uiColor: UIColor { @Sendable traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0.071, green: 0.071, blue: 0.071, alpha: 1)
            : UIColor(red: 0.953, green: 0.949, blue: 0.933, alpha: 1)
    })

    static let all: [WalletStack.Pass] = [
        .init(id: "gallery", title: "Gallery day pass", subtitle: "Casa da Luz, Lisbon", symbol: "building.columns.fill", tint: .butter,
              headerField: .init(label: "Entry", value: "11:00"),
              fields: [.init(label: "Date", value: "Sat 25 Oct"), .init(label: "Guests", value: "2 adults"), .init(label: "Floors", value: "All")],
              code: "GD-1180-0093"),
        .init(id: "rail", title: "Rail pass", subtitle: "Lisbon to Porto", symbol: "tram.fill", tint: .sky,
              headerField: .init(label: "Coach", value: "4"),
              fields: [.init(label: "Departs", value: "08:42"), .init(label: "Arrives", value: "11:37"), .init(label: "Seat", value: "14A")],
              code: "SP-2291-0742"),
        .init(id: "concert", title: "Night Market Live", subtitle: "Riverside Pavilion", symbol: "music.note", tint: .red,
              headerField: .init(label: "Doors", value: "19:30"),
              fields: [.init(label: "Date", value: "Fri 24 Oct"), .init(label: "Section", value: "Floor"), .init(label: "Gate", value: "C")],
              code: "NML-0424-1187"),
        .init(id: "ferry", title: "River ferry", subtitle: "Cais do Sodré to Cacilhas", symbol: "ferry.fill", tint: .sage,
              headerField: .init(label: "Boards", value: "17:10"),
              fields: [.init(label: "Pier", value: "2"), .init(label: "Return", value: "Open"), .init(label: "Fare", value: "Adult")],
              code: "RF-5530-0218"),
    ]
}

// MARK: NoticeStack

/// The stack alone on the plain ground, driven only through its bindings: a pile of three, a parcel notice
/// dropping in on top, the pile spreading into a list as Show less and the clear button bud out, one notice
/// melting away while the rest close up, and the list gathering back into the pile.
private struct NoticeStackScene: View {
    @State private var notices = NoticeStackSceneData.pile
    @State private var expanded = false

    var body: some View {
        NoticeStack(notices: $notices, expanded: $expanded)
            .padding(.horizontal, 20)
            .frame(maxWidth: 440)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(NoticeStackSceneData.ground)
            .task {
                while !Task.isCancelled {
                    expanded = false
                    notices = NoticeStackSceneData.pile
                    try? await Task.sleep(for: .seconds(1.6))
                    notices.insert(NoticeStackSceneData.parcel, at: 0)
                    try? await Task.sleep(for: .seconds(1.6))
                    expanded = true
                    try? await Task.sleep(for: .seconds(2.2))
                    notices.removeAll { $0.id == "gate" }
                    try? await Task.sleep(for: .seconds(1.8))
                    expanded = false
                    try? await Task.sleep(for: .seconds(1.8))
                }
            }
    }
}

private enum NoticeStackSceneData {
    static let ground = Color(uiColor: UIColor { @Sendable traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0.071, green: 0.071, blue: 0.071, alpha: 1)
            : UIColor(red: 0.953, green: 0.949, blue: 0.933, alpha: 1)
    })

    static var pile: [NoticeStack.Notice] {
        [
            .init(id: "gate", title: "Gate changed", message: "Boarding is now B12, ten minutes earlier.", symbol: "airplane", tint: .sky, date: .now.addingTimeInterval(-120)),
            .init(id: "rain", title: "Rain at four", message: "The river walk is still fine if you leave now.", symbol: "cloud.rain.fill", tint: .lilac, date: .now.addingTimeInterval(-1_080)),
            .init(id: "table", title: "Table held", message: "Under the lanterns, for two, at 19:30.", symbol: "fork.knife", tint: .butter, date: .now.addingTimeInterval(-3_600)),
        ]
    }

    static var parcel: NoticeStack.Notice {
        .init(id: "parcel", title: "At your door", message: "The parcel from Rua Augusta was left with the concierge.", symbol: "shippingbox.fill", tint: .sage, date: .now)
    }
}

// MARK: RangeLens

/// The component alone: a year of daily steps with the lens over the last six weeks. The window glides back through
/// the summer two weeks at a time (the detail pans and rescales, the average rolls), widens, shows the whole year,
/// and comes back to rest.
private struct RangeLensScene: View {
    @State private var days: [RangeLens.Sample]
    @State private var window: ClosedRange<Date>

    init() {
        let days = RangeLensSceneData.steps()
        _days = State(initialValue: days)
        _window = State(initialValue: RangeLens.window(last: 42, of: days))
    }

    var body: some View {
        RangeLens(samples: days, selection: $window, unit: "steps a day")
            .padding(.horizontal, 24)
            .frame(maxWidth: 460)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(RangeLensSceneData.ground)
            .task {
                while !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(1.6))
                    // Back through the summer, two weeks a step.
                    for step in 1...6 {
                        window = RangeLensSceneData.window(days, endingDaysBack: 14 * step, length: 42)
                        try? await Task.sleep(for: .milliseconds(650))
                    }
                    try? await Task.sleep(for: .seconds(0.6))
                    // Wider: ten weeks.
                    window = RangeLensSceneData.window(days, endingDaysBack: 84, length: 70)
                    try? await Task.sleep(for: .seconds(1.4))
                    // The whole year, then back to rest.
                    if let first = days.first, let last = days.last { window = first.date...last.date }
                    try? await Task.sleep(for: .seconds(1.9))
                    window = RangeLens.window(last: 42, of: days)
                }
            }
    }
}

/// A year of daily steps ending today: weekends higher, a summer rise, a holiday dip at the turn of the year and the
/// odd rest day. The same shape as the piece's own example.
private enum RangeLensSceneData {
    static let ground = Color(uiColor: UIColor { @Sendable traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0x12 / 255, green: 0x12 / 255, blue: 0x12 / 255, alpha: 1)
            : UIColor(red: 0xF3 / 255, green: 0xF2 / 255, blue: 0xEE / 255, alpha: 1)
    })

    static func steps(days: Int = 365, calendar: Calendar = .current, now: Date = .now) -> [RangeLens.Sample] {
        let today = calendar.startOfDay(for: now)
        return (0..<days).compactMap { k in
            guard let date = calendar.date(byAdding: .day, value: k - (days - 1), to: today) else { return nil }
            let noise = Double((k * 7_919 + 13) % 101) / 100
            let rest = Double((k * 4_021 + 71) % 97) / 96
            let weekday = calendar.component(.weekday, from: date)
            let month = calendar.component(.month, from: date)
            let day = calendar.component(.day, from: date)
            let dayOfYear = Double(calendar.ordinality(of: .day, in: .year, for: date) ?? 1)
            let summer = exp(-pow((dayOfYear - 200) / 48, 2))
            var steps = 7_400 + 2_300 * summer + (weekday == 7 ? 2_800 : weekday == 1 ? 1_900 : 0) + (noise - 0.5) * 2_800
            if (month == 12 && day >= 23) || (month == 1 && day <= 1) { steps *= 0.5 }
            if rest < 0.05 { steps = 2_400 + noise * 900 }
            return RangeLens.Sample(date: date, value: max(steps, 600).rounded())
        }
    }

    /// `length` days ending `endingDaysBack` days before the last one.
    static func window(_ days: [RangeLens.Sample], endingDaysBack back: Int, length: Int) -> ClosedRange<Date> {
        let end = max(days.count - 1 - back, 0)
        let start = max(end - length + 1, 0)
        return days[start].date...days[end].date
    }
}

// MARK: - pickers and controls, 2026-10-27

/// A house-palette color that follows the interface style.
private func pickerSceneColor(light: UInt32, dark: UInt32) -> Color {
    Color(UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

/// Settings rows whose switches flip in turn.
private struct LiquidSwitchScene: View {
    @State private var wifi = true
    @State private var dark = false
    @State private var sounds = false

    var body: some View {
        VStack(spacing: 18) {
            LiquidSwitch("Wi-Fi", isOn: $wifi)
            LiquidSwitch("Dark mode", isOn: $dark, symbol: "moon.fill")
            LiquidSwitch("Sounds", isOn: $sounds)
        }
        .frame(maxWidth: 300)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.1))
                dark.toggle()
                try? await Task.sleep(for: .seconds(0.9))
                sounds.toggle()
                try? await Task.sleep(for: .seconds(0.9))
                wifi.toggle()
            }
        }
    }
}

/// Dots under a pager stepping forward and back, and a glass row on autoplay.
private struct PageDotsScene: View {
    @State private var page = 0
    @State private var featured = 0

    var body: some View {
        VStack(spacing: 30) {
            PageDots(count: 5, page: $page)
            PageDots(count: 4, page: $featured, autoplay: .seconds(2), glass: true)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
        .task {
            let steps = [1, 2, 3, 1, 0]
            while !Task.isCancelled {
                for step in steps {
                    try? await Task.sleep(for: .seconds(0.9))
                    page = step
                }
            }
        }
    }
}

/// A delivery choice with the drop flowing between rings, and extras checked in turn.
private struct ChoiceGroupScene: View {
    @State private var speed = "Standard"
    @State private var extras: Set<String> = ["Gift wrap"]

    var body: some View {
        VStack(spacing: 22) {
            ChoiceGroup("Delivery", options: ["Standard", "Express", "Same day"], selection: $speed, label: { $0 }) { option in
                ["Standard": "Free", "Express": "$6", "Same day": "$12"][option]
            }
            ChoiceGroup(options: ["Gift wrap", "Leave at door"], selection: $extras, label: { $0 })
        }
        .frame(maxWidth: 340)
        .padding(.horizontal, 24)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1))
                speed = "Same day"
                try? await Task.sleep(for: .seconds(1))
                extras.insert("Leave at door")
                try? await Task.sleep(for: .seconds(1))
                speed = "Express"
                try? await Task.sleep(for: .seconds(1))
                speed = "Standard"
                extras = ["Gift wrap"]
            }
        }
    }
}

/// The ring flowing along the house swatches.
private struct SwatchPickerScene: View {
    @State private var color = SwatchPicker.house[1]

    var body: some View {
        SwatchPicker(selection: $color)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
            .task {
                let steps = [4, 2, 0, 5, 1]
                while !Task.isCancelled {
                    for step in steps {
                        try? await Task.sleep(for: .seconds(0.9))
                        color = SwatchPicker.house[step]
                    }
                }
            }
    }
}

/// An afternoon of slots, the selection moving along and across rows.
private struct TimeSlotPickerScene: View {
    @State private var time: Date?
    private let slots: [TimeSlotPicker.Slot] = {
        let day = Calendar.current.startOfDay(for: .now)
        let hours: [Double] = [9, 9.5, 10, 10.5, 11, 11.5, 13, 13.5, 14]
        return hours.enumerated().map { TimeSlotPicker.Slot(day.addingTimeInterval($1 * 3600), isAvailable: ![2, 6].contains($0)) }
    }()

    var body: some View {
        TimeSlotPicker(slots: slots, selection: $time)
            .frame(maxWidth: 340)
            .padding(.horizontal, 24)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
            .task {
                let steps = [0, 1, 4, 8, 3]
                while !Task.isCancelled {
                    time = nil
                    for step in steps {
                        try? await Task.sleep(for: .seconds(0.9))
                        time = slots[step].start
                    }
                    try? await Task.sleep(for: .seconds(0.6))
                }
            }
    }
}

/// A fan speed stepping up and down its stops.
private struct LevelPickerScene: View {
    @State private var speed = "Low"

    var body: some View {
        LevelPicker(["Off", "Low", "Medium", "High"], selection: $speed)
            .frame(maxWidth: 320)
            .padding(.horizontal, 24)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
            .task {
                let steps = ["High", "Medium", "Off", "Low"]
                while !Task.isCancelled {
                    for step in steps {
                        try? await Task.sleep(for: .seconds(1))
                        speed = step
                    }
                }
            }
    }
}

/// Days picked within a week, then a day in the next week, where the pill buds in place.
private struct DateStripScene: View {
    @State private var day = Calendar.current.startOfDay(for: .now)

    var body: some View {
        DateStrip(selection: $day, in: Calendar.current.startOfDay(for: .now)...)
            .frame(maxWidth: 380)
            .padding(.horizontal, 24)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
            .task {
                let today = Calendar.current.startOfDay(for: .now)
                while !Task.isCancelled {
                    for offset in [2, 4, 8, 0] {
                        try? await Task.sleep(for: .seconds(1.1))
                        day = Calendar.current.date(byAdding: .day, value: offset, to: today) ?? today
                    }
                }
            }
    }
}

/// Topics picked up to the limit.
private struct InterestChipsScene: View {
    @State private var topics: Set<String> = ["Design"]
    private let options = ["Design", "Running", "Cooking", "Travel", "Film", "Music", "Coffee", "Books"]

    var body: some View {
        InterestChips("Pick up to 3", options: options, selection: $topics, limit: 3)
            .frame(maxWidth: 340)
            .padding(.horizontal, 24)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
            .task {
                while !Task.isCancelled {
                    for topic in ["Travel", "Music"] {
                        try? await Task.sleep(for: .seconds(0.9))
                        topics.insert(topic)
                    }
                    try? await Task.sleep(for: .seconds(1.4))
                    topics = ["Design"]
                }
            }
    }
}

// MARK: - everyday pieces, 2026-11-08

/// The ground every 2026-11-08 scene stands on.
private extension View {
    func everydayScene(width: CGFloat? = nil) -> some View {
        self
            .frame(maxWidth: width)
            .padding(.horizontal, 24)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
    }
}

private enum EverydaySort: String, CaseIterable {
    case newest = "Newest first"
    case oldest = "Oldest first"
    case priceUp = "Price, low to high"
    case priceDown = "Price, high to low"
}

/// The menu opening, the red flowing to a new sort, and closing with it.
private struct SelectMenuScene: View {
    @State private var sort = EverydaySort.newest

    var body: some View {
        VStack {
            SelectMenu("Sort by", selection: $sort, options: EverydaySort.allCases) { $0.rawValue }
            Spacer().frame(height: 190)
        }
        .everydayScene(width: 260)
    }
}

/// Stops tapped in turn, then the dial held open.
private struct ZoomDialScene: View {
    @State private var zoom = 1.0

    var body: some View {
        ZoomDial(value: $zoom)
            .everydayScene()
            .task {
                while !Task.isCancelled {
                    for value in [2.0, 0.5, 1.0, 3.0, 1.0] {
                        try? await Task.sleep(for: .seconds(1))
                        withAnimation(.spring(duration: 0.35, bounce: 0)) { zoom = value }
                    }
                }
            }
    }
}

private struct EverydayList: Identifiable {
    var id: String { name }
    var name: String
    var color: Color
    var count: Int
}

/// Four lists; rows step aside as the order changes.
private struct ReorderListScene: View {
    @State private var lists = [
        EverydayList(name: "Inbox", color: Color(red: 0.18, green: 0.545, blue: 1), count: 12),
        EverydayList(name: "Today", color: Color(red: 1, green: 0.761, blue: 0.102), count: 5),
        EverydayList(name: "Upcoming", color: Color(red: 0, green: 0.769, blue: 0.655), count: 8),
        EverydayList(name: "Someday", color: Color(red: 1, green: 0, blue: 0.361), count: 21),
    ]

    var body: some View {
        ReorderList($lists) { list in
            HStack(spacing: 12) {
                Circle().fill(list.color).frame(width: 12, height: 12)
                Text(list.name)
                Spacer()
                Text("\(list.count)").foregroundStyle(.secondary).monospacedDigit()
            }
        }
        .everydayScene(width: 300)
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.4))
                withAnimation(.spring(duration: 0.32, bounce: 0.25)) { lists.move(fromOffsets: [0], toOffset: 3) }
                try? await Task.sleep(for: .seconds(1.4))
                withAnimation(.spring(duration: 0.32, bounce: 0.25)) { lists.move(fromOffsets: [2], toOffset: 0) }
            }
        }
    }
}

/// The pill flowing along the sizes, past two sold out ones.
private struct SizePickerScene: View {
    @State private var size = "M"

    var body: some View {
        SizePicker(selection: $size, sizes: ["XS", "S", "M", "L", "XL", "XXL"], unavailable: ["XS", "XXL"]) { size in
            size == "L" ? "Only 2 left" : nil
        }
        .everydayScene(width: 320)
        .task {
            while !Task.isCancelled {
                for next in ["L", "XL", "S", "M"] {
                    try? await Task.sleep(for: .seconds(1))
                    size = next
                }
            }
        }
    }
}

/// A weight converting between kilograms and pounds.
private struct UnitToggleScene: View {
    @State private var weight = Measurement(value: 72.4, unit: UnitMass.kilograms)

    var body: some View {
        UnitToggle(value: $weight, units: [.kilograms, .pounds])
            .everydayScene()
            .task {
                while !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(1.3))
                    withAnimation(.spring(duration: 0.35, bounce: 0)) { weight = weight.converted(to: .pounds) }
                    try? await Task.sleep(for: .seconds(1.3))
                    withAnimation(.spring(duration: 0.35, bounce: 0)) { weight = weight.converted(to: .kilograms) }
                }
            }
    }
}

/// The toggle switching layouts, the tiles morphing with it.
private struct ViewToggleScene: View {
    @State private var layout = ViewToggleLayout.list
    @Namespace private var namespace
    private let colors = [Color(red: 0.18, green: 0.545, blue: 1), Color(red: 1, green: 0.761, blue: 0.102), Color(red: 0, green: 0.769, blue: 0.655), Color(red: 1, green: 0, blue: 0.361)]

    var body: some View {
        VStack(spacing: 22) {
            ViewToggle(layout: $layout)
            Group {
                if layout == .list {
                    VStack(spacing: 10) {
                        ForEach(colors.indices, id: \.self) { index in
                            HStack(spacing: 12) {
                                RoundedRectangle(cornerRadius: 10, style: .continuous).fill(colors[index])
                                    .matchedGeometryEffect(id: index, in: namespace)
                                    .frame(width: 40, height: 40)
                                RoundedRectangle(cornerRadius: 4).fill(.secondary.opacity(0.3)).frame(width: 110, height: 8)
                                Spacer()
                            }
                        }
                    }
                } else {
                    LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)], spacing: 10) {
                        ForEach(colors.indices, id: \.self) { index in
                            RoundedRectangle(cornerRadius: 16, style: .continuous).fill(colors[index])
                                .matchedGeometryEffect(id: index, in: namespace)
                                .frame(height: 90)
                        }
                    }
                }
            }
            .frame(width: 240, height: 200, alignment: .top)
        }
        .everydayScene()
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.4))
                withAnimation(.spring(duration: 0.4, bounce: 0.2)) { layout = layout == .list ? .grid : .list }
            }
        }
    }
}

/// The code rippling between a link, a Wi-Fi login and a contact.
private struct QRCodeScene: View {
    @State private var index = 0
    private let payloads = ["https://swiftpieces.com", "WIFI:S:Studio;T:WPA;P:paper-lantern;;", "MECARD:N:Chen,Maya;EMAIL:maya@example.com;;"]

    var body: some View {
        QRCode(payloads[index], logo: Image(systemName: "swift"))
            .frame(width: 220)
            .everydayScene()
            .task {
                while !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(2.4))
                    index = (index + 1) % payloads.count
                }
            }
    }
}

/// A sentence read aloud, the pill gliding word to word.
private struct ReadAlongTextScene: View {
    private let words = ReadAlongText.Word.spread("The tide came in slowly, and the lights along the harbour came on one by one.", over: 8)
    @State private var time: TimeInterval = -0.6

    var body: some View {
        ReadAlongText(words, time: time)
            .everydayScene(width: 290)
            .task {
                while !Task.isCancelled {
                    try? await Task.sleep(for: .milliseconds(50))
                    time = time > 9 ? -0.6 : time + 0.05
                }
            }
    }
}

/// Three timestamps, one revealing its exact time.
private struct RelativeTimeScene: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            ForEach([("Message sent", 0.0), ("Draft edited", -70.0), ("Backup done", -26 * 3_600.0)], id: \.0) { row in
                VStack(alignment: .leading, spacing: 2) {
                    Text(row.0).fontWeight(.semibold)
                    RelativeTime(Date(timeIntervalSinceNow: row.1))
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(14)
                .background(.background, in: .rect(cornerRadius: 20, style: .continuous))
            }
        }
        .everydayScene(width: 280)
    }
}

/// A review in Spanish with its Translate button.
private struct TranslateToggleScene: View {
    var body: some View {
        TranslateToggle("La mejor paella del barrio. Volveremos pronto, sin duda.")
            .padding(20)
            .background(.background, in: .rect(cornerRadius: 26, style: .continuous))
            .everydayScene(width: 320)
    }
}

/// A message whose links, date, mention and tag light up.
private struct SmartTextScene: View {
    @State private var seed = 0

    var body: some View {
        SmartText("Dinner with @maya on Friday at 7, the menu is on lunchbox.co and the door code is 4471. #weekend")
            .id(seed)
            .padding(18)
            .background(.background, in: .rect(cornerRadius: 24, style: .continuous))
            .everydayScene(width: 300)
            .task {
                while !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(3))
                    seed += 1
                }
            }
    }
}

/// A recipe search typed letter by letter, the marks growing and rows that stop matching stepping back.
private struct MatchHighlightScene: View {
    @State private var query = ""
    private let recipes = ["Pasta al limone", "Spicy pasta bake", "Passion fruit sorbet", "Pâté on toast"]

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(query.isEmpty ? "Search recipes" : query)
                .fontWeight(.semibold)
                .foregroundStyle(query.isEmpty ? .secondary : .primary)
                .padding(.horizontal, 16)
                .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                .background(.background, in: .capsule)
            ForEach(recipes, id: \.self) { recipe in
                MatchHighlight(recipe, query: query)
                    .padding(.horizontal, 8)
                    .opacity(MatchHighlight.matches(recipe, query: query) ? 1 : 0.3)
            }
        }
        .everydayScene(width: 280)
        .task {
            while !Task.isCancelled {
                for q in ["", "p", "pa", "pas", "past", "", "pa", "pat", "pate"] {
                    try? await Task.sleep(for: .seconds(q.count >= 3 ? 1.4 : 0.4))
                    withAnimation { query = q }
                }
            }
        }
    }
}

/// An AI rewrite: the original, then the changes, then the clean text.
private struct TextDiffScene: View {
    @State private var mode: TextDiffMode = .original

    var body: some View {
        TextDiff(from: "Our team will try to reply as soon as possible, usually on weekends too.", to: "Our team will reply within a day, even on weekends.", mode: mode)
            .padding(18)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(.background, in: .rect(cornerRadius: 24, style: .continuous))
            .everydayScene(width: 300)
            .task {
                while !Task.isCancelled {
                    for next in [TextDiffMode.original, .changes, .clean] {
                        mode = next
                        try? await Task.sleep(for: .seconds(next == .original ? 1.5 : 2.6))
                    }
                }
            }
    }
}

// MARK: - moving pieces, 2026-11-23

/// Loops `action` every `seconds`, for scenes that play on their own.
private struct SceneLoop: ViewModifier {
    let seconds: Double
    let action: @MainActor () -> Void

    func body(content: Content) -> some View {
        content.task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(seconds))
                action()
            }
        }
    }
}

private extension View {
    func sceneLoop(every seconds: Double, _ action: @escaping @MainActor () -> Void) -> some View {
        modifier(SceneLoop(seconds: seconds, action: action))
    }
}

/// A run card captured every few seconds.
private struct SnapshotScene: View {
    @State private var shots = 0

    var body: some View {
        Snapshot(trigger: shots, message: "Copied") {
            VStack(alignment: .leading, spacing: 6) {
                Text("Morning run").font(.subheadline.weight(.semibold)).foregroundStyle(.secondary)
                Text("5.20 km").font(.system(size: 40, weight: .semibold)).monospacedDigit()
                Text("28:14 · 5'26\" · 412 kcal").font(.subheadline.weight(.semibold)).foregroundStyle(.secondary)
            }
            .padding(20)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color(UIColor.secondarySystemGroupedBackground), in: .rect(cornerRadius: 24, style: .continuous))
        }
        .padding(.bottom, 90)
        .everydayScene(width: 300)
        .sceneLoop(every: 6.5) { shots += 1 }
    }
}

/// The hotel card opening into its map.
private struct MapExpandScene: View {
    @State private var expanded = false

    var body: some View {
        MapExpand(coordinate: CLLocationCoordinate2D(latitude: 47.6062, longitude: -122.3421), isExpanded: $expanded, title: "Harbor Inn", subtitle: "0.4 mi · Open until 22:00", actions: [
            MapExpandAction("Directions", systemImage: "arrow.triangle.turn.up.right.diamond.fill", isPrimary: true) {},
            MapExpandAction("Call", systemImage: "phone.fill") {},
            MapExpandAction("Website", systemImage: "safari.fill") {},
        ]) {
            Text("Check-in Sat, 15:00").font(.subheadline.weight(.semibold)).foregroundStyle(.secondary).padding(.horizontal, 4)
        }
        .padding(16)
        .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
        .sceneLoop(every: 3.4) { withAnimation(.spring(duration: 0.5, bounce: 0.2)) { expanded.toggle() } }
    }
}

/// A check-in date, picked from the month that grows out of the pill.
private struct DatePillScene: View {
    @State private var date = Calendar.current.date(byAdding: .day, value: 3, to: .now) ?? .now

    var body: some View {
        VStack {
            DatePill("Check-in", selection: $date, in: Date.now...Date.now.addingTimeInterval(365 * 86_400))
                .zIndex(1)
            Spacer()
        }
        .padding(.top, 60)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
    }
}

/// A stay's party, pets allowed.
private struct GuestsPillScene: View {
    @State private var adults = 2
    @State private var children = 0
    @State private var pets = 0

    var body: some View {
        VStack {
            GuestsPill(adults: $adults, children: $children, pets: $pets)
                .zIndex(1)
            Spacer()
        }
        .padding(.top, 60)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
    }
}

/// A saved article, with a nudge to read it later.
private struct ReminderPillScene: View {
    @State private var remindAt: Date?

    var body: some View {
        VStack {
            ReminderPill(date: $remindAt)
                .zIndex(1)
            Spacer()
        }
        .padding(.top, 60)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
    }
}

/// A hotel checkout, folding into a check and unfolding again.
private struct SlideToPayScene: View {
    @State private var paid = false

    var body: some View {
        VStack(spacing: 6) {
            Text("Total").font(.subheadline.weight(.semibold)).foregroundStyle(.secondary)
            Text("$186.40").font(.system(size: 42, weight: .semibold)).monospacedDigit()
            Text(paid ? "Paid · receipt sent" : "2 nights · Hotel Alma").font(.subheadline.weight(.semibold)).foregroundStyle(.secondary)
            Spacer()
            SlideToPay(isComplete: $paid) {}
                .padding(.horizontal, 32)
        }
        .padding(.vertical, 48)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
        .sceneLoop(every: 4) { if paid { paid = false } }
    }
}

/// Dinner for a table, split evenly.
private struct SplitStepperScene: View {
    @State private var people = 2

    var body: some View {
        SplitStepper("Dinner at Lupo", total: Decimal(string: "186.40") ?? 0, people: $people, range: 1...8)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
            .sceneLoop(every: 1.2) { people = people >= 6 ? 2 : people + 1 }
    }
}

// MARK: - Flip Countdown

/// Counts down to two days, four hours and a minute from now.
private struct FlipCountdownScene: View {
    private let launch = Date.now.addingTimeInterval(2 * 86_400 + 4 * 3_600 + 68)

    var body: some View {
        FlipCountdown(to: launch)
            .everydayScene()
    }
}

/// Sending money in three steps; tap the button to walk through them.
private struct StepTrayScene: View {
    @State private var step = 0

    var body: some View {
        StepTray(step: step, button: ["Continue", "Send $40", "Done"][step]) {
            step = (step + 1) % 3
        } content: { step in
            switch step {
            case 0:
                VStack(spacing: 10) {
                    Text("Send to Maya").foregroundStyle(.secondary)
                    Text("$40").font(.system(size: 56, weight: .semibold))
                }
                .frame(maxWidth: .infinity)
            case 1:
                VStack(alignment: .leading, spacing: 10) {
                    Text("Review").font(.title3)
                    Text("To Maya Chen · $40.00 · Free · Instantly").font(.subheadline).foregroundStyle(.secondary)
                }
            default:
                VStack(spacing: 8) {
                    Image(systemName: "checkmark.circle").font(.system(size: 44, weight: .semibold)).foregroundStyle(.red)
                    Text("Sent").font(.title2)
                }
                .frame(maxWidth: .infinity)
            }
        }
        .frame(maxHeight: .infinity, alignment: .bottom)
        .padding(.bottom, 24)
        .everydayScene()
        .fontWeight(.semibold)
    }
}

/// A paused run: tap Pause to split, Resume to melt back.
private struct SplitButtonScene: View {
    @State private var paused = false

    var body: some View {
        SplitButton(isPaused: $paused) {}
            .everydayScene()
    }
}

/// A list to pull down and search.
private struct PullToSearchScene: View {
    @State private var query = ""
    private let names = ["Groceries", "Side projects", "Trip to Lisbon", "Reading list", "Workouts", "Recipes", "Errands"]

    var body: some View {
        PullToSearch(text: $query, style: .init(prompt: "Search lists")) {
            VStack(alignment: .leading, spacing: 0) {
                ForEach(names.filter { query.isEmpty || $0.localizedCaseInsensitiveContains(query) }, id: \.self) { name in
                    Text(name)
                        .padding(.vertical, 14)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .overlay(alignment: .bottom) { Divider() }
                }
            }
            .padding(.horizontal, 20)
        }
        .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
        .fontWeight(.semibold)
    }
}

private struct UndoPillSceneFile: Identifiable, Equatable {
    var id: String { name }
    var name: String
    var detail: String
    var color: Color
}

/// Deletes Meeting notes into the Undo pill, then taps Undo, on a loop.
private struct UndoPillScene: View {
    @State private var files = [
        UndoPillSceneFile(name: "Flight to Lisbon", detail: "Itinerary · PDF", color: Color(red: 1, green: 0.761, blue: 0.102)),
        UndoPillSceneFile(name: "Meeting notes", detail: "Edited 2h ago", color: Color(red: 0, green: 0.769, blue: 0.655)),
        UndoPillSceneFile(name: "Rent receipt", detail: "March · PDF", color: Color(red: 1, green: 0, blue: 0.361)),
        UndoPillSceneFile(name: "Tax return", detail: "Draft", color: Color(red: 1, green: 0.541, blue: 0.122)),
    ]
    @State private var deleted: UndoPillSceneFile?

    var body: some View {
        VStack(spacing: 10) {
            ForEach(files) { file in
                HStack(spacing: 14) {
                    RoundedRectangle(cornerRadius: 12, style: .continuous).fill(file.color).frame(width: 40, height: 40)
                    VStack(alignment: .leading, spacing: 3) {
                        Text(file.name)
                        Text(file.detail).font(.footnote.weight(.semibold)).foregroundStyle(.secondary)
                    }
                    Spacer(minLength: 0)
                }
                .padding(12)
                .frame(width: 380)
                .background(.background, in: .rect(cornerRadius: 22, style: .continuous))
                .undoPillSource(file.id)
            }
        }
        .padding(.top, 70)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .undoPill(item: $deleted, style: .init(duration: 8)) { file in
            files.insert(file, at: min(1, files.count))
        }
        .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
        .fontWeight(.semibold)
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.3))
                withAnimation(.spring(duration: 0.4, bounce: 0.2)) {
                    if let index = files.firstIndex(where: { $0.name == "Meeting notes" }) {
                        deleted = files.remove(at: index)
                    }
                }
                try? await Task.sleep(for: .seconds(2.5))
                if let file = deleted {
                    withAnimation(.spring(duration: 0.62, bounce: 0.22)) {
                        deleted = nil
                        files.insert(file, at: min(1, files.count))
                    }
                }
                try? await Task.sleep(for: .seconds(1.8))
            }
        }
    }
}

private struct SortReflowSceneFile: Identifiable {
    var id: String { name }
    var name: String
    var meta: String
    var ranks: [Int]
    var color: Color
}

/// Steps through Name, Recent and Size on a loop.
private struct SortReflowScene: View {
    @State private var sort = 0
    private let sorts = ["Name", "Recent", "Size"]
    private let files = [
        SortReflowSceneFile(name: "Budget.xlsx", meta: "2d · 48 KB", ranks: [0, 3, 4], color: Color(red: 0.18, green: 0.545, blue: 1)),
        SortReflowSceneFile(name: "Cover.png", meta: "1h · 2.1 MB", ranks: [1, 1, 1], color: Color(red: 1, green: 0.761, blue: 0.102)),
        SortReflowSceneFile(name: "Draft.pages", meta: "5m · 320 KB", ranks: [2, 0, 2], color: Color(red: 0, green: 0.769, blue: 0.655)),
        SortReflowSceneFile(name: "Invoice.pdf", meta: "3d · 96 KB", ranks: [3, 4, 3], color: Color(red: 1, green: 0, blue: 0.361)),
        SortReflowSceneFile(name: "Trailer.mov", meta: "4h · 1.2 GB", ranks: [4, 2, 0], color: Color(red: 1, green: 0.541, blue: 0.122)),
    ]

    var body: some View {
        let ordered = files.sorted { $0.ranks[sort] < $1.ranks[sort] }
        VStack(spacing: 14) {
            Picker("Sort", selection: $sort) {
                ForEach(0..<3, id: \.self) { Text(sorts[$0]) }
            }
            .pickerStyle(.segmented)
            VStack(spacing: 9) {
                ForEach(Array(ordered.enumerated()), id: \.element.id) { index, file in
                    HStack(spacing: 12) {
                        RoundedRectangle(cornerRadius: 8, style: .continuous).fill(file.color).frame(width: 28, height: 28)
                        Text(file.name)
                        Spacer(minLength: 0)
                        Text(file.meta).font(.footnote.weight(.semibold)).foregroundStyle(.secondary)
                    }
                    .padding(.horizontal, 14)
                    .frame(height: 52)
                    .background(.background, in: .rect(cornerRadius: 16, style: .continuous))
                    .sortReflowRow(index: index)
                }
            }
            .sortReflow(by: sort)
        }
        .frame(width: 400)
        .padding(.top, 56)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
        .fontWeight(.semibold)
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.8))
                withAnimation(.spring(duration: 0.32, bounce: 0.25)) { sort = (sort + 1) % 3 }
            }
        }
    }
}

private struct FilterReflowSceneNote: Identifiable {
    var id: String { title }
    var title: String
    var detail: String
    var color: Color
}

/// Types "rec" into the search field and clears it again, on a loop.
private struct FilterReflowScene: View {
    @State private var query = ""
    private let notes = [
        FilterReflowSceneNote(title: "Rent receipt", detail: "March · PDF", color: Color(red: 0.18, green: 0.545, blue: 1)),
        FilterReflowSceneNote(title: "Recipes", detail: "12 saved", color: Color(red: 1, green: 0.761, blue: 0.102)),
        FilterReflowSceneNote(title: "Flight to Lisbon", detail: "Itinerary", color: Color(red: 0, green: 0.769, blue: 0.655)),
        FilterReflowSceneNote(title: "Reading list", detail: "8 books", color: Color(red: 1, green: 0, blue: 0.361)),
        FilterReflowSceneNote(title: "Tax return", detail: "Draft", color: Color(red: 1, green: 0.541, blue: 0.122)),
    ]

    var body: some View {
        VStack(spacing: 8) {
            HStack(spacing: 8) {
                Image(systemName: "magnifyingglass").foregroundStyle(.secondary)
                Text(query.isEmpty ? "Search" : query).foregroundStyle(query.isEmpty ? .secondary : .primary)
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 16)
            .frame(height: 46)
            .background(.background, in: .capsule)
            .padding(.bottom, 16)
            FilterReflow(notes, query: query, matches: { MatchHighlight.matches($0.title, query: $1) }) { note in
                HStack(spacing: 12) {
                    RoundedRectangle(cornerRadius: 8, style: .continuous).fill(note.color).frame(width: 28, height: 28)
                    VStack(alignment: .leading, spacing: 2) {
                        MatchHighlight(note.title, query: query)
                        Text(note.detail).font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                    }
                    Spacer(minLength: 0)
                }
                .padding(12)
                .background(.background, in: .rect(cornerRadius: 16, style: .continuous))
            }
        }
        .frame(width: 400)
        .padding(.top, 42)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
        .fontWeight(.semibold)
        .task {
            while !Task.isCancelled {
                query = ""
                try? await Task.sleep(for: .seconds(1.2))
                for step in ["r", "re", "rec"] {
                    query = step
                    try? await Task.sleep(for: .seconds(0.75))
                }
                try? await Task.sleep(for: .seconds(1.5))
                for step in ["re", ""] {
                    query = step
                    try? await Task.sleep(for: .seconds(0.65))
                }
                try? await Task.sleep(for: .seconds(0.7))
            }
        }
    }
}

private struct PinToTopSceneNote: Identifiable {
    var id: String { title }
    var title: String
    var detail: String
    var color: Color
    var isPinned = false
}

/// Pins Wi-Fi password, then unpins it, on a loop.
private struct PinToTopScene: View {
    @State private var notes = [
        PinToTopSceneNote(title: "Groceries", detail: "Eggs, oat milk, lemons", color: Color(red: 0.18, green: 0.545, blue: 1)),
        PinToTopSceneNote(title: "Trip ideas", detail: "Porto, Kyoto", color: Color(red: 1, green: 0.761, blue: 0.102)),
        PinToTopSceneNote(title: "Wi-Fi password", detail: "Home network", color: Color(red: 0, green: 0.769, blue: 0.655)),
        PinToTopSceneNote(title: "Book club", detail: "Chapter 9 by Thursday", color: Color(red: 1, green: 0, blue: 0.361)),
        PinToTopSceneNote(title: "Packing list", detail: "14 items", color: Color(red: 1, green: 0.541, blue: 0.122)),
    ]

    var body: some View {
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
        .frame(width: 400)
        .padding(.top, 40)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
        .fontWeight(.semibold)
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.4))
                withAnimation(.spring(duration: 0.55, bounce: 0.14)) { notes[2].isPinned.toggle() }
            }
        }
    }
}

private struct DoneSinksSceneTask: Identifiable {
    var id: String { title }
    var title: String
    var isDone = false
}

/// Checks off two errands, then clears them, on a loop.
private struct DoneSinksScene: View {
    @State private var tasks = [
        DoneSinksSceneTask(title: "Call the dentist"),
        DoneSinksSceneTask(title: "Renew passport"),
        DoneSinksSceneTask(title: "Water the plants"),
        DoneSinksSceneTask(title: "Send the invoice"),
        DoneSinksSceneTask(title: "Book a haircut"),
    ]

    var body: some View {
        VStack(spacing: 8) {
            DoneSinks(tasks, isDone: \.isDone) { task in
                HStack(spacing: 12) {
                    Image(systemName: task.isDone ? "checkmark.circle.fill" : "circle")
                        .font(.title2)
                        .foregroundStyle(task.isDone ? Color.red : Color.secondary)
                    Text(task.title)
                    Spacer(minLength: 0)
                }
                .padding(13)
                .background(.background, in: .rect(cornerRadius: 16, style: .continuous))
            }
        }
        .frame(width: 400)
        .padding(.top, 46)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
        .fontWeight(.semibold)
        .task {
            while !Task.isCancelled {
                for index in [0, 2] {
                    try? await Task.sleep(for: .seconds(1.4))
                    withAnimation(.spring(duration: 0.55, bounce: 0.14)) { tasks[index].isDone = true }
                }
                try? await Task.sleep(for: .seconds(1.8))
                withAnimation(.spring(duration: 0.55, bounce: 0.14)) {
                    for index in tasks.indices { tasks[index].isDone = false }
                }
            }
        }
    }
}

private struct InlineAddSceneItem: Identifiable {
    var id: String { title }
    var title: String
}

/// A shopping list with the New row at its foot. The scene adds Basil plant, then takes it away, on a loop.
private struct InlineAddScene: View {
    @State private var items = ["Oat milk", "Lemons", "Coffee beans"].map { InlineAddSceneItem(title: $0) }

    var body: some View {
        VStack(spacing: 8) {
            ForEach(items) { item in
                HStack(spacing: 12) {
                    Circle().strokeBorder(.tertiary, lineWidth: 2).frame(width: 24, height: 24).padding(2)
                    Text(item.title)
                    Spacer(minLength: 0)
                }
                .padding(12)
                .background(.background, in: .rect(cornerRadius: 16, style: .continuous))
                .transition(.scale(scale: 0.96, anchor: .bottom).combined(with: .opacity))
            }
            InlineAddRow("New item") { title in
                items.append(InlineAddSceneItem(title: title))
            }
        }
        .frame(width: 400)
        .padding(.top, 70)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
        .fontWeight(.semibold)
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.6))
                withAnimation(.spring(duration: 0.4, bounce: 0.2)) { items.append(InlineAddSceneItem(title: "Basil plant")) }
                try? await Task.sleep(for: .seconds(2.2))
                withAnimation(.spring(duration: 0.3, bounce: 0.08)) { items.removeAll { $0.title == "Basil plant" } }
            }
        }
    }
}

private struct SectionFoldSceneEvent: Identifiable {
    var id: String { title }
    var title: String
    var time: String
    var color: Color
}

/// Folds Today and opens it again, on a loop.
private struct SectionFoldScene: View {
    @State private var folded = false
    private let today = [
        SectionFoldSceneEvent(title: "Standup notes", time: "9:30", color: Color(red: 0.18, green: 0.545, blue: 1)),
        SectionFoldSceneEvent(title: "Lunch with Ana", time: "12:30", color: Color(red: 1, green: 0.761, blue: 0.102)),
        SectionFoldSceneEvent(title: "Gym", time: "18:00", color: Color(red: 0, green: 0.769, blue: 0.655)),
    ]
    private let earlier = [
        SectionFoldSceneEvent(title: "Dentist", time: "Mon", color: Color(red: 1, green: 0, blue: 0.361)),
        SectionFoldSceneEvent(title: "Car service", time: "Sat", color: Color(red: 1, green: 0.541, blue: 0.122)),
        SectionFoldSceneEvent(title: "Haircut", time: "Fri", color: Color(red: 0.18, green: 0.545, blue: 1)),
    ]

    var body: some View {
        VStack(spacing: 18) {
            SectionFold("Today", today, isFolded: $folded) { event in row(event) }
            SectionFold("Earlier", earlier) { event in row(event) }
        }
        .frame(width: 400)
        .padding(.top, 34)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
        .fontWeight(.semibold)
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.6))
                withAnimation(.spring(duration: 0.5, bounce: 0.16)) { folded.toggle() }
            }
        }
    }

    private func row(_ event: SectionFoldSceneEvent) -> some View {
        HStack(spacing: 12) {
            RoundedRectangle(cornerRadius: 8, style: .continuous).fill(event.color).frame(width: 28, height: 28)
            Text(event.title)
            Spacer(minLength: 0)
            Text(event.time).font(.caption.weight(.semibold)).foregroundStyle(.secondary)
        }
        .padding(10)
        .background(.background, in: .rect(cornerRadius: 16, style: .continuous))
    }
}

private enum RegroupSceneGrouping: String, CaseIterable {
    case date = "By date", project = "By project"
}

private struct RegroupSceneTask: Identifiable {
    var id: String { title }
    var title: String
    var day: String
    var project: String
    var color: Color
}

/// Switches between By date and By project on a loop.
private struct RegroupScene: View {
    @State private var grouping = RegroupSceneGrouping.date
    private let tasks = [
        RegroupSceneTask(title: "Pay rent", day: "Today", project: "Home", color: Color(red: 0.18, green: 0.545, blue: 1)),
        RegroupSceneTask(title: "Draft report", day: "Today", project: "Work", color: Color(red: 1, green: 0.761, blue: 0.102)),
        RegroupSceneTask(title: "Fix the sink", day: "This week", project: "Home", color: Color(red: 0, green: 0.769, blue: 0.655)),
        RegroupSceneTask(title: "Team review", day: "This week", project: "Work", color: Color(red: 1, green: 0, blue: 0.361)),
        RegroupSceneTask(title: "Buy paint", day: "Today", project: "Home", color: Color(red: 1, green: 0.541, blue: 0.122)),
    ]

    var body: some View {
        VStack(spacing: 8) {
            Picker("Group", selection: $grouping) {
                ForEach(RegroupSceneGrouping.allCases, id: \.self) { Text($0.rawValue) }
            }
            .pickerStyle(.segmented)
                .padding(.bottom, 4)
            Regroup(tasks, by: grouping) { task, grouping in
                grouping == .date ? task.day : task.project
            } row: { task in
                HStack(spacing: 12) {
                    RoundedRectangle(cornerRadius: 8, style: .continuous).fill(task.color).frame(width: 26, height: 26)
                    Text(task.title)
                    Spacer(minLength: 0)
                }
                .padding(10)
                .background(.background, in: .rect(cornerRadius: 16, style: .continuous))
            }
        }
        .frame(width: 400)
        .padding(.top, 24)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .background(pickerSceneColor(light: 0xF3F2EE, dark: 0x121212))
        .fontWeight(.semibold)
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1.8))
                withAnimation(.spring(duration: 0.32, bounce: 0.25)) {
                    grouping = grouping == .date ? .project : .date
                }
            }
        }
    }
}

/// A comment box with teammates to tag: type @ to open the list.
private struct MentionFieldScene: View {
    @State private var draft = ""
    @State private var tagged: [MentionPerson] = []
    private let team = [
        MentionPerson(name: "Maya Chen", color: Color(red: 1, green: 0.757, blue: 0.839)),
        MentionPerson(name: "Marco Ruiz", color: Color(red: 1, green: 0.541, blue: 0.361)),
        MentionPerson(name: "Mei Tanaka", color: Color(red: 0.949, green: 0.212, blue: 0.11)),
    ]

    var body: some View {
        MentionField(text: $draft, mentions: $tagged, people: team, style: .init(prompt: "Add a comment"))
            .padding(.horizontal, 20)
            .frame(maxHeight: .infinity, alignment: .bottom)
            .padding(.bottom, 24)
            .everydayScene()
    }
}

/// A morning to rearrange: hold an event, then drag it.
private struct RescheduleDragScene: View {
    @State private var events: [RescheduleEvent] = {
        let day = Calendar.current.startOfDay(for: .now)
        return [
            RescheduleEvent(title: "Coffee with Ari", start: day.addingTimeInterval(9.5 * 3600), end: day.addingTimeInterval(10.5 * 3600)),
            RescheduleEvent(title: "Design review", start: day.addingTimeInterval(12 * 3600), end: day.addingTimeInterval(12.75 * 3600), movable: false),
        ]
    }()

    var body: some View {
        RescheduleDrag(events: $events, hours: 9...13)
            .padding(20)
            .everydayScene()
    }
}

/// A sign-in button with a stand-in check that passes, so it runs without Face ID.
private struct FaceIDButtonScene: View {
    var body: some View {
        FaceIDButton("Sign in with Face ID", reason: "Sign in", authenticate: {
            try? await Task.sleep(for: .seconds(1.1))
            return true
        })
        .everydayScene()
    }
}
