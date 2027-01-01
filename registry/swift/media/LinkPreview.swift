// swiftpieces:
// title: Link Preview
// description: A rich card for any URL that holds its final size while a skeleton sweeps, then settles the page's image and title into place under a liquid glass host chip that is there from the first frame (riding over the picture on the large card), fetched once with LinkPresentation, shared by every card showing the same link and cached so scrolling never refetches, falling back to a quiet card with the address when a page cannot be read, opening on tap and offering Copy Link and Share on long press.
// category: media
// minIOSVersion: "17.0"
// version: "1.2.0"
// added: "2026-09-29"
// tags: [link, url, preview, unfurl, metadata, linkpresentation, cache, chat]

import SwiftUI
import LinkPresentation
import ImageIO
import UniformTypeIdentifiers

/// A rich preview card for a URL: the page's image, title and host, fetched once and cached.
///
/// The card is content; its one piece of chrome, the host, sits on a small liquid glass chip. It shows from the first
/// frame (the host is known before the page is) and rides over the picture on the large card.
///
/// Tapping opens `url` through the environment's `openURL`, so an app that shows links in its own browser
/// routes it with `.environment(\.openURL, OpenURLAction { url in … })` like any other link.
///
/// - Parameters:
///   - url: The link to preview and open. `http` and `https` links are fetched; any other scheme (email, phone, app links) shows the quiet link card at once, without a request.
///   - layout: `.compact` is a row with a square thumbnail on the leading side, for chat bubbles and lists. `.large` puts a wide image on top, for feeds and composers. Both take the width they are offered.
///   - metadata: Metadata to show as is, with no request: for previews, tests, or links your server has already unfurled. `nil` fetches.
///   - timeout: Seconds before a fetch gives up and the card falls back to the address.
///   - style: Colors and corner radius. Defaults to the SwiftPieces house palette, adapting to light and dark.
public struct LinkPreview: View {
    /// How the card arranges the image and the text.
    public enum Layout: Sendable, Hashable {
        /// A row: square thumbnail on the leading side, title and host beside it.
        case compact
        /// A wide image on top (1.91 : 1, the shape most sites publish), title and host below.
        case large
    }

    /// What the card shows for a page.
    public struct Metadata: Sendable, Equatable {
        /// The page title. `nil` or empty shows the address instead.
        public var title: String?
        /// The address that answered, after redirects. The card shows its host. `nil` uses the card's `url`.
        public var url: URL?
        /// A wide preview image, cropped to fill the thumbnail or the top of the card.
        public var image: Image?
        /// A site icon, shown on a quiet tile when there is no image.
        public var icon: Image?

        public init(title: String? = nil, url: URL? = nil, image: Image? = nil, icon: Image? = nil) {
            self.title = title
            self.url = url
            self.image = image
            self.icon = icon
        }
    }

    /// Colors and metrics. `.standard` is the house palette.
    public struct Style: Sendable {
        /// The card itself.
        public var card: Color
        /// Skeleton bones while loading, and the tile behind a site icon.
        public var placeholder: Color
        /// The soft band that sweeps across the skeleton, and the tone it breathes toward under Reduce Motion.
        public var highlight: Color
        /// The title.
        public var title: Color
        /// The host on its glass chip, and the glyph on the fallback tile.
        public var secondary: Color
        /// Solid blocks for a page with no image and no icon; the block and its letter are picked from the host, so a site keeps its tone. Neutral ink tints by default (Clear glass).
        public var tiles: [Color]
        /// The letter on a tile.
        public var ink: Color
        /// Card corner radius. The thumbnail follows it, concentric with the card.
        public var cornerRadius: CGFloat

        /// Pass only what you want to change; `nil` keeps the house palette value.
        public init(card: Color? = nil, placeholder: Color? = nil, highlight: Color? = nil, title: Color? = nil, secondary: Color? = nil, tiles: [Color]? = nil, ink: Color? = nil, cornerRadius: CGFloat = 18) {
            self.card = card ?? adaptive(light: 0xFFFFFF, dark: 0x1C1C1C)
            self.placeholder = placeholder ?? adaptive(light: 0xE7E7E7, dark: 0x2A2A2A)
            self.highlight = highlight ?? adaptive(light: 0xF6F6F6, dark: 0x3A3A3A)
            self.title = title ?? adaptive(light: 0x0A0A0A, dark: 0xFAFAFA)
            self.secondary = secondary ?? adaptive(light: 0x404040, dark: 0xB8B8B8)
            self.tiles = (tiles?.isEmpty == false ? tiles : nil) ?? zip([0xE4E4E2, 0xD4D4D2, 0xBCBCBA, 0xDADAD8, 0xCACAC8] as [UInt32], [0x3A3A3C, 0x4A4A4C, 0x5E5E60, 0x444446, 0x525254] as [UInt32]).map { adaptive(light: $0, dark: $1) }
            self.ink = ink ?? adaptive(light: 0x0A0A0A, dark: 0xFAFAFA)
            self.cornerRadius = max(cornerRadius, 0)
        }

        public static let standard = Style()

        /// A stable block per host, so a site's tile never changes color between cards.
        func tile(for key: String) -> Color {
            var hash: UInt64 = 5381
            for scalar in key.lowercased().unicodeScalars { hash = (hash &* 33) &+ UInt64(scalar.value) }
            return tiles[Int(hash % UInt64(tiles.count))]
        }
    }

    @Environment(\.openURL) private var openURL
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.isEnabled) private var isEnabled
    @ScaledMetric(relativeTo: .subheadline) private var thumbnailSize: CGFloat = 64
    @ScaledMetric(relativeTo: .subheadline) private var textSpacing: CGFloat = 4
    @State private var fetched: Fetched?
    @State private var copyTick = 0

    private let url: URL
    private let layout: Layout
    private let metadata: Metadata?
    private let timeout: TimeInterval
    private let style: Style

    public init(url: URL, layout: Layout = .compact, metadata: Metadata? = nil, timeout: TimeInterval = 15, style: Style = .standard) {
        self.url = url
        self.layout = layout
        self.metadata = metadata
        self.timeout = max(timeout, 1)
        self.style = style
    }

    private enum Phase: Equatable {
        case loading
        case loaded(Metadata)
        /// The page could not be read, or the link is not a web page: the quiet address card.
        case fallback
    }

    /// A fetch result tagged with the URL it belongs to, so a late result can never show on a card whose URL has changed.
    private struct Fetched: Equatable {
        let url: URL
        let phase: Phase
    }

    private var phase: Phase {
        if let metadata { return .loaded(metadata) }
        guard LinkPreviewLoader.isFetchable(url) else { return .fallback }
        if let fetched, fetched.url == url { return fetched.phase }
        // A card scrolled back into view (a new identity in a lazy stack) starts from the cache, with no skeleton flash.
        if let hit = LinkPreviewLoader.shared.cached(url) { return .loaded(hit) }
        if LinkPreviewLoader.shared.recentlyFailed(url) { return .fallback }
        return .loading
    }

    private var motion: PieceMotion { PieceMotion(reduceMotion: reduceMotion) }
    private var shape: RoundedRectangle { RoundedRectangle(cornerRadius: style.cornerRadius, style: .continuous) }
    private var titleLines: Int { dynamicTypeSize.isAccessibilitySize ? 3 : 2 }

    public var body: some View {
        let phase = self.phase
        Button { openURL(url) } label: {
            card(phase)
        }
        // Centered, so a card in a feed or chat never fights the scroll.
        .buttonStyle(PiecePressStyle())
        .fontWeight(.medium)
        .contentShape(.contextMenuPreview, shape)
        .contextMenu { menu(phase) }
        .opacity(isEnabled ? 1 : 0.5)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(accessibilityLabel(phase))
        .accessibilityValue(phase == .loading ? Text("Loading preview") : Text(verbatim: ""))
        .accessibilityRemoveTraits(.isButton)
        .accessibilityAddTraits(.isLink)
        .accessibilityAction(named: Text("Copy Link"), copy)
        .sensoryFeedback(.success, trigger: copyTick)
        .task(id: url) { await load() }
    }

    // MARK: Card

    @ViewBuilder
    private func card(_ phase: Phase) -> some View {
        Group {
            // A page that cannot be read shrinks to the compact address card, whatever the layout.
            if layout == .large, phase != .fallback {
                VStack(alignment: .leading, spacing: 0) {
                    HeroFrame(aspectRatio: 1.91, maxHeight: 280) { hero(phase) }
                        .clipped()
                        // The host rides over the picture on glass, so the picture develops underneath it.
                        .overlay(alignment: .topLeading) {
                            hostChip(chipText(phase))
                                .padding(10)
                        }
                    text(phase, large: true)
                        .padding(.horizontal, 16)
                        .padding(.top, 12)
                        .padding(.bottom, 14)
                }
                .transition(.opacity)
            } else {
                // At accessibility sizes the text takes the full width under the thumbnail instead of squeezing beside it.
                let row = dynamicTypeSize.isAccessibilitySize ? AnyLayout(VStackLayout(alignment: .leading, spacing: 10)) : AnyLayout(HStackLayout(spacing: 12))
                row {
                    thumbnail(phase)
                    text(phase, large: false)
                        .frame(minHeight: dynamicTypeSize.isAccessibilitySize ? nil : thumbnail, alignment: .center)
                }
                .padding(8)
                .padding(.trailing, 6)
                .transition(.opacity)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(style.card)
        .clipShape(shape)
        .contentShape(shape)
    }

    private var thumbnail: CGFloat { min(thumbnailSize, 96) }

    private func thumbnail(_ phase: Phase) -> some View {
        let tile = RoundedRectangle(cornerRadius: max(style.cornerRadius - 8, 4), style: .continuous)
        return ZStack {
            // The placeholder stays underneath in every state, as on the hero, so the picture develops on it
            // instead of crossfading through the card color.
            tile.fill(style.placeholder)
            switch phase {
            case .loading:
                EmptyView()
            case .loaded(let metadata):
                artwork(metadata, compact: true)
                    .transition(reveal)
            case .fallback:
                Image(systemName: LinkPreviewLoader.glyph(for: url))
                    .font(.system(size: thumbnail * 0.34, weight: .medium))
                    .foregroundStyle(style.secondary)
            }
        }
        .frame(width: thumbnail, height: thumbnail)
        .clipShape(tile)
        .overlay { if phase == .loading { Sweep(color: style.highlight).clipShape(tile) } }
    }

    @ViewBuilder
    private func hero(_ phase: Phase) -> some View {
        ZStack {
            style.placeholder
            if case .loaded(let metadata) = phase {
                artwork(metadata, compact: false)
                    .transition(reveal)
            }
        }
        .overlay { if phase == .loading { Sweep(color: style.highlight) } }
    }

    /// The image, else the site icon on a quiet tile, else the host's first letter on a solid block.
    @ViewBuilder
    private func artwork(_ metadata: Metadata, compact: Bool) -> some View {
        let host = LinkPreviewLoader.host(of: metadata.url ?? url)
        if let image = metadata.image {
            Color.clear.overlay {
                image.resizable().scaledToFill()
            }
            .clipped()
            .accessibilityHidden(true)
        } else if let icon = metadata.icon {
            let side = compact ? thumbnail * 0.56 : 60
            style.placeholder.overlay {
                icon.resizable().scaledToFit()
                    .frame(width: side, height: side)
                    .clipShape(RoundedRectangle(cornerRadius: side * 0.22, style: .continuous))
            }
        } else {
            style.tile(for: host).overlay {
                Text(LinkPreviewLoader.monogram(for: host))
                    .font(.system(size: compact ? thumbnail * 0.44 : 64, weight: .medium, design: .rounded))
                    .foregroundStyle(style.ink)
                    .minimumScaleFactor(0.5)
                    .accessibilityHidden(true)
            }
        }
    }

    /// The lead: the picture surfaces from just above full size and settles flat, like a print developing.
    private var reveal: AnyTransition {
        motion.transition(.opacity.combined(with: .scale(scale: 1.06)))
    }

    /// The caption rises a few points into the place its skeleton held. Offset only, so the reserved height never moves.
    private var caption: AnyTransition {
        motion.transition(.opacity.combined(with: .offset(y: 4)))
    }

    // MARK: Text

    @ViewBuilder
    private func text(_ phase: Phase, large: Bool) -> some View {
        let titleFont: Font = large ? .headline : .subheadline.weight(.medium)
        // The large card reserves every title line so a short title never changes its height after the skeleton.
        // The compact row is as tall as its thumbnail, which already holds the chip and two lines.
        VStack(alignment: .leading, spacing: textSpacing) {
            // On the large card the chip rides over the picture instead. It is the same view in every phase, so a
            // redirect blurs its host over rather than replacing the chip.
            if !large {
                hostChip(chipText(phase))
            }
            switch phase {
            case .loading:
                // Real text laid out and redacted into solid bones, so the skeleton has exactly the loaded geometry.
                bones(titleFont, reserves: large)
                    .hidden()
                    .overlay { SolidBones(color: style.placeholder) { bones(titleFont, reserves: large) } }
                    .overlay { Sweep(color: style.highlight).mask { SolidBones(color: .black) { bones(titleFont, reserves: large) } } }
                    .transition(.opacity)
            case .loaded(let metadata):
                Text(verbatim: LinkPreviewLoader.clean(metadata.title) ?? LinkPreviewLoader.address(of: metadata.url ?? url))
                    .font(titleFont)
                    .foregroundStyle(style.title)
                    .lineLimit(titleLines, reservesSpace: large)
                    .truncationMode(.tail)
                    .multilineTextAlignment(.leading)
                    .transition(caption)
            case .fallback:
                Text(verbatim: LinkPreviewLoader.address(of: url))
                    .font(titleFont)
                    .foregroundStyle(style.title)
                    .lineLimit(titleLines)
                    .truncationMode(.middle)
                    .multilineTextAlignment(.leading)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        // The caption follows the picture: it starts on the same beat, so nothing you read is held back, on a slightly
        // softer spring, so it settles just after. Calm's timing without its give: text never bounces. Only an animated
        // change is retimed; a cache hit stays instant.
        .transaction(value: phase) { [follow = motion.follow(Spring(duration: PieceMotion.calm.duration, bounce: 0), rank: 1)] transaction in
            if transaction.animation != nil { transaction.animation = follow }
        }
    }

    private func bones(_ titleFont: Font, reserves: Bool) -> some View {
        Text(verbatim: "A page title that runs across the full width of two lines of the card")
            .font(titleFont)
            .lineLimit(titleLines, reservesSpace: reserves)
            .redacted(reason: .placeholder)
    }

    /// What the chip says: the host that answered once the page is in (after any redirect), the link's own host before
    /// that, and the kind of link ("Email") for links that are not web pages.
    private func chipText(_ phase: Phase) -> String {
        switch phase {
        case .loading: LinkPreviewLoader.host(of: url)
        case .loaded(let metadata): LinkPreviewLoader.host(of: metadata.url ?? url)
        case .fallback: LinkPreviewLoader.kind(of: url)
        }
    }

    /// The host on a small liquid glass chip: the card's one piece of chrome. A new host (a redirect) blurs in over the
    /// old one as the glass reshapes around it.
    private func hostChip(_ text: String) -> some View {
        PieceLiquidGroup {
            ZStack {
                Text(verbatim: text)
                    .font(.caption.weight(.medium))
                    .textCase(.uppercase)
                    .tracking(0.4)
                    .foregroundStyle(style.secondary)
                    .lineLimit(1)
                    .truncationMode(.middle)
                    .id(text)
                    .transition(motion.swap)
            }
            .padding(.horizontal, 8)
            .padding(.vertical, 4)
            .pieceLiquid(PieceSquircle(), interactive: false)
        }
    }

    // MARK: Menu and actions

    @ViewBuilder
    private func menu(_ phase: Phase) -> some View {
        Button { openURL(url) } label: { Label("Open Link", systemImage: "safari") }
        Button(action: copy) { Label("Copy Link", systemImage: "doc.on.doc") }
        if case .loaded(let metadata) = phase, let title = LinkPreviewLoader.clean(metadata.title) {
            if let image = metadata.image ?? metadata.icon {
                ShareLink(item: url, preview: SharePreview(title, image: image))
            } else {
                ShareLink(item: url, preview: SharePreview(title))
            }
        } else {
            ShareLink(item: url)
        }
    }

    private func copy() {
        UIPasteboard.general.url = url
        copyTick += 1
        AccessibilityNotification.Announcement(String(localized: "Link copied")).post()
    }

    private func accessibilityLabel(_ phase: Phase) -> String {
        switch phase {
        case .loading:
            return LinkPreviewLoader.host(of: url)
        case .loaded(let metadata):
            let finalURL = metadata.url ?? url
            guard let title = LinkPreviewLoader.clean(metadata.title) else { return LinkPreviewLoader.address(of: finalURL) }
            return "\(title), \(LinkPreviewLoader.host(of: finalURL))"
        case .fallback:
            return LinkPreviewLoader.address(of: url)
        }
    }

    // MARK: Loading

    private func load() async {
        let url = self.url
        guard metadata == nil, LinkPreviewLoader.isFetchable(url) else { return }
        if let hit = LinkPreviewLoader.shared.cached(url) {
            fetched = Fetched(url: url, phase: .loaded(hit))
            return
        }
        if LinkPreviewLoader.shared.recentlyFailed(url) {
            fetched = Fetched(url: url, phase: .fallback)
            return
        }
        do {
            let result = try await LinkPreviewLoader.shared.metadata(for: url, timeout: timeout)
            guard !Task.isCancelled else { return }
            withAnimation(motion.reveal) { fetched = Fetched(url: url, phase: .loaded(result)) }
        } catch {
            // Cancelled: the card left the screen or its URL changed; the next appearance starts again.
            guard !Task.isCancelled, !(error is CancellationError) else { return }
            // A large card closes to the address row here. Its height moves on `value`, which never overshoots: the
            // feed below reflows once, without bobbing, and the card's clip never dips into the row it closes to.
            withAnimation(motion.value) { fetched = Fetched(url: url, phase: .fallback) }
        }
    }
}

// MARK: - Skeleton sweep

/// A soft diagonal band on a shared clock, so every loading card sweeps in phase. Under Reduce Motion nothing
/// travels: the bones breathe partway toward the highlight and back on the same clock, so a loading card still looks
/// alive without ever fading into the card.
private struct Sweep: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let color: Color
    var period: Double = 1.6
    /// One slow breath under Reduce Motion.
    var breath: Double = 2
    /// How far the breath goes toward the highlight. The light highlight is nearly the card color, so a full breath
    /// would blank the whole skeleton at every peak; 0.6 keeps the bones readable throughout.
    var depth: Double = 0.6

    var body: some View {
        let travels = PieceMotion(reduceMotion: reduceMotion).allowsAmbient
        // A slow opacity breath needs no more than 30 frames a second, so a feed of loading cards stays cheap.
        TimelineView(.animation(minimumInterval: travels ? nil : 1.0 / 30)) { context in
            let time = context.date.timeIntervalSinceReferenceDate
            if travels {
                GeometryReader { proxy in
                    let width = proxy.size.width
                    let band = max(80, width * 0.5)
                    let phase = (time / period).truncatingRemainder(dividingBy: 1)
                    LinearGradient(
                        stops: [.init(color: color.opacity(0), location: 0), .init(color: color, location: 0.5), .init(color: color.opacity(0), location: 1)],
                        startPoint: .leading,
                        endPoint: .trailing
                    )
                    .frame(width: band, height: max(proxy.size.height * 3, 160))
                    .rotationEffect(.degrees(16))
                    .offset(x: -band * 1.5 + (width + band * 3) * phase, y: -max(proxy.size.height, 50))
                }
            } else {
                // Opacity only, from the placeholder partway toward the band's own tone and back.
                color.opacity(depth * (0.5 - 0.5 * cos(2 * .pi * time / breath)))
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

// MARK: - Bones

/// Draws redacted content as fully opaque bones: the system placeholder shapes, thresholded to one solid color.
private struct SolidBones<Content: View>: View {
    let color: Color
    @ViewBuilder var content: Content

    var body: some View {
        Canvas { context, size in
            context.addFilter(.alphaThreshold(min: 0.01, color: color))
            if let symbol = context.resolveSymbol(id: 0) {
                context.draw(symbol, at: CGPoint(x: size.width / 2, y: size.height / 2))
            }
        } symbols: {
            content.tag(0)
        }
        .accessibilityHidden(true)
    }
}

// MARK: - Hero frame

/// Full width at a fixed aspect ratio, capped in height so a wide card (iPad, landscape) crops the image instead of growing tall.
private struct HeroFrame: Layout {
    var aspectRatio: CGFloat
    var maxHeight: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let proposed = proposal.width ?? 320
        let width = proposed.isFinite ? max(proposed, 0) : 320
        return CGSize(width: width, height: min(width / aspectRatio, maxHeight))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for subview in subviews {
            subview.place(at: bounds.origin, anchor: .topLeading, proposal: ProposedViewSize(bounds.size))
        }
    }
}

// MARK: - Loader and cache

/// Fetches and caches metadata for every `LinkPreview` in the app.
///
/// - One `LPMetadataProvider` per fetch (providers are single use), created and started on the main actor.
/// - Cards showing the same URL at the same time share one fetch. A card that disappears stops waiting at once;
///   the fetch itself is cancelled when the last card waiting for it has gone.
/// - Results live in an `NSCache` keyed by URL: at most 150 pages and about 48 MB of decoded images, emptied by the
///   system under memory pressure. A failure is remembered for 30 seconds, so a failing link scrolled past
///   repeatedly shows its address card at once instead of refetching; after that a card that appears again retries.
/// - Images are decoded and downsampled with ImageIO on the item provider's background queue, never on the main actor,
///   and never kept at full size.
@MainActor
private final class LinkPreviewLoader {
    static let shared = LinkPreviewLoader()

    private final class Entry {
        let metadata: LinkPreview.Metadata
        init(_ metadata: LinkPreview.Metadata) { self.metadata = metadata }
    }

    private final class Flight {
        var waiters: [UUID: CheckedContinuation<LinkPreview.Metadata, any Error>] = [:]
        var task: Task<Void, Never>?
    }

    private let cache: NSCache<NSURL, Entry> = {
        let cache = NSCache<NSURL, Entry>()
        cache.countLimit = 150
        cache.totalCostLimit = 48 * 1024 * 1024
        return cache
    }()
    private var flights: [URL: Flight] = [:]
    private var failures: [URL: ContinuousClock.Instant] = [:]
    private static let failureMemory: Duration = .seconds(30)

    /// Whether `url` failed in the last 30 seconds.
    func recentlyFailed(_ url: URL) -> Bool {
        guard let at = failures[url] else { return false }
        return ContinuousClock.now - at < Self.failureMemory
    }

    func cached(_ url: URL) -> LinkPreview.Metadata? {
        cache.object(forKey: url as NSURL)?.metadata
    }

    /// The metadata for `url`, from the cache, from a fetch already in flight, or from a new one.
    func metadata(for url: URL, timeout: TimeInterval) async throws -> LinkPreview.Metadata {
        if let hit = cached(url) { return hit }
        if recentlyFailed(url) { throw URLError(.resourceUnavailable) }
        let id = UUID()
        return try await withTaskCancellationHandler {
            try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<LinkPreview.Metadata, any Error>) in
                guard !Task.isCancelled else {
                    continuation.resume(throwing: CancellationError())
                    return
                }
                let flight = flights[url] ?? start(url, timeout: timeout)
                flight.waiters[id] = continuation
            }
        } onCancel: {
            Task { @MainActor in LinkPreviewLoader.shared.leave(id, url: url) }
        }
    }

    private func start(_ url: URL, timeout: TimeInterval) -> Flight {
        let flight = Flight()
        flights[url] = flight
        flight.task = Task { @MainActor in
            let result: Result<(LinkPreview.Metadata, Int), any Error>
            do { result = .success(try await Self.fetch(url, timeout: timeout)) } catch { result = .failure(error) }
            self.finish(url, flight: flight, result: result)
        }
        return flight
    }

    private func finish(_ url: URL, flight: Flight, result: Result<(LinkPreview.Metadata, Int), any Error>) {
        if flights[url] === flight { flights[url] = nil }
        switch result {
        case .success(let (metadata, cost)):
            failures[url] = nil
            cache.setObject(Entry(metadata), forKey: url as NSURL, cost: cost)
        case .failure:
            // A fetch cancelled because every card left is not a failure of the page: only remember failures someone
            // was still waiting for (including our own deadline). Old entries are pruned here, so the table stays small.
            let now = ContinuousClock.now
            failures = failures.filter { now - $0.value < Self.failureMemory }
            if !flight.waiters.isEmpty { failures[url] = now }
        }
        let waiters = flight.waiters.values
        flight.waiters = [:]
        for waiter in waiters { waiter.resume(with: result.map(\.0)) }
    }

    /// A waiting card went away. The last one out cancels the fetch.
    private func leave(_ id: UUID, url: URL) {
        guard let flight = flights[url], let waiter = flight.waiters.removeValue(forKey: id) else { return }
        waiter.resume(throwing: CancellationError())
        if flight.waiters.isEmpty {
            flights[url] = nil
            flight.task?.cancel()
        }
    }

    // MARK: Fetch

    /// `LPMetadataProvider` is not Sendable. It is only created, started and cancelled on the main actor;
    /// this box lets the cancellation handler hop back to the main actor to call `cancel()`.
    private struct ProviderBox: @unchecked Sendable { let provider: LPMetadataProvider }
    /// The fetched `LPLinkMetadata` crosses from the provider's completion queue to the main actor once and is only read there.
    nonisolated private struct MetadataBox: @unchecked Sendable { let metadata: LPLinkMetadata }

    private static func fetch(_ url: URL, timeout: TimeInterval) async throws -> (LinkPreview.Metadata, Int) {
        let provider = LPMetadataProvider()
        provider.timeout = timeout
        let box = ProviderBox(provider: provider)
        // The provider's own timeout does not always fire while a connection is still being attempted
        // (an unreachable address), so a deadline of our own cancels it too; that surfaces as a failure.
        let deadline = Task { @MainActor in
            try await Task.sleep(for: .seconds(timeout))
            box.provider.cancel()
        }
        defer { deadline.cancel() }
        let fetched: MetadataBox = try await withTaskCancellationHandler {
            try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<MetadataBox, any Error>) in
                // The completion handler runs on a background queue: explicitly @Sendable (nonisolated), so Swift
                // does not assume it runs on the main actor.
                provider.startFetchingMetadata(for: url) { @Sendable metadata, error in
                    if let metadata {
                        continuation.resume(returning: MetadataBox(metadata: metadata))
                    } else {
                        continuation.resume(throwing: error ?? URLError(.cannotParseResponse))
                    }
                }
            }
        } onCancel: {
            Task { @MainActor in box.provider.cancel() }
        }
        try Task.checkCancellation()

        let metadata = fetched.metadata
        var cost = 512
        var image: Image?
        var icon: Image?
        if let provider = metadata.imageProvider, let decoded = await load(provider, maxPixelSize: 1200) {
            cost += decoded.cost
            // A tiny "image" is an icon in disguise; stretched across a card it would look broken.
            if decoded.longestSide >= 240 { image = decoded.image } else { icon = decoded.image }
        }
        if image == nil, icon == nil, let provider = metadata.iconProvider, let decoded = await load(provider, maxPixelSize: 192) {
            cost += decoded.cost
            icon = decoded.image
        }
        try Task.checkCancellation()
        // An unreachable host can still "succeed" with nothing in it; show the address card instead of an empty preview.
        guard clean(metadata.title) != nil || image != nil || icon != nil else { throw URLError(.cannotParseResponse) }
        return (LinkPreview.Metadata(title: clean(metadata.title), url: metadata.url ?? url, image: image, icon: icon), cost)
    }

    private struct Decoded: Sendable {
        let image: Image
        let longestSide: Int
        let cost: Int
    }

    /// Loads an image from an item provider and downsamples it on the provider's background queue. `nil` on any failure.
    private static func load(_ provider: NSItemProvider, maxPixelSize: Int) async -> Decoded? {
        guard provider.hasItemConformingToTypeIdentifier(UTType.image.identifier) else { return nil }
        return await withCheckedContinuation { (continuation: CheckedContinuation<Decoded?, Never>) in
            _ = provider.loadDataRepresentation(forTypeIdentifier: UTType.image.identifier) { @Sendable data, _ in
                continuation.resume(returning: data.flatMap { downsample($0, maxPixelSize: maxPixelSize) })
            }
        }
    }

    nonisolated private static func downsample(_ data: Data, maxPixelSize: Int) -> Decoded? {
        guard let source = CGImageSourceCreateWithData(data as CFData, [kCGImageSourceShouldCache: false] as CFDictionary) else { return nil }
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceShouldCacheImmediately: true,
            kCGImageSourceThumbnailMaxPixelSize: maxPixelSize,
        ]
        guard let cgImage = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else { return nil }
        return Decoded(image: Image(uiImage: UIImage(cgImage: cgImage)), longestSide: max(cgImage.width, cgImage.height), cost: cgImage.bytesPerRow * cgImage.height)
    }

    // MARK: Text helpers

    nonisolated static func isFetchable(_ url: URL) -> Bool {
        guard let scheme = url.scheme?.lowercased(), scheme == "http" || scheme == "https" else { return false }
        return url.host?.isEmpty == false
    }

    /// Trimmed, with runs of whitespace and line breaks collapsed. `nil` when nothing is left.
    nonisolated static func clean(_ title: String?) -> String? {
        guard let title else { return nil }
        let words = title.split(whereSeparator: { $0.isWhitespace || $0.isNewline })
        return words.isEmpty ? nil : words.joined(separator: " ")
    }

    /// "developer.example.com" without a leading "www.".
    nonisolated static func host(of url: URL) -> String {
        guard var host = url.host(percentEncoded: false)?.lowercased(), !host.isEmpty else { return address(of: url) }
        if host.hasPrefix("www.") { host.removeFirst(4) }
        return host
    }

    /// The link as people read it: host and path with no scheme or trailing slash, or the address of an email or phone link.
    nonisolated static func address(of url: URL) -> String {
        guard url.host(percentEncoded: false)?.isEmpty == false else {
            let text = url.absoluteString.removingPercentEncoding ?? url.absoluteString
            guard let scheme = url.scheme, text.lowercased().hasPrefix(scheme.lowercased() + ":") else { return text }
            let rest = text.dropFirst(scheme.count + 1)
            return String(rest.hasPrefix("//") ? rest.dropFirst(2) : rest)
        }
        var path = url.path(percentEncoded: false)
        if path.hasSuffix("/") { path.removeLast() }
        return host(of: url) + path
    }

    /// The meta line of the address card: the host for web links, the kind of link otherwise.
    nonisolated static func kind(of url: URL) -> String {
        switch url.scheme?.lowercased() {
        case "http", "https": return host(of: url)
        case "mailto": return String(localized: "Email")
        case "tel": return String(localized: "Phone")
        case "sms": return String(localized: "Message")
        default: return String(localized: "Link")
        }
    }

    nonisolated static func glyph(for url: URL) -> String {
        switch url.scheme?.lowercased() {
        case "mailto": return "envelope"
        case "tel": return "phone"
        case "sms": return "message"
        default: return "link"
        }
    }

    /// The first letter of the site's name ("fieldnotes.travel" → "F").
    nonisolated static func monogram(for host: String) -> String {
        host.first(where: \.isLetter).map { String($0).uppercased() } ?? "#"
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

/// A large card and a compact one with supplied metadata, one live fetch of a reserved example domain, and an email link.
private struct LinkPreviewExample: View {
    var body: some View {
        ScrollView {
            VStack(spacing: 14) {
                LinkPreview(
                    url: URL(string: "https://fieldnotes.travel/lisbon-tram-28")!,
                    layout: .large,
                    metadata: .init(title: "Twelve stops on the old tram line through Lisbon", image: LinkPreviewExampleArt.cover)
                )
                LinkPreview(
                    url: URL(string: "https://slowdesk.co/notes/quiet-mornings")!,
                    metadata: .init(title: "Quiet mornings: a note-taking routine that sticks")
                )
                LinkPreview(url: URL(string: "https://example.com")!)
                LinkPreview(url: URL(string: "mailto:hello@slowdesk.co")!)
            }
            .padding(20)
        }
        .background(adaptive(light: 0xF5F5F5, dark: 0x121212))
    }
}

/// Sample cover art drawn in neutral greys with one red element: a red tram under its wire, in front of Lisbon rooftops.
@MainActor
private enum LinkPreviewExampleArt {
    static let cover: Image? = {
        let art = Canvas { context, _ in
            let butter = Color(red: 0.949, green: 0.949, blue: 0.941), lilac = Color(red: 0.737, green: 0.737, blue: 0.729)
            // The tram is the one red element, in the accent red #FF0000; everything else stays grey and ink.
            let red = Color(red: 1, green: 0, blue: 0), ink = Color(red: 0.039, green: 0.039, blue: 0.039)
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

#Preview("Light") {
    LinkPreviewExample()
}

#Preview("Dark") {
    LinkPreviewExample()
        .preferredColorScheme(.dark)
}

// MARK: - Piece motion
//
// The SwiftPieces motion language: shared spring tokens and gesture physics, with the same values in every
// piece. Each piece carries a copy of only the parts it uses, so this file stands alone. Generated from
// registry/foundation/PieceMotion.swift in the SwiftPieces repo; edit it there, not here.
// swiftpieces-motion: 1.1.0 (core, follow, pressMath, press, pressStyle)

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
// swiftpieces-liquid: 1.9.0 (liquid, squircle)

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

// swiftpieces-liquid: end
