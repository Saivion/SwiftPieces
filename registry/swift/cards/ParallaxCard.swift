// swiftpieces:
// title: Parallax Card
// description: An image card whose picture drifts slower than the scroll while a liquid glass caption panel drifts slower still, so the card reads in layers. The trailing glyph is a glass bubble joined to the panel by a liquid neck; a press lifts the card with a deeper shadow and the bubble leans toward its arrow, thinning the neck. The caption is composed from eyebrow, title, metadata, and trailing glyph slots.
// category: cards
// minIOSVersion: "17.0"
// version: "2.2.0"
// pro: hero-expand
// tags: [card, parallax, image, scroll, press, caption]

import SwiftUI

/// Image card with two-layer scroll parallax, press-to-lift, and a slotted liquid glass caption.
///
/// The caption is a glass panel inset over the bottom of the picture, and the trailing glyph a round glass bubble
/// resting joined to it, so a liquid neck holds the two together as one surface.
///
/// - Parameters:
///   - image: The picture to show, scaled to fill.
///   - eyebrow: Optional small uppercase line above the title, for a category or date.
///   - title: Title drawn in the caption.
///   - metadata: Optional short facts shown in a dot-separated row under the title.
///   - trailingSymbol: Optional SF Symbol drawn in a glass bubble joined to the caption's trailing end, for example "arrow.up.right".
///   - height: Card height.
///   - parallax: How far the image drifts, as a fraction of `height` on each side. The caption drifts at a third of that. 0 disables the effect.
///   - cornerRadius: Corner radius of the card.
///   - style: Caption treatment and colors. `.standard` is a neutral glass panel whose ink follows the appearance; `.scrim` puts white text over a darkened bottom edge.
///   - action: Optional tap handler. When set, the card lifts on press and reads as a button.
public struct ParallaxCard: View {
    /// How the caption sits on the picture, and its colors.
    public struct Style: Sendable {
        /// Caption treatment.
        public enum Caption: Sendable {
            /// An inset liquid glass panel that drifts over the picture.
            case block
            /// White text over a bottom scrim, for busy photos that should stay edge to edge. The trailing bubble is
            /// dark glass.
            case scrim
        }

        /// Caption treatment.
        public var caption: Caption
        /// The glass tint of the caption panel and its trailing bubble. `.clear`, the default, leaves them neutral
        /// glass; pass a colour only when it means something, with `captionInk` set to an ink that reads on it.
        /// Ignored for `.scrim`.
        public var captionFill: Color
        /// Text and glyph color in the caption panel. The default follows the appearance, dark in light mode and near
        /// white in dark, as text on neutral glass does. Ignored for `.scrim`, which is always white.
        public var captionInk: Color
        /// Resting shadow strength in light mode; dark mode uses about three times this.
        public var shadowOpacity: Double

        public init(
            caption: Caption = .block,
            captionFill: Color = .clear,
            captionInk: Color = Color(uiColor: UIColor { @Sendable traits in
                traits.userInterfaceStyle == .dark ? UIColor(red: 0.98, green: 0.98, blue: 0.98, alpha: 1) : UIColor(red: 0.039, green: 0.039, blue: 0.039, alpha: 1)
            }),
            shadowOpacity: Double = 0.1
        ) {
            self.caption = caption
            self.captionFill = captionFill
            self.captionInk = captionInk
            self.shadowOpacity = shadowOpacity
        }

        /// House default: a neutral glass panel with ink that follows the appearance.
        public static let standard = Style()
        /// White caption over a bottom scrim.
        public static let scrim = Style(caption: .scrim)
    }

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.colorScheme) private var colorScheme

    private let image: Image
    private let eyebrow: String?
    private let title: String
    private let metadata: [String]
    private let trailingSymbol: String?
    private let height: CGFloat
    private let parallax: CGFloat
    private let cornerRadius: CGFloat
    private let style: Style
    private let action: (() -> Void)?

    public init(image: Image, eyebrow: String? = nil, title: String, metadata: [String] = [], trailingSymbol: String? = nil, height: CGFloat = 240, parallax: CGFloat = 0.25, cornerRadius: CGFloat = 26, style: Style = .standard, action: (() -> Void)? = nil) {
        self.image = image
        self.eyebrow = eyebrow
        self.title = title
        self.metadata = metadata
        self.trailingSymbol = trailingSymbol
        self.height = height
        self.parallax = parallax
        self.cornerRadius = cornerRadius
        self.style = style
        self.action = action
    }

    private var shadow: Double { min(style.shadowOpacity * (colorScheme == .dark ? 3 : 1), 1) }

    public var body: some View {
        if let action {
            Button(action: action) { card }
                .buttonStyle(Lift())
        } else {
            card
        }
    }

    /// Position of the card within the scroll viewport, -1 (entering at the bottom) to 1 (leaving at the top).
    nonisolated private static func progress(_ proxy: GeometryProxy) -> CGFloat {
        let frame = proxy.frame(in: .scrollView)
        let viewport = proxy.bounds(of: .scrollView)?.height ?? frame.height
        let raw = (frame.midY - viewport / 2) / max((viewport + frame.height) / 2, 1)
        return min(max(raw, -1), 1)
    }

    private var card: some View {
        let travel = reduceMotion ? 0 : height * parallax
        let tightens = !reduceMotion
        return Color.clear
            .frame(height: height)
            .overlay {
                image
                    .resizable()
                    .scaledToFill()
                    // Oversize the image by the maximum drift so the edges never show through.
                    .frame(height: height + travel * 2)
                    .visualEffect { content, proxy in
                        content.offset(y: -Self.progress(proxy) * travel)
                    }
                    .accessibilityHidden(true)
            }
            .overlay(alignment: .bottom) {
                if style.caption == .scrim {
                    // The scrim is tallest when the card is centered and tightens as it leaves the viewport. Squaring the
                    // progress eases it through the center instead of turning there on a sharp corner.
                    LinearGradient(colors: [.clear, .black.opacity(0.72)], startPoint: .top, endPoint: .bottom)
                        .frame(height: height * 0.6)
                        .visualEffect { content, proxy in
                            let progress = Self.progress(proxy)
                            return content.scaleEffect(y: tightens ? 1.3 - 0.4 * progress * progress : 1, anchor: .bottom)
                        }
                        .accessibilityHidden(true)
                }
            }
            .overlay(alignment: .bottomLeading) {
                Caption(eyebrow: eyebrow, title: title, metadata: metadata, trailingSymbol: trailingSymbol, cornerRadius: cornerRadius, style: style)
                    .visualEffect { content, proxy in
                        content.offset(y: -Self.progress(proxy) * travel / 3)
                    }
            }
            .clipShape(.rect(cornerRadius: cornerRadius, style: .continuous))
            .modifier(PressShade())
            // Cast by the card's outline alone: the glass caption draws in its own layer and would take the card's
            // shadow as a dark halo over the picture.
            .background { CardShadow(cornerRadius: cornerRadius, strength: shadow) }
            .fontWeight(.medium)
            .accessibilityElement(children: .combine)
    }

    /// The caption slots, on a glass panel or as white text over the scrim, with the trailing glyph in a glass bubble
    /// joined to them. Reads the press state from the button style.
    private struct Caption: View {
        @Environment(\.accessibilityReduceMotion) private var reduceMotion
        @Environment(\.colorScheme) private var colorScheme
        @Environment(\.parallaxCardPressed) private var pressed
        let eyebrow: String?
        let title: String
        let metadata: [String]
        let trailingSymbol: String?
        let cornerRadius: CGFloat
        let style: Style

        var body: some View {
            let block = style.caption == .block
            let tint = block && style.captionFill != .clear ? style.captionFill : nil
            PieceLiquidGroup {
                // The panel and the bubble rest joined, so a liquid neck holds them together as one surface.
                HStack(alignment: .center, spacing: block ? PieceLiquid.joined : 12) {
                    if block {
                        slots(block: true)
                            .padding(16)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            // Concentric with the card: its corner less the inset.
                            .pieceLiquid(RoundedRectangle(cornerRadius: max(cornerRadius - 10, 12), style: .continuous), tint: tint, interactive: false)
                    } else {
                        // Over the scrim the text stays on the picture; only the bubble is glass.
                        slots(block: false)
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }
                    if let trailingSymbol {
                        bubble(trailingSymbol, tint: tint)
                    }
                }
            }
            .foregroundStyle(block ? style.captionInk : .white)
            .padding(block ? 10 : 20)
            // Over the scrim the bubble is dark glass, so the white arrow reads on the fallback material too.
            .environment(\.colorScheme, block ? colorScheme : .dark)
        }

        private func slots(block: Bool) -> some View {
            VStack(alignment: .leading, spacing: 3) {
                if let eyebrow {
                    Text(eyebrow.uppercased())
                        .font(.caption2.weight(.medium))
                        .tracking(1)
                        .opacity(block ? 0.62 : 0.8)
                }
                Text(title)
                    .font(.system(.title2, weight: .medium))
                    .tracking(-0.6)
                    .lineLimit(2)
                if !metadata.isEmpty {
                    HStack(spacing: 6) {
                        ForEach(Array(metadata.enumerated()), id: \.offset) { index, item in
                            if index > 0 {
                                Circle().frame(width: 3, height: 3).opacity(0.6)
                            }
                            Text(item)
                        }
                    }
                    .font(.subheadline.weight(.medium))
                    .opacity(block ? 0.62 : 0.85)
                    .lineLimit(1)
                }
            }
        }

        /// The trailing glyph on a round glass bubble. Pressed, the bubble leans 2pt toward its arrow, so the neck to the
        /// panel thins as if the arrow were pulling it out.
        private func bubble(_ symbol: String, tint: Color?) -> some View {
            let motion = PieceMotion(reduceMotion: reduceMotion)
            let lean: CGFloat = pressed && !reduceMotion ? 2 : 0
            return Image(systemName: symbol)
                .font(.subheadline.weight(.medium))
                .frame(width: 44, height: 44)
                .pieceLiquid(.circle, tint: tint, interactive: false)
                .offset(x: lean, y: -lean)
                // The bubble follows the card one rank behind on whichever spring the card is on: the tight press going
                // down, so it never bounces under the finger, and the elastic release coming back.
                .animation(pressed ? motion.follow(PieceMotion.tight, rank: 1) : motion.follow(rank: 1), value: pressed)
                .accessibilityHidden(true)
        }
    }

    /// Reduce Motion: a pressed card keeps its size and dims instead (brightens in dark mode, where the shadow barely
    /// shows). On the card, not its shadow, which stays dark. Reads the press from the button style.
    private struct PressShade: ViewModifier {
        @Environment(\.accessibilityReduceMotion) private var reduceMotion
        @Environment(\.colorScheme) private var colorScheme
        @Environment(\.parallaxCardPressed) private var pressed

        func body(content: Content) -> some View {
            content.brightness(pressed && reduceMotion ? (colorScheme == .dark ? 0.1 : -0.08) : 0)
        }
    }

    /// The card's shadow, from its outline. Pressed, it deepens and spreads; it reads the press from the button style.
    private struct CardShadow: View {
        let cornerRadius: CGFloat
        let strength: Double
        @Environment(\.parallaxCardPressed) private var pressed

        var body: some View {
            // A point inside the card's edge, so the fill casting the shadow never darkens the picture's antialiased rim.
            RoundedRectangle(cornerRadius: max(cornerRadius - 1, 0), style: .continuous)
                .fill(.black)
                .padding(1)
                .shadow(color: .black.opacity(pressed ? min(strength * 1.6, 1) : strength), radius: pressed ? 22 : 14, y: pressed ? 12 : 8)
        }
    }

    /// Press-to-lift: the card rises to 1.02 instead of sinking, its shadow deepens, and the trailing bubble leans toward
    /// its arrow a beat later, then everything springs back. It follows `isPressed`, so a scroll that takes over the
    /// touch settles the card the same way and nothing stays lifted.
    private struct Lift: ButtonStyle {
        @Environment(\.accessibilityReduceMotion) private var reduceMotion

        func makeBody(configuration: Configuration) -> some View {
            let motion = PieceMotion(reduceMotion: reduceMotion)
            let pressed = configuration.isPressed
            configuration.label
                // The shade and the shadow read this; under Reduce Motion the card keeps its size.
                .environment(\.parallaxCardPressed, pressed)
                .scaleEffect(pressed && !reduceMotion ? 1.02 : 1)
                .animation(pressed ? motion.press : motion.release, value: pressed)
        }
    }
}

private struct ParallaxCardPressedKey: EnvironmentKey {
    static let defaultValue = false
}

fileprivate extension EnvironmentValues {
    var parallaxCardPressed: Bool {
        get { self[ParallaxCardPressedKey.self] }
        set { self[ParallaxCardPressedKey.self] = newValue }
    }
}

// MARK: - Example

/// Walking routes: each picture is a flat composition in the subtle palette (pastels in light, deep muted tones in dark)
/// with a cropped giant word in the appearance's ink, under a neutral glass caption.
private struct ParallaxCardExample: View {
    @Environment(\.colorScheme) private var colorScheme
    @State private var art: [Int: Image] = [:]

    private struct Walk {
        let name: String
        let word: String
        let facts: [String]
        /// The ground and the disc, as indices into the subtle palette.
        let sky: Int
        let sun: Int
    }

    /// The subtle palette: blush, mist, cream, teal, lilac and peach. Pastels in light, deep muted tones in dark.
    private static let lightPalette: [UInt32] = [0xFFD9DC, 0xD8E4F3, 0xF4EAD2, 0xD3EFE8, 0xEAD8F4, 0xF9DFCF]
    private static let darkPalette: [UInt32] = [0x4A2326, 0x26303D, 0x3D3625, 0x213A35, 0x362A3E, 0x3F2D24]

    private static func color(_ hex: UInt32) -> Color {
        Color(red: Double((hex >> 16) & 0xFF) / 255, green: Double((hex >> 8) & 0xFF) / 255, blue: Double(hex & 0xFF) / 255)
    }

    private let walks = [
        Walk(name: "Alfama at dusk", word: "ALFAMA", facts: ["3.2 km", "1 h 10 min"], sky: 1, sun: 0),
        Walk(name: "River to Belém", word: "BELÉM", facts: ["6.8 km", "2 h"], sky: 3, sun: 2),
        Walk(name: "Graça viewpoints", word: "GRAÇA", facts: ["2.1 km", "45 min"], sky: 4, sun: 1),
        Walk(name: "Chiado bookshops", word: "CHIADO", facts: ["1.6 km", "40 min"], sky: 0, sun: 5)
    ]

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                ForEach(Array(walks.enumerated()), id: \.offset) { index, walk in
                    ParallaxCard(
                        image: art[index] ?? Image(systemName: "square"),
                        eyebrow: "Walk 0\(index + 1)",
                        title: walk.name,
                        metadata: walk.facts,
                        trailingSymbol: "arrow.up.right",
                        height: 250
                    ) {}
                }
            }
            .padding(20)
        }
        .background(colorScheme == .dark ? Color(red: 0.071, green: 0.071, blue: 0.071) : Color(red: 0.961, green: 0.961, blue: 0.961))
        // The art is drawn for the appearance, so it is drawn again when the appearance changes.
        .task(id: colorScheme) { render() }
    }

    @MainActor
    private func render() {
        let dark = colorScheme == .dark
        let palette = dark ? Self.darkPalette : Self.lightPalette
        let ink = Self.color(dark ? 0xFAFAFA : 0x0A0A0A)
        for (index, walk) in walks.enumerated() {
            let renderer = ImageRenderer(content: Artwork(word: walk.word, sky: Self.color(palette[walk.sky]), sun: Self.color(palette[walk.sun]), ink: ink))
            renderer.scale = 3
            if let image = renderer.uiImage { art[index] = Image(uiImage: image) }
        }
    }

    /// A flat composition: a soft colour ground, one large disc in another, and a giant word cropped by the bottom edge.
    private struct Artwork: View {
        let word: String
        let sky: Color
        let sun: Color
        let ink: Color

        var body: some View {
            ZStack(alignment: .topLeading) {
                sky
                Circle()
                    .fill(sun)
                    .frame(width: 190, height: 190)
                    .offset(x: 196, y: 10)
                Text(word)
                    .font(.system(size: 128, weight: .regular))
                    .tracking(-6)
                    .foregroundStyle(ink)
                    .fixedSize()
                    .offset(x: -8, y: 24)
            }
            .frame(width: 400, height: 340)
            .clipped()
        }
    }
}

#Preview("Light") {
    ParallaxCardExample()
        .preferredColorScheme(.light)
}

#Preview("Dark") {
    ParallaxCardExample()
        .preferredColorScheme(.dark)
}

// MARK: - Piece motion
//
// The SwiftPieces motion language: shared spring tokens and gesture physics, with the same values in every
// piece. Each piece carries a copy of only the parts it uses, so this file stands alone. Generated from
// registry/foundation/PieceMotion.swift in the SwiftPieces repo; edit it there, not here.
// swiftpieces-motion: 1.1.0 (core, follow)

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

// swiftpieces-motion: end

// MARK: - Piece liquid
//
// The SwiftPieces liquid glass language: glass shapes that merge through a neck, bubbles that bud out of
// and melt back into each other, and the frosted fallback before iOS 26. Each piece carries a copy of only
// the parts it uses, so this file stands alone. Generated from registry/foundation/PieceLiquid.swift in the
// SwiftPieces repo; edit it there, not here. The rules are in LIQUID_GLASS.md.
// swiftpieces-liquid: 1.9.0 (liquid)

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

// swiftpieces-liquid: end
