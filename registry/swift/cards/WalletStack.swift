// swiftpieces:
// title: Wallet Stack
// description: "A wallet of tickets, boarding passes, memberships and loyalty cards as solid colour passes stacked so every header strip shows: tap one and it rises to the top and opens to its whole face with a real QR, Aztec, PDF417 or Code 128 code drawn by Core Image while the others slide down into a pile of narrowing slivers and a clear glass close bubble buds out of its corner, then drag it down with the finger's velocity, tap the pile, tap the bubble or press Escape to put it back; the strips draw closer when space runs short, the stack scrolls when there are many, and VoiceOver reads every pass, field and code."
// category: cards
// minIOSVersion: "17.0"
// version: "1.0.0"
// added: "2026-10-12"
// tags: [wallet, pass, ticket, boarding-pass, qr-code, barcode, stack, cards, drag, haptics]

import CoreImage
import CoreImage.CIFilterBuiltins
import SwiftUI
import UIKit

/// A wallet of passes and tickets: header strips stacked one over the next, and a tap brings one pass forward with
/// its whole face and a scannable code while the rest tuck into a pile.
///
/// Passes are content, solid blocks with dark ink, listed back to front: each header strip shows above the next pass
/// and the last pass shows whole. Tap a pass and it rises to the top of the space it's given and opens to its code,
/// drawn from `code` with Core Image, while the others slide down into a pile of slivers. A clear glass close bubble
/// buds out of the pass's top corner. Drag the pass down (a flick is enough), tap the pile, tap the bubble or press
/// Escape to put it back. When the stack is taller than its space the strips draw closer, then it scrolls.
///
/// Give it the space the passes may use, such as a whole screen under a title or a sheet. It scrolls its own passes,
/// so don't put it inside another vertical scroll view.
///
/// ```swift
/// @State private var presented: String?
///
/// WalletStack(passes: passes, selection: $presented)
///     .padding(.horizontal, 20)
/// ```
///
/// - Parameters:
///   - passes: The passes, back to front: the first sits at the top of the stack and the last shows whole. Ids must be unique. Make each one with ``WalletStack/Pass``, picking a house colour such as `.sky` or `.red` for its `tint`.
///   - selection: The id of the presented pass, or `nil` for the stack. It changes as people present and put back passes; set it yourself to present one from a deep link or a notification. An id that isn't in `passes` shows the stack.
///   - messages: The built-in copy: the close bubble, the pile and the hints VoiceOver reads. Defaults are localizable through your String Catalog; replace any line, for example `done` with "Close".
///   - style: The passes' corner radius, the code tile's colours, the close bubble's glyph and the pile's slivers. Defaults to the SwiftPieces house palette.
public struct WalletStack: View {

    // MARK: Pass

    /// One pass or ticket: a solid block with a header strip, a row or two of fields and an optional code.
    public struct Pass: Identifiable, Sendable, Equatable {
        /// A label over a value, such as "Seat" over "14A".
        public struct Field: Sendable, Equatable, Hashable {
            /// Small and quiet, drawn in capitals.
            public var label: String
            /// What people look for.
            public var value: String

            public init(label: String, value: String) {
                self.label = label
                self.value = value
            }
        }

        /// A pass's colour and the ink drawn on it. The presets are neutral (Clear glass): white and ink tints, plus the quiet
        /// accent, a soft red wash.
        public struct Tint: Sendable, Equatable {
            /// The pass itself.
            public var fill: Color
            /// Text and the symbol tile on the pass.
            public var ink: Color

            /// Your own colour. Pass an `ink` that reads on it, such as `.white` on a dark colour.
            public init(_ fill: Color, ink: Color = Tint.houseInk) {
                self.fill = fill
                self.ink = ink
            }

            /// `#0A0A0A`, the fixed dark ink, used for the code on its white panel.
            public static let houseInk = Color(red: 0.039, green: 0.039, blue: 0.039)
            /// Ink for the neutral passes: `#0A0A0A` in light, `#FAFAFA` in dark.
            static let neutralInk = walletStackColor(light: 0x0A0A0A, dark: 0xFAFAFA)
            /// The plain pass, white in light and graphite `#1C1C1C` in dark. The default.
            public static let sky = Tint(walletStackColor(light: 0xFFFFFF, dark: 0x1C1C1C), ink: neutralInk)
            /// A light ink tint: `#E4E4E2` / `#3A3A3C`.
            public static let butter = Tint(walletStackColor(light: 0xE4E4E2, dark: 0x3A3A3C), ink: neutralInk)
            /// A mid ink tint: `#D4D4D2` / `#4A4A4C`.
            public static let sage = Tint(walletStackColor(light: 0xD4D4D2, dark: 0x4A4A4C), ink: neutralInk)
            /// A deeper ink tint: `#BCBCBA` / `#5E5E60`.
            public static let lilac = Tint(walletStackColor(light: 0xBCBCBA, dark: 0x5E5E60), ink: neutralInk)
            /// The field grey: `#ECECEC` / `#262626`.
            public static let sand = Tint(walletStackColor(light: 0xECECEC, dark: 0x262626), ink: neutralInk)
            /// The quiet accent: `#FF0000` at 9% on white in light (`#FFE8E8`) and at 18% on graphite in dark (`#451717`),
            /// with the appearance's ink. Keep it for the one pass that matters most right now, such as tonight's ticket.
            public static let red = Tint(walletStackColor(light: 0xFFE8E8, dark: 0x451717), ink: neutralInk)
        }

        /// How `code` is drawn. Every kind is generated on the device by Core Image.
        public enum Symbology: Sendable, Equatable {
            /// A square QR code: tickets, event passes and most memberships.
            case qr
            /// A square Aztec code, common on rail and airline boarding passes.
            case aztec
            /// A wide stacked PDF417 code, used by many airlines.
            case pdf417
            /// A wide Code 128 barcode for loyalty and library cards. Only ASCII text can be encoded.
            case code128
        }

        public var id: String
        /// The pass's name, such as "Rail pass". One line in the stack.
        public var title: String
        /// Under the title, such as "Lisbon to Porto".
        public var subtitle: String?
        /// An SF Symbol for the tile at the leading edge, such as "tram.fill". `nil` leaves the tile out.
        public var symbol: String?
        /// The pass's colour and ink.
        public var tint: Tint
        /// The one field on the header strip, at the trailing edge, so it shows even while the pass is stacked.
        public var headerField: Field?
        /// The fields under the header strip. They share one row when they fit and wrap when they don't.
        public var fields: [Field]
        /// The text the code encodes, also printed under it. `nil` shows no code.
        public var code: String?
        /// How the code is drawn.
        public var symbology: Symbology

        public init(
            id: String,
            title: String,
            subtitle: String? = nil,
            symbol: String? = nil,
            tint: Tint = .sky,
            headerField: Field? = nil,
            fields: [Field] = [],
            code: String? = nil,
            symbology: Symbology = .qr
        ) {
            self.id = id
            self.title = title
            self.subtitle = subtitle
            self.symbol = symbol
            self.tint = tint
            self.headerField = headerField
            self.fields = fields
            self.code = code
            self.symbology = symbology
        }
    }

    // MARK: Messages

    /// The built-in copy. Every default is localizable through your String Catalog.
    public struct Messages: Sendable {
        /// The close bubble's name for VoiceOver. It puts the presented pass back.
        public var done: String
        /// VoiceOver's hint on a pass in the stack.
        public var showPass: String
        /// The pile of the other passes while one is presented, for VoiceOver.
        public var otherPasses: String
        /// VoiceOver's hint on the pile and the close bubble.
        public var putBack: String
        /// Read before the code's text.
        public var code: String

        /// Pass only the lines you want to change.
        public init(
            done: String = String(localized: "Done", comment: "Wallet stack: the close button that puts the presented pass back"),
            showPass: String = String(localized: "Shows the whole pass", comment: "Wallet stack: VoiceOver hint on a pass in the stack"),
            otherPasses: String = String(localized: "Other passes", comment: "Wallet stack: VoiceOver name of the pile of passes under the presented one"),
            putBack: String = String(localized: "Puts the pass back", comment: "Wallet stack: VoiceOver hint on the pile and the close button"),
            code: String = String(localized: "Code", comment: "Wallet stack: VoiceOver label read before a pass's code")
        ) {
            self.done = done
            self.showPass = showPass
            self.otherPasses = otherPasses
            self.putBack = putBack
            self.code = code
        }

        public static var standard: Messages { Messages() }
    }

    // MARK: Style

    /// The passes' corners, the code tile, the close bubble's glyph and the pile. `.standard` is the house palette.
    public struct Style: Sendable {
        /// The passes' corner radius.
        public var cornerRadius: CGFloat
        /// The tile the code sits on. White in both appearances, so every scanner reads it.
        public var codeBackground: Color
        /// The code's modules and the text under it.
        public var codeInk: Color
        /// The close bubble's glyph, on clear glass over your background.
        public var label: Color
        /// How much of each pass shows in the pile while another is presented.
        public var sliver: CGFloat
        /// How many passes the pile shows, front to back. The rest wait behind the last one.
        public var pileDepth: Int

        /// Pass only what you want to change; `nil` keeps the house palette value.
        public init(cornerRadius: CGFloat = 22, codeBackground: Color? = nil, codeInk: Color? = nil, label: Color? = nil, sliver: CGFloat = 10, pileDepth: Int = 4) {
            self.cornerRadius = max(cornerRadius, 0)
            self.codeBackground = codeBackground ?? .white
            self.codeInk = codeInk ?? Pass.Tint.houseInk
            self.label = label ?? walletStackColor(light: 0x0A0A0A, dark: 0xFAFAFA)
            self.sliver = max(sliver, 4)
            self.pileDepth = min(max(pileDepth, 1), 8)
        }

        public static let standard = Style()
    }

    // MARK: State

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @ScaledMetric(relativeTo: .body) private var closeSide: CGFloat = 36
    @Binding private var selection: String?
    /// The scroll view's height, and where the content sits in it: the visible part of the content starts at
    /// `-contentTop`. The scroll view's frame already sits inside the safe area; what it draws under the bars and the
    /// home indicator is extra, so its insets are never subtracted.
    @State private var viewportHeight: CGFloat = 0
    @State private var contentTop: CGFloat = 0
    /// Each pass's measured header strip, face without its code, and code area.
    @State private var metrics: [String: WalletStackMetrics] = [:]
    /// Where the visible area began when a pass was presented, so the pass stays put if the content then scrolls.
    @State private var anchor: CGFloat?
    /// The pass that was presented last: it leads the way back.
    @State private var lastPresented: String?
    /// A presented pass dragged down: set directly while the finger moves, never animated.
    @State private var drag: CGFloat = 0
    @State private var pastThreshold = false
    /// How a dragged pass let go, so its way back leaves at the finger's speed.
    @State private var release: WalletStackRelease?
    @State private var buds = PieceBuds()
    @State private var moveTick = 0
    @State private var thresholdTick = 0
    @AccessibilityFocusState private var focus: String?

    private let passes: [Pass]
    private let messages: Messages
    private let style: Style
    /// A pull past this, or a flick that would carry past it, puts the pass back.
    private let returnThreshold: CGFloat = 110

    public init(passes: [Pass], selection: Binding<String?>, messages: Messages = .standard, style: Style = .standard) {
        self.passes = passes
        self._selection = selection
        self.messages = messages
        self.style = style
    }

    public var body: some View {
        let frame = layout()
        ScrollView(.vertical) {
            ZStack(alignment: .top) {
                ForEach(Array(passes.enumerated()), id: \.element.id) { index, pass in
                    passView(pass, index: index, frame: frame)
                }
                if frame.presented != nil, frame.pileCount > 0 {
                    pile(frame)
                }
            }
            .frame(maxWidth: .infinity)
            .frame(height: max(frame.contentHeight, 1), alignment: .top)
            .onGeometryChange(for: CGFloat.self) { $0.frame(in: .scrollView).minY } action: { contentTop = $0 }
        }
        .scrollDisabled(frame.presented != nil && !frame.scrolls)
        .scrollBounceBehavior(.basedOnSize)
        .scrollIndicators(frame.presented == nil ? .automatic : .hidden)
        .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { viewportHeight = $0 }
        .fontWeight(.medium)
        .sensoryFeedback(.impact(weight: .light), trigger: moveTick)
        .sensoryFeedback(.selection, trigger: thresholdTick)
        .onChange(of: presentedID) { old, new in changed(from: old, to: new) }
        .onAppear {
            if let presentedID {
                lastPresented = presentedID
                buds.place([budID(presentedID)])
            }
        }
    }

    /// The selection, if it names a pass that's here.
    private var presentedID: String? {
        guard let selection, passes.contains(where: { $0.id == selection }) else { return nil }
        return selection
    }

    private func budID(_ id: String) -> String { "close-\(id)" }

    // MARK: Layout

    /// Where every pass goes for the current state: the stack, or one pass at the top and the rest in the pile.
    private func layout() -> WalletStackFrame {
        var frame = WalletStackFrame()
        let count = passes.count
        guard count > 0 else { return frame }
        frame.presented = presentedID
        // Each pass shows exactly its own header strip above the next. When the passes don't fit, the strips draw
        // closer together by giving up their bottom padding, never their text; past that, the stack scrolls.
        let headers = passes.map { metrics[$0.id].map(\.header).flatMap { $0 > 0 ? $0 : nil } ?? 76 }
        let tightest = headers.map { max($0 - WalletStackFace.headerBottom + 6, $0 * 0.7) }
        let visible = max(viewportHeight, 1)
        let lastHeight = metrics[passes[count - 1].id].map(\.compact).flatMap { $0 > 0 ? $0 : nil } ?? 150
        let bottomRoom: CGFloat = 20
        let loose = headers.dropLast().reduce(0, +), tight = tightest.dropLast().reduce(0, +)
        let room = visible - lastHeight - bottomRoom
        let give = loose - tight > 0.5 ? min(max((room - tight) / (loose - tight), 0), 1) : 1
        var y: CGFloat = 0
        frame.restY = headers.indices.map { index in
            defer { y += tightest[index] + (headers[index] - tightest[index]) * give }
            return y
        }
        let rest = (frame.restY.last ?? 0) + lastHeight + bottomRoom
        frame.contentHeight = rest

        guard let presented = frame.presented, let presentedIndex = passes.firstIndex(where: { $0.id == presented }) else { return frame }
        frame.presentedIndex = presentedIndex
        let top = max(anchor ?? -contentTop, 0)
        let row = closeRow
        frame.passTop = top + row
        let measured = metrics[presented] ?? WalletStackMetrics()
        let full = max(measured.openCompact, measured.compact) + measured.code
        let pileCount = min(count - 1, style.pileDepth)
        frame.pileCount = pileCount
        let front: CGFloat = 16
        let stacked = CGFloat(max(pileCount - 1, 0)) * style.sliver + front
        let atBottom = top + visible - stacked
        let clear = frame.passTop + full + 24
        frame.pileTop = max(atBottom, clear)
        let needed = frame.pileTop + stacked
        frame.scrolls = needed > top + visible + 0.5
        frame.contentHeight = max(rest, needed)
        // The pile's target runs on into the home indicator's area, where the front pass still shows.
        frame.pileBottom = top + visible + 34
        return frame
    }

    /// The room above a presented pass for its close bubble.
    private var closeRow: CGFloat { bubbleSide + 12 }
    private var bubbleSide: CGFloat { min(closeSide, 48) }

    /// One pass's place: its offset from the top of the content and its scale about its top edge.
    private func place(_ index: Int, _ frame: WalletStackFrame) -> (y: CGFloat, scale: CGFloat, depth: Int) {
        guard let presentedIndex = frame.presentedIndex else { return (frame.restY[index], 1, 0) }
        if index == presentedIndex { return (frame.passTop + drag, 1, 0) }
        // Depth in the pile: 0 for the frontmost. Passes keep their stacking order, so nothing ever jumps in front.
        let depth = passes.indices.filter { $0 > index && $0 != presentedIndex }.count
        let shown = min(depth, frame.pileCount - 1)
        let lift = min(max(drag, 0) / returnThreshold, 1) * 14
        let y = frame.pileTop + CGFloat(frame.pileCount - 1 - shown) * style.sliver - lift
        return (y, 1 - 0.04 * CGFloat(shown + 1), depth)
    }

    // MARK: Passes

    private func passView(_ pass: Pass, index: Int, frame: WalletStackFrame) -> some View {
        let presented = pass.id == frame.presented
        let place = place(index, frame)
        let others = frame.presented != nil && !presented
        return Button {
            present(pass.id)
        } label: {
            WalletStackFace(pass: pass, open: presented, style: style) { key, value in
                guard metrics[pass.id, default: WalletStackMetrics()][keyPath: key] != value else { return }
                metrics[pass.id, default: WalletStackMetrics()][keyPath: key] = value
            }
        }
        .buttonStyle(WalletStackPressStyle(enabled: frame.presented == nil))
        .accessibilityRepresentation {
            accessible(pass, presented: presented)
        }
        .accessibilityFocused($focus, equals: pass.id)
        .accessibilityHidden(others)
        // A UIKit pan: inside a scroll view a SwiftUI drag can lose its end, and the pass would stay where it was let go.
        .overlay {
            if presented {
                WalletStackPan(isEnabled: !frame.scrolls, onChange: pull, onEnd: letGo)
                    .accessibilityHidden(true)
            }
        }
        .background(alignment: .topTrailing) {
            if buds.contains(budID(pass.id)) { closeBubble(for: pass) }
        }
        .scaleEffect(place.scale, anchor: .top)
        .offset(y: place.y)
        .animation(animation(for: pass, index: index, depth: place.depth, frame: frame), value: frame.presented)
        .allowsHitTesting(!others)
    }

    /// The pass moving to or from the top leads and the rest follow a beat behind: into the pile front first, so the
    /// presented pass is uncovered at once, and back into the stack top first, so each pass lands before the one that
    /// covers it. A pass let go from a drag leaves at the finger's speed.
    private func animation(for pass: Pass, index: Int, depth: Int, frame: WalletStackFrame) -> Animation {
        let motion = PieceMotion(reduceMotion: reduceMotion)
        if frame.presented == nil, let release, release.id == pass.id {
            return motion.settle(velocity: release.velocity, from: release.from, to: frame.restY.indices.contains(index) ? frame.restY[index] : 0, spring: PieceMotion.calm)
        }
        let leading = pass.id == (frame.presented ?? lastPresented)
        let order = frame.presented == nil ? passes.indices.filter { $0 < index && passes[$0].id != lastPresented }.count : depth
        return motion.follow(PieceMotion.calm, rank: leading ? 0 : 1 + min(order, 4))
    }

    @ViewBuilder
    private func accessible(_ pass: Pass, presented: Bool) -> some View {
        if presented {
            VStack(alignment: .leading) {
                Text(pass.title).accessibilityAddTraits(.isHeader)
                if let subtitle = pass.subtitle { Text(subtitle) }
                ForEach(Array(((pass.headerField.map { [$0] } ?? []) + pass.fields).enumerated()), id: \.offset) { _, field in
                    Text(field.label).accessibilityValue(Text(field.value))
                }
                if let code = pass.code {
                    Text(messages.code).accessibilityValue(Text(code))
                }
            }
            .accessibilityElement(children: .contain)
            .accessibilityAction(.escape) { putBack() }
        } else {
            Button(summary(pass)) { present(pass.id) }
                .accessibilityHint(messages.showPass)
        }
    }

    /// "Rail pass, Lisbon to Porto, Coach, 4": what a stacked pass shows, in reading order.
    private func summary(_ pass: Pass) -> String {
        [pass.title, pass.subtitle, pass.headerField?.label, pass.headerField?.value].compactMap { $0 }.joined(separator: ", ")
    }

    // MARK: Close bubble and pile

    /// Clear glass with an xmark, resting above the pass's top trailing corner. It is born behind the corner, so it
    /// buds up out of the pass, and it slips back behind it to melt home.
    private func closeBubble(for pass: Pass) -> some View {
        let id = budID(pass.id)
        let out = buds.isOut(id)
        let side = bubbleSide
        let target = max(44, side + 8)
        return PieceLiquidGroup {
            Button {
                putBack()
            } label: {
                Image(systemName: "xmark")
                    .font(.system(size: side * 0.4, weight: .medium))
                    .foregroundStyle(style.label)
                    .pieceBudContent(out: out)
                    .frame(width: side, height: side)
                    .pieceLiquid(Circle(), interactive: true)
                    .frame(width: target, height: target, alignment: .bottomTrailing)
                    .contentShape(Rectangle())
            }
            .buttonStyle(PieceLiquidPressStyle())
            .keyboardShortcut(.cancelAction)
            .accessibilityLabel(messages.done)
            .accessibilityHint(messages.putBack)
        }
        .pieceBud(out: out, home: CGSize(width: 0, height: closeRow + side * 0.5))
        .offset(y: -(target + 12))
    }

    /// The other passes' slivers: one target that puts the presented pass back.
    private func pile(_ frame: WalletStackFrame) -> some View {
        Button {
            putBack()
        } label: {
            Color.clear
                .frame(maxWidth: .infinity)
                .frame(height: max(frame.pileBottom - frame.pileTop + 8, 44))
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .offset(y: frame.pileTop - 8)
        .accessibilityLabel(messages.otherPasses)
        .accessibilityHint(messages.putBack)
    }

    // MARK: Actions

    private func present(_ id: String) {
        guard presentedID == nil else { return }
        selection = id
    }

    /// Puts the presented pass back. With a velocity it leaves from where the finger let go, at that speed.
    private func putBack(velocity: CGFloat? = nil) {
        guard let presented = presentedID else { return }
        if let velocity {
            release = WalletStackRelease(id: presented, velocity: velocity, from: layout().passTop + drag)
        } else {
            release = nil
        }
        drag = 0
        pastThreshold = false
        selection = nil
    }

    private func changed(from old: String?, to new: String?) {
        moveTick += 1
        // A selection changed from outside while a finger held the pass: the pull ends here.
        drag = 0
        pastThreshold = false
        if let new {
            if old == nil { anchor = max(-contentTop, 0) }
            lastPresented = new
            let reduce = reduceMotion
            Task {
                if let old { await buds.gather([budID(old)], reduceMotion: reduce) }
            }
            Task {
                await buds.bloom([budID(new)], reduceMotion: reduce, delay: 0.16)
            }
            focus = new
        } else {
            anchor = nil
            let reduce = reduceMotion
            if let old {
                Task { await buds.gather([budID(old)], reduceMotion: reduce) }
                focus = old
            }
            // The way back has been drawn; a later return starts fresh.
            release = nil
        }
    }

    // MARK: Drag

    /// Down on the presented pass: it follows the finger, and the stack's pile rises to meet it. Up, it gives a little.
    private func pull(_ translation: CGFloat) {
        guard presentedID != nil else { return }
        drag = translation >= 0 ? translation : PieceMotion.rubberBand(translation, limit: 40)
        let past = drag > returnThreshold
        if past != pastThreshold {
            pastThreshold = past
            thresholdTick += 1
        }
    }

    /// A pull past the threshold, or a flick that would carry past it, puts the pass back; anything less springs home,
    /// as does a pan the system cancels.
    private func letGo(velocity: CGFloat, cancelled: Bool) {
        guard presentedID != nil else { return }
        let carried = PieceMotion.project(drag, velocity: velocity)
        if !cancelled, drag > returnThreshold || (carried > returnThreshold && velocity > 400) {
            putBack(velocity: velocity)
        } else {
            springBack(velocity: cancelled ? 0 : velocity)
        }
    }

    private func springBack(velocity: CGFloat = 0) {
        guard drag != 0 else { return }
        let motion = PieceMotion(reduceMotion: reduceMotion)
        let animation = drag < 0 ? motion.rebound : motion.settle(velocity: velocity, from: drag, to: 0)
        pastThreshold = false
        withAnimation(animation) { drag = 0 }
    }
}

// MARK: - Pass face

/// What a pass draws: the header strip, its fields and, while it is presented, its code. Reports its heights so the
/// stack can lay passes out by their strips.
private struct WalletStackFace: View {
    let pass: WalletStack.Pass
    let open: Bool
    let style: WalletStack.Style
    let report: (WritableKeyPath<WalletStackMetrics, CGFloat>, CGFloat) -> Void

    static let headerBottom: CGFloat = 16

    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.self) private var environment
    @ScaledMetric(relativeTo: .body) private var tileSide: CGFloat = 40
    @State private var code: UIImage?

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: style.cornerRadius, style: .continuous)
        VStack(spacing: 0) {
            VStack(spacing: 0) {
                header
                    // The stack is laid out by closed strips; an open pass's wrapped title never moves it. Sizes, not
                    // heights, are watched: a pass is first laid out at a passing width, and a height that changes
                    // back to an earlier value is not always reported.
                    .onGeometryChange(for: CGSize.self) { $0.size } action: { if !open { report(\.header, $0.height) } }
                if !pass.fields.isEmpty { fields }
            }
            .onGeometryChange(for: CGSize.self) { $0.size } action: { report(open ? \.openCompact : \.compact, $0.height) }
            if let text = pass.code {
                codeArea(text)
                    .fixedSize(horizontal: false, vertical: true)
                    .onGeometryChange(for: CGSize.self) { $0.size } action: { report(\.code, $0.height) }
                    .frame(height: open ? nil : 0, alignment: .top)
                    .clipped()
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .foregroundStyle(pass.tint.ink)
        .background {
            // One soft shadow that falls on the pass behind, so overlapping strips read as a stack in both
            // appearances, and a 0.5pt hairline so a white pass holds its edge on a light ground.
            shape.fill(pass.tint.fill)
                .overlay { shape.strokeBorder(colorScheme == .dark ? Color.white.opacity(0.1) : Color.black.opacity(0.1), lineWidth: 0.5) }
                .shadow(color: .black.opacity(colorScheme == .dark ? 0.4 : 0.08), radius: 14, y: 8)
        }
        .contentShape(shape)
        .task(id: WalletStackCodeKey(text: pass.code, symbology: pass.symbology)) {
            guard let text = pass.code else {
                code = nil
                return
            }
            code = await WalletStackCode.image(text, symbology: pass.symbology)
        }
    }

    private var accessibilityLayout: Bool { dynamicTypeSize.isAccessibilitySize }

    /// One line in the stack, where the strips are a fixed height; more once the pass is open, or at accessibility sizes.
    private var lines: Int { accessibilityLayout ? 4 : open ? 2 : 1 }

    /// Secondary ink: quieter on the pass, full strength when Increase Contrast is on, and on a pass too dark or too
    /// saturated for quieter ink to read. Even full ink on the red pass is only about 4.6:1, so its labels never fade.
    private func quiet(_ opacity: Double) -> Double {
        contrast == .increased || walletStackLuminance(pass.tint.fill, in: environment) < 0.4 ? 1 : opacity
    }

    // MARK: Header strip

    private var header: some View {
        Group {
            if accessibilityLayout {
                VStack(alignment: .leading, spacing: 10) {
                    tile
                    titles
                    if let field = pass.headerField { fieldView(field, alignment: .leading) }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            } else {
                HStack(alignment: .center, spacing: 12) {
                    tile
                    titles
                    Spacer(minLength: 8)
                    if let field = pass.headerField {
                        fieldView(field, alignment: .trailing)
                            .fixedSize()
                    }
                }
            }
        }
        .padding(.horizontal, 18)
        .padding(.top, 16)
        .padding(.bottom, Self.headerBottom)
    }

    @ViewBuilder
    private var tile: some View {
        if let symbol = pass.symbol {
            let side = min(tileSide, 56)
            Image(systemName: symbol)
                .font(.system(size: side * 0.45, weight: .medium))
                .foregroundStyle(pass.tint.fill)
                .frame(width: side, height: side)
                .background(pass.tint.ink, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
                .accessibilityHidden(true)
        }
    }

    private var titles: some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(pass.title)
                .font(.body)
                .lineLimit(lines)
            if let subtitle = pass.subtitle {
                Text(subtitle)
                    .font(.footnote)
                    .foregroundStyle(pass.tint.ink.opacity(quiet(0.7)))
                    .lineLimit(lines)
            }
        }
        .layoutPriority(1)
    }

    private func fieldView(_ field: WalletStack.Pass.Field, alignment: HorizontalAlignment) -> some View {
        VStack(alignment: alignment, spacing: 2) {
            Text(field.label)
                .font(.caption2)
                .textCase(.uppercase)
                .tracking(0.6)
                .foregroundStyle(pass.tint.ink.opacity(quiet(0.64)))
            Text(field.value)
                .font(.body.monospacedDigit())
        }
        .lineLimit(accessibilityLayout ? 3 : 1)
    }

    // MARK: Fields

    private var fields: some View {
        WalletStackFlow(spacing: 20, lineSpacing: 12) {
            ForEach(Array(pass.fields.enumerated()), id: \.offset) { _, field in
                fieldView(field, alignment: .leading)
            }
        }
        .padding(.horizontal, 18)
        // A few points between the strip and the labels, so a pass settling from below never shows the fields behind it.
        .padding(.top, 6)
        .padding(.bottom, 18)
    }

    // MARK: Code

    private var wide: Bool { pass.symbology == .pdf417 || pass.symbology == .code128 }

    private func codeArea(_ text: String) -> some View {
        VStack(spacing: 8) {
            Group {
                if let code {
                    Image(uiImage: code)
                        .renderingMode(.template)
                        .interpolation(.none)
                        .resizable()
                } else {
                    Color.clear
                }
            }
            .foregroundStyle(style.codeInk)
            .frame(width: wide ? nil : 136, height: wide ? (pass.symbology == .code128 ? 64 : 76) : 136)
            .frame(maxWidth: wide ? 288 : nil)
            .accessibilityHidden(true)
            Text(text)
                .font(.footnote.monospaced())
                .foregroundStyle(style.codeInk)
                .lineLimit(1)
                .minimumScaleFactor(0.6)
                .accessibilityHidden(true)
        }
        .padding(14)
        .background(style.codeBackground, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
        // The code arrives just after the pass has opened and is gone the moment it starts to close.
        .pieceBudContent(out: open)
        .frame(maxWidth: .infinity)
        .padding(.horizontal, 18)
        .padding(.top, 2)
        .padding(.bottom, 20)
    }
}

/// A vertical pan over the presented pass, in window points so the pass moving under the finger never feeds back
/// into the reading. Horizontal pans aren't claimed, so they pass on to whatever is around the stack.
private struct WalletStackPan: UIViewRepresentable {
    var isEnabled: Bool
    var onChange: (CGFloat) -> Void
    var onEnd: (_ velocity: CGFloat, _ cancelled: Bool) -> Void

    func makeUIView(context: Context) -> UIView {
        let view = UIView()
        view.backgroundColor = .clear
        let pan = UIPanGestureRecognizer(target: context.coordinator, action: #selector(Coordinator.pan(_:)))
        pan.delegate = context.coordinator
        view.addGestureRecognizer(pan)
        return view
    }

    func updateUIView(_ view: UIView, context: Context) {
        context.coordinator.parent = self
        view.gestureRecognizers?.forEach { $0.isEnabled = isEnabled }
    }

    func makeCoordinator() -> Coordinator { Coordinator(parent: self) }

    @MainActor final class Coordinator: NSObject, UIGestureRecognizerDelegate {
        var parent: WalletStackPan

        init(parent: WalletStackPan) {
            self.parent = parent
        }

        @objc func pan(_ recognizer: UIPanGestureRecognizer) {
            let translation = recognizer.translation(in: nil).y
            switch recognizer.state {
            case .changed: parent.onChange(translation)
            case .ended: parent.onEnd(recognizer.velocity(in: nil).y, false)
            case .cancelled, .failed: parent.onEnd(0, true)
            default: break
            }
        }

        func gestureRecognizerShouldBegin(_ recognizer: UIGestureRecognizer) -> Bool {
            guard let pan = recognizer as? UIPanGestureRecognizer else { return true }
            let velocity = pan.velocity(in: nil)
            return abs(velocity.y) > abs(velocity.x)
        }
    }
}

/// A pass in the stack dips under the finger like any card; a presented one holds still.
private struct WalletStackPressStyle: ButtonStyle {
    var enabled: Bool

    func makeBody(configuration: Configuration) -> some View {
        configuration.label.piecePress(enabled && configuration.isPressed, depth: 2)
    }
}

/// Fields left to right. One row spreads across the width, like a boarding pass; more than fits wraps onto rows.
private struct WalletStackFlow: Layout {
    var spacing: CGFloat
    var lineSpacing: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.width ?? .infinity
        let rows = rows(subviews, width: width)
        let height = rows.reduce(0) { $0 + $1.height } + CGFloat(max(rows.count - 1, 0)) * lineSpacing
        let widest = rows.map(\.width).max() ?? 0
        return CGSize(width: width.isFinite ? width : widest, height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let rows = rows(subviews, width: bounds.width)
        var y = bounds.minY
        for row in rows {
            // A lone row spreads its fields across the width; wrapped rows stay packed to the leading edge.
            let spread = rows.count == 1 && row.items.count > 1 ? (bounds.width - row.width) / CGFloat(row.items.count - 1) : 0
            var x = bounds.minX
            for item in row.items {
                subviews[item.index].place(at: CGPoint(x: x, y: y), proposal: ProposedViewSize(item.size))
                x += item.size.width + spacing + max(spread, 0)
            }
            y += row.height + lineSpacing
        }
    }

    private func rows(_ subviews: Subviews, width: CGFloat) -> [WalletStackFlowRow] {
        var rows: [WalletStackFlowRow] = []
        var current = WalletStackFlowRow()
        for index in subviews.indices {
            let ideal = subviews[index].sizeThatFits(.unspecified)
            let size = ideal.width > width ? subviews[index].sizeThatFits(ProposedViewSize(width: width, height: nil)) : ideal
            if !current.items.isEmpty, current.width + spacing + size.width > width {
                rows.append(current)
                current = WalletStackFlowRow()
            }
            current.width += (current.items.isEmpty ? 0 : spacing) + size.width
            current.height = max(current.height, size.height)
            current.items.append(WalletStackFlowItem(index: index, size: size))
        }
        if !current.items.isEmpty { rows.append(current) }
        return rows
    }
}

private struct WalletStackFlowItem {
    var index: Int
    var size: CGSize
}

private struct WalletStackFlowRow {
    var items: [WalletStackFlowItem] = []
    var width: CGFloat = 0
    var height: CGFloat = 0
}

// MARK: - Model

/// A pass's measured heights.
private struct WalletStackMetrics: Equatable {
    var header: CGFloat = 0
    var compact: CGFloat = 0
    /// The face without its code while it is open, when its title may wrap.
    var openCompact: CGFloat = 0
    var code: CGFloat = 0
}

/// Where everything goes this frame.
private struct WalletStackFrame {
    var presented: String?
    var presentedIndex: Int?
    /// Each pass's offset in the stack.
    var restY: [CGFloat] = []
    var contentHeight: CGFloat = 0
    var passTop: CGFloat = 0
    var pileTop: CGFloat = 0
    var pileBottom: CGFloat = 0
    var pileCount = 0
    /// The presented pass and the pile are taller than the space, so the content scrolls while it shows.
    var scrolls = false
}

private struct WalletStackRelease: Equatable {
    var id: String
    var velocity: CGFloat
    var from: CGFloat
}

private struct WalletStackCodeKey: Hashable {
    var text: String?
    var symbology: WalletStack.Pass.Symbology
}

/// Codes drawn by Core Image off the main actor: dark modules on clear, so the image takes the code ink as a template.
nonisolated private enum WalletStackCode {
    static func image(_ text: String, symbology: WalletStack.Pass.Symbology) async -> UIImage? {
        await Task.detached(priority: .userInitiated) { make(text, symbology: symbology) }.value
    }

    static func make(_ text: String, symbology: WalletStack.Pass.Symbology) -> UIImage? {
        let message = Data(text.utf8)
        let output: CIImage?
        switch symbology {
        case .qr:
            let filter = CIFilter.qrCodeGenerator()
            filter.message = message
            filter.correctionLevel = "M"
            output = filter.outputImage
        case .aztec:
            let filter = CIFilter.aztecCodeGenerator()
            filter.message = message
            output = filter.outputImage
        case .pdf417:
            let filter = CIFilter.pdf417BarcodeGenerator()
            filter.message = message
            output = filter.outputImage
        case .code128:
            guard let ascii = text.data(using: .ascii) else { return nil }
            let filter = CIFilter.code128BarcodeGenerator()
            filter.message = ascii
            filter.quietSpace = 0
            output = filter.outputImage
        }
        guard let output else { return nil }
        let mask = CIFilter.falseColor()
        mask.inputImage = output
        mask.color0 = CIColor(red: 0, green: 0, blue: 0, alpha: 1)
        mask.color1 = CIColor(red: 0, green: 0, blue: 0, alpha: 0)
        guard let image = mask.outputImage, let cgImage = CIContext().createCGImage(image, from: image.extent) else { return nil }
        return UIImage(cgImage: cgImage)
    }
}

/// An adaptive colour from two hex values, light and dark.
private func walletStackColor(light: UInt32, dark: UInt32) -> Color {
    Color(uiColor: UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: - Example

private enum WalletStackSample {
    static let ground = walletStackColor(light: 0xF5F5F5, dark: 0x121212)

    static let passes: [WalletStack.Pass] = [
        .init(id: "gallery", title: "Gallery day pass", subtitle: "Casa da Luz, Lisbon", symbol: "building.columns.fill", tint: .sand,
              headerField: .init(label: "Entry", value: "11:00"),
              fields: [.init(label: "Date", value: "Sat 25 Oct"), .init(label: "Guests", value: "2 adults"), .init(label: "Floors", value: "All")],
              code: "GD-1180-0093"),
        .init(id: "rail", title: "Rail pass", subtitle: "Lisbon to Porto", symbol: "tram.fill", tint: .sky,
              headerField: .init(label: "Coach", value: "4"),
              fields: [.init(label: "Departs", value: "08:42"), .init(label: "Arrives", value: "11:37"), .init(label: "Seat", value: "14A")],
              code: "SP-2291-0742", symbology: .aztec),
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

private struct WalletStackExample: View {
    @State private var presented: String?

    var body: some View {
        WalletStack(passes: WalletStackSample.passes, selection: $presented)
            .padding(.horizontal, 20)
            .padding(.top, 12)
            .background(WalletStackSample.ground)
    }
}

#Preview("Light") {
    WalletStackExample()
}

#Preview("Dark") {
    WalletStackExample()
        .preferredColorScheme(.dark)
}

/// The relative luminance (WCAG) of `color` as it resolves in `environment`: 0 for black, 1 for white.
private func walletStackLuminance(_ color: Color, in environment: EnvironmentValues) -> Double {
    let c = color.resolve(in: environment)
    return 0.2126 * Double(c.linearRed) + 0.7152 * Double(c.linearGreen) + 0.0722 * Double(c.linearBlue)
}

// MARK: - Piece motion
//
// The SwiftPieces motion language: shared spring tokens and gesture physics, with the same values in every
// piece. Each piece carries a copy of only the parts it uses, so this file stands alone. Generated from
// registry/foundation/PieceMotion.swift in the SwiftPieces repo; edit it there, not here.
// swiftpieces-motion: 1.1.0 (core, follow, momentum, rubberBand, pressMath, press)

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

// swiftpieces-motion: end

// MARK: - Piece liquid
//
// The SwiftPieces liquid glass language: glass shapes that merge through a neck, bubbles that bud out of
// and melt back into each other, and the frosted fallback before iOS 26. Each piece carries a copy of only
// the parts it uses, so this file stands alone. Generated from registry/foundation/PieceLiquid.swift in the
// SwiftPieces repo; edit it there, not here. The rules are in LIQUID_GLASS.md.
// swiftpieces-liquid: 1.9.0 (liquid, liquidPress, bud)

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

// swiftpieces-liquid: end
