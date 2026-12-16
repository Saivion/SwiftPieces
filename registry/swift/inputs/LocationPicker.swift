// swiftpieces:
// title: Location Picker
// description: "A map picker for delivery, rides, events and listings: drag the map under a fixed ink pin that lifts while the map moves and, when it settles, drops and presses into place with a light tap, the address under it is looked up after a short pause with stale answers cancelled and recent ones cached. The chrome over the map is liquid glass: a floating glass card shows the street and locality, morphing letter by letter as it changes (a dropped pin with coordinates where there is no address, and a Retry bubble that pinches off its end when the lookup fails), the glass locate button asks for location only when tapped and flies to you, and the ink Confirm button buds down out of the card once the spot has its answer and melts back into it while the map moves."
// category: inputs
// minIOSVersion: "17.0"
// version: "1.2.0"
// added: "2026-09-29"
// pro: detent-sheet
// tags: [location, map, pin, mapkit, geocoding, delivery, address, corelocation]
// infoPlist: { NSLocationWhenInUseUsageDescription: "Shows where you are so you can pick a spot on the map." }

import Contacts
import CoreLocation
import MapKit
import SwiftUI

/// A map you drag under a fixed pin to choose an exact spot, with the address of wherever the pin lands.
///
/// The pin stays in the middle of the visible map. While the map moves it lifts and its shadow spreads; when the
/// map settles it drops and presses into place, `selection` is set to the coordinate, and the address is looked up
/// after a short pause. A newer settle cancels the lookup in flight, so an address never lands on the wrong spot,
/// and recent answers are cached by position (about 5 m), so nudging back costs no request. Location permission is
/// only requested when the locate button is tapped.
///
/// ```swift
/// @State private var place: LocationPicker.Place?
///
/// LocationPicker(selection: $place, initialCenter: store.coordinate) { place in
///     order.dropOff = place
/// }
/// ```
///
/// - Parameters:
///   - selection: The picked place. Set when the pin settles (coordinate only) and again when its address arrives. Setting it from outside moves the map there; a place that already has an address is shown without a lookup.
///   - initialCenter: Where the map starts when `selection` is `nil`. `nil` starts at the person's location when the app already has permission, otherwise in central Lisbon.
///   - span: How much map shows around the pin at first, in meters across. Defaults to 500, street level.
///   - showsLocationButton: Shows the locate button in the top trailing corner. It asks for When In Use permission on its first tap, never before.
///   - geocoder: Where addresses come from. `.mapKit` (the default) uses `MKReverseGeocodingRequest` on iOS 26 and the system geocoder before it. Pass your own for a backend, previews or tests.
///   - messages: The card's copy. Defaults are localizable through your String Catalog; replace any line, for example `confirm` with "Deliver here".
///   - style: Colors, the card's corner radius and the map's look. Defaults to the SwiftPieces house palette, adapting to light and dark, with the ink pin and Confirm.
///   - onConfirm: Called with the place when Confirm is tapped. Tapped while the address is still on its way, Confirm waits for it (up to four seconds) and then hands over what it has. `nil` hides the button, for pickers inside your own form.
public struct LocationPicker: View {
    // MARK: Public types

    /// A spot on the map and, once it is known, its address. `coordinate` is always where the pin points; the
    /// address parts describe the nearest address the geocoder found, and are `nil` where there is none (open
    /// water, a field) or while the lookup is still running.
    public struct Place: Hashable, Sendable, Codable {
        /// Latitude of the pin, in degrees.
        public let latitude: CLLocationDegrees
        /// Longitude of the pin, in degrees.
        public let longitude: CLLocationDegrees
        /// The street line with the house number, formatted for the country, such as "Rua da Prata 79" or "19 W 33rd St", or the place's name where there is no street. `nil` when the spot has no address.
        public let title: String?
        /// The locality line, such as "1100-414 Lisboa" or "New York NY 10001". The country is added when it is not the device's own.
        public let subtitle: String?
        /// Postal or ZIP code.
        public let postalCode: String?
        /// City, town or locality.
        public let locality: String?
        /// State, province or region, as the country abbreviates it ("NY", "ON").
        public let administrativeArea: String?
        /// ISO 3166-1 alpha-2 country code in upper case, such as "PT".
        public let countryCode: String?
        /// The whole address on one line, formatted for its country and ending with the country.
        public let formatted: String?

        /// Builds a place. `formatted` is the title and subtitle joined when you leave it `nil`.
        public init(coordinate: CLLocationCoordinate2D, title: String? = nil, subtitle: String? = nil, postalCode: String? = nil, locality: String? = nil, administrativeArea: String? = nil, countryCode: String? = nil, formatted: String? = nil) {
            self.latitude = coordinate.latitude
            self.longitude = coordinate.longitude
            self.title = title.nonBlank
            self.subtitle = subtitle.nonBlank
            self.postalCode = postalCode.nonBlank
            self.locality = locality.nonBlank
            self.administrativeArea = administrativeArea.nonBlank
            self.countryCode = countryCode.nonBlank?.uppercased()
            self.formatted = formatted.nonBlank ?? [self.title, self.subtitle].compactMap(\.self).joined(separator: ", ").nonBlank
        }

        /// Where the pin points.
        public var coordinate: CLLocationCoordinate2D {
            CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
        }

        /// `true` once an address was found for the spot.
        public var hasAddress: Bool { title != nil }

        /// The same address, pinned at `coordinate`.
        func pinned(at coordinate: CLLocationCoordinate2D) -> Place {
            Place(coordinate: coordinate, title: title, subtitle: subtitle, postalCode: postalCode, locality: locality, administrativeArea: administrativeArea, countryCode: countryCode, formatted: formatted)
        }
    }

    /// Turns the pin's coordinate into a place. The picker waits briefly after the map settles, cancels a lookup
    /// whose spot is no longer under the pin, and caches recent answers, so your lookup runs once per real stop.
    public struct Geocoder: Sendable {
        /// Returns the address nearest to `coordinate`. Return a place without a `title` when there is no address
        /// (open water, say); throw when the lookup fails (offline, throttled), which shows Retry on the card.
        public var lookup: @MainActor @Sendable (_ coordinate: CLLocationCoordinate2D) async throws -> Place

        public init(lookup: @escaping @MainActor @Sendable (_ coordinate: CLLocationCoordinate2D) async throws -> Place) {
            self.lookup = lookup
        }

        /// MapKit: `MKReverseGeocodingRequest` on iOS 26, the system geocoder on iOS 17 to 25. Answers come in the
        /// device's language. Cancelling a lookup cancels its request.
        public static var mapKit: Geocoder {
            Geocoder { try await PickerGeocoding.reverse($0) }
        }
    }

    /// The picker's copy. Every default goes through `String(localized:)`, so it can be translated in your String
    /// Catalog, and any line can be replaced: `.init(confirm: "Deliver here")`.
    public struct Messages: Sendable {
        /// What VoiceOver calls the address readout.
        public var selectedLocation: String
        /// Second line on the card while the map moves.
        public var locating: String
        /// Title for a spot without an address. The coordinates show under it.
        public var droppedPin: String
        /// Title when the address lookup fails. The coordinates show under it, and Confirm still works.
        public var lookupFailed: String
        /// The Retry button on a failed lookup.
        public var retry: String
        /// The primary button.
        public var confirm: String
        /// The locate button's label, and the matching VoiceOver action.
        public var useMyLocation: String
        /// Alert title when location access is off or restricted.
        public var locationOff: String
        /// Alert message when location access is turned off for the app.
        public var locationOffDetail: String
        /// Alert message when location access is restricted on the device, which the person may not be able to change.
        public var locationRestricted: String
        /// The alert button that opens the app's settings.
        public var settings: String
        /// The alert button that keeps location off.
        public var notNow: String
        /// Announced when the person's location can't be found.
        public var locationUnavailable: String

        /// Pass only the lines you want to change.
        public init(
            selectedLocation: String = String(localized: "Selected location", comment: "Location picker: VoiceOver label of the address readout"),
            locating: String = String(localized: "Locating\u{2026}", comment: "Location picker: card line while the map moves"),
            droppedPin: String = String(localized: "Dropped pin", comment: "Location picker: title for a spot without an address"),
            lookupFailed: String = String(localized: "Couldn\u{2019}t find the address", comment: "Location picker: title when the address lookup fails"),
            retry: String = String(localized: "Retry", comment: "Location picker: button that looks up the address again"),
            confirm: String = String(localized: "Confirm location", comment: "Location picker: primary button"),
            useMyLocation: String = String(localized: "Use my location", comment: "Location picker: locate button"),
            locationOff: String = String(localized: "Location is off", comment: "Location picker: alert title when location access is off"),
            locationOffDetail: String = String(localized: "Allow location access in Settings to jump to where you are. You can still drag the map to any spot.", comment: "Location picker: alert message when location access is denied"),
            locationRestricted: String = String(localized: "Location access is restricted on this device. You can still drag the map to any spot.", comment: "Location picker: alert message when location access is restricted"),
            settings: String = String(localized: "Settings", comment: "Location picker: alert button that opens Settings"),
            notNow: String = String(localized: "Not now", comment: "Location picker: alert button that keeps location off"),
            locationUnavailable: String = String(localized: "Couldn\u{2019}t find your location", comment: "Location picker: announced when locating fails")
        ) {
            self.selectedLocation = selectedLocation
            self.locating = locating
            self.droppedPin = droppedPin
            self.lookupFailed = lookupFailed
            self.retry = retry
            self.confirm = confirm
            self.useMyLocation = useMyLocation
            self.locationOff = locationOff
            self.locationOffDetail = locationOffDetail
            self.locationRestricted = locationRestricted
            self.settings = settings
            self.notNow = notNow
            self.locationUnavailable = locationUnavailable
        }

        public static var standard: Messages { Messages() }
    }

    /// Colors and shape. `.standard` is the house palette.
    public struct Style: Sendable {
        /// The glass tint of the address card, Retry and the locate button. `.clear`, the default, leaves them neutral glass.
        public var surface: Color
        /// The address and glyphs.
        public var label: Color
        /// The locality line, coordinates and "Locating".
        public var secondaryLabel: Color
        /// The loading bars while the first address loads.
        public var field: Color
        /// The pin's head: the one accent on the map.
        public var pin: Color
        /// The pin's centre dot and stem, and the mark at the exact spot.
        public var pinInk: Color
        /// The glass tint of the Confirm button.
        public var confirm: Color
        /// Text and the spinner on `confirm`.
        public var confirmInk: Color
        /// The card's corner radius.
        public var cornerRadius: CGFloat
        /// Shows the map's points of interest (shops, stations, landmarks). Off by default, so the pin and the
        /// streets read first.
        public var showsPointsOfInterest: Bool
        /// Draws the map with muted colors, so the pin and the card stand out. On by default.
        public var mutesMap: Bool

        /// Pass only what you want to change; `nil` keeps the house palette value.
        public init(surface: Color? = nil, label: Color? = nil, secondaryLabel: Color? = nil, field: Color? = nil, pin: Color? = nil, pinInk: Color? = nil, confirm: Color? = nil, confirmInk: Color? = nil, cornerRadius: CGFloat = 26, showsPointsOfInterest: Bool = false, mutesMap: Bool = true) {
            self.surface = surface ?? .clear
            self.label = label ?? pickerColor(light: 0x0A0A0A, dark: 0xFAFAFA)
            self.secondaryLabel = secondaryLabel ?? pickerColor(light: 0x404040, dark: 0xA6A49F)
            self.field = field ?? pickerColor(light: 0xE9E9E9, dark: 0x3A3A3A)
            self.pin = pin ?? pickerColor(light: 0x0A0A0A, dark: 0xFAFAFA)
            self.pinInk = pinInk ?? pickerColor(light: 0x737373, dark: 0x8C8C8C)
            self.confirm = confirm ?? pickerColor(light: 0x0A0A0A, dark: 0xFAFAFA)
            self.confirmInk = confirmInk ?? pickerColor(light: 0xFFFFFF, dark: 0x0A0A0A)
            self.cornerRadius = cornerRadius
            self.showsPointsOfInterest = showsPointsOfInterest
            self.mutesMap = mutesMap
        }

        public static let standard = Style()
    }

    // MARK: State

    private enum Phase: Equatable {
        /// Before the map first settles.
        case idle
        /// The pin settled; its address is on the way.
        case resolving
        /// The address arrived. A place without a title is a spot with no address.
        case resolved(Place)
        /// The lookup failed. The coordinate still counts.
        case failed
    }

    private enum LocationAlert: Equatable { case denied, restricted }

    /// One lookup: the settled coordinate and the attempt (Retry bumps it).
    private struct LookupKey: Equatable {
        let latitude: Double
        let longitude: Double
        let attempt: Int
        /// Started by Retry, so a failure is worth a haptic (a failed lookup after a pan is not).
        var isRetry = false

        var coordinate: CLLocationCoordinate2D { CLLocationCoordinate2D(latitude: latitude, longitude: longitude) }
    }

    /// Central Lisbon: where the map starts without a selection, an initial center or permission.
    nonisolated static let defaultCenter = CLLocationCoordinate2D(latitude: 38.7110, longitude: -9.1395)

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.openURL) private var openURL
    @ScaledMetric(relativeTo: .body) private var buttonSize: CGFloat = 44
    @ScaledMetric(relativeTo: .title3) private var titleBar: CGFloat = 13
    @ScaledMetric(relativeTo: .subheadline) private var subtitleBar: CGFloat = 10

    @Binding private var selection: Place?
    @State private var position: MapCameraPosition
    /// The camera as MapKit last reported it, for VoiceOver moves, zoom and the locate flight.
    @State private var tracked = PickerCamera()
    /// Lives for the picker's lifetime; its location manager is created on first use.
    @State private var locator = PickerLocator()
    /// Recent answers by rounded position, so a nudge back to a known spot needs no request.
    @State private var cache = PickerCache()
    @State private var phase: Phase = .idle
    @State private var isMoving = false
    /// The coordinate under the pin when the map last settled.
    @State private var settled: CLLocationCoordinate2D?
    /// The last address shown, kept dimmed on the card while the map moves and while the next address loads.
    @State private var lastTitle: String?
    @State private var lookupKey: LookupKey?
    @State private var attempt = 0
    @State private var confirmPending = false
    @State private var isLocating = false
    @State private var locateTask: Task<Void, Never>?
    /// Where a locate flight is heading, so the button can fill in once the pin lands on the person.
    @State private var locateTarget: CLLocationCoordinate2D?
    /// True from a flight's start (locate, VoiceOver, a new selection) until the camera next stops, so the pin it
    /// lifts rises on a snap; only a person moving the map lifts it with give.
    @State private var flying = false
    @State private var isAtUser = false
    @State private var alert: LocationAlert?
    /// The value this picker last wrote to `selection`, so its own writes are not taken for outside changes.
    @State private var written: Place?
    /// Announce the next address: the map was moved by the person, not by appearing. The card also holds its moving
    /// readout through that lookup instead of showing loading lines.
    @State private var announcesNext = false
    @State private var didAppear = false
    /// The card's tallest height so far, with Confirm's place under it. The map's center sits above it, and only
    /// grows, so the map never shifts as the card's text changes or as Confirm buds and melts.
    @State private var cardHeight: CGFloat = 0
    /// The glass card's own tallest height, so it keeps its size as the readout changes.
    @State private var panelHeight: CGFloat = 0
    /// Confirm and Retry: out while they can act, melted into the card while they can't.
    @State private var buds = PieceBuds()
    /// Retry's width, which the card gives up while Retry is out, and Confirm's height, which its place keeps.
    @State private var retryWidth: CGFloat = 80
    @State private var confirmHeight: CGFloat = 50
    /// Counts drops onto a new spot. `dropsFelt` catches up as the pin meets the ground, which plays the tap.
    @State private var dropTick = 0
    @State private var dropsFelt = 0
    /// Counts failed locate attempts, which shake the locate button on the beat of the error haptic.
    @State private var locateFails = 0
    @State private var confirmTick = 0
    @State private var retryTick = 0
    @State private var failTick = 0

    private let initialCenter: CLLocationCoordinate2D?
    private let span: CLLocationDistance
    private let showsLocationButton: Bool
    private let geocoder: Geocoder
    private let messages: Messages
    private let style: Style
    private let onConfirm: ((Place) -> Void)?

    public init(selection: Binding<Place?>, initialCenter: CLLocationCoordinate2D? = nil, span: CLLocationDistance = 500, showsLocationButton: Bool = true, geocoder: Geocoder = .mapKit, messages: Messages = .standard, style: Style = .standard, onConfirm: ((Place) -> Void)? = nil) {
        self._selection = selection
        self.initialCenter = initialCenter
        self.span = max(span, 50)
        self.showsLocationButton = showsLocationButton
        self.geocoder = geocoder
        self.messages = messages
        self.style = style
        self.onConfirm = onConfirm
        let center = selection.wrappedValue?.coordinate ?? initialCenter ?? Self.defaultCenter
        self._position = State(initialValue: .region(MKCoordinateRegion(center: center, latitudinalMeters: self.span, longitudinalMeters: self.span)))
    }

    private var motion: PieceMotion { PieceMotion(reduceMotion: reduceMotion) }
    /// The map's center sits in the middle of what the card leaves visible.
    private var mapBottomInset: CGFloat { cardHeight > 0 ? cardHeight + 12 : 0 }
    private var confirmEnabled: Bool { !isMoving && settled != nil && isEnabled }
    /// Confirm buds out of the card once the spot under the pin has its answer (an address, no address, or a failed
    /// lookup) and melts back into it while the map moves. A Retry, or a Confirm already waiting, keeps it out.
    private var confirmShown: Bool {
        guard onConfirm != nil, !isMoving, settled != nil else { return false }
        switch phase {
        case .resolved, .failed: return true
        case .resolving: return lookupKey?.isRetry == true || confirmPending
        case .idle: return false
        }
    }
    /// The bubbles that should be out: Retry while a lookup has failed and the map is still, and Confirm.
    private var shownBuds: [String] {
        (phase == .failed && !isMoving ? ["retry"] : []) + (confirmShown ? ["confirm"] : [])
    }
    /// The glass tint of the card, Retry and the locate button: `nil` for the default neutral glass.
    private var surfaceTint: Color? { style.surface == .clear ? nil : style.surface }
    private var mapStyle: MapStyle {
        .standard(elevation: .flat, emphasis: style.mutesMap ? .muted : .automatic, pointsOfInterest: style.showsPointsOfInterest ? .all : .excludingAll)
    }

    public var body: some View {
        map
            .overlay {
                PickerPin(isLifted: isMoving, byHand: !flying, drops: dropTick, style: style)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .padding(.bottom, mapBottomInset)
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
            }
            .overlay(alignment: .topTrailing) {
                if showsLocationButton {
                    // Its own glass: it sits too far from the card to ever merge with it.
                    PieceLiquidGroup { locateButton }
                        .padding(12)
                }
            }
            .overlay(alignment: .bottom) { card }
            .frame(minHeight: 320)
            // When both change in one update the first listed wins. An address arriving fades in unhurried; a lookup
            // starting clears the old state quickly. The card answers the map starting and stopping with a snap.
            .animation(phase == .resolving ? motion.dismiss : motion.reveal, value: phase)
            .animation(motion.snap, value: isMoving)
            .fontWeight(.medium)
            .sensoryFeedback(.impact(weight: .light), trigger: dropsFelt)
            .sensoryFeedback(.success, trigger: confirmTick)
            .sensoryFeedback(.selection, trigger: retryTick)
            .sensoryFeedback(.error, trigger: failTick)
            // The drop's tap lands as the pin meets the ground, not as it starts to fall. Reduce Motion has no fall.
            .task(id: dropTick) {
                guard dropsFelt != dropTick else { return }
                if !reduceMotion {
                    do { try await Task.sleep(for: .seconds(PickerPin.contact)) } catch { return }
                }
                dropsFelt = dropTick
            }
            // One lookup per settle. A new key (the map moved, or Retry) cancels the one in flight.
            .task(id: lookupKey) { await lookUp() }
            // A Confirm tapped while the address is on its way waits for it, but not forever.
            .task(id: confirmPending) {
                guard confirmPending else { return }
                try? await Task.sleep(for: .seconds(4))
                guard !Task.isCancelled, confirmPending else { return }
                confirmPending = false
                deliver()
            }
            .onChange(of: selection) { _, new in selectionChanged(to: new) }
            .onChange(of: dynamicTypeSize) { _, _ in
                cardHeight = 0
                panelHeight = 0
            }
            // Retry and Confirm bud out of the card as they become useful and melt back into it as they stop being so.
            .onChange(of: shownBuds) { old, new in
                let leaving = old.filter { !new.contains($0) }, arriving = new.filter { !old.contains($0) }
                Task {
                    if !leaving.isEmpty { await buds.gather(leaving, reduceMotion: reduceMotion) }
                    if !arriving.isEmpty { await buds.bloom(arriving, reduceMotion: reduceMotion) }
                }
            }
            .onAppear(perform: appear)
            .onDisappear {
                locateTask?.cancel()
                locateTask = nil
                isLocating = false
            }
            .alert(messages.locationOff, isPresented: alertShown, presenting: alert) { kind in
                if kind == .denied {
                    Button(messages.settings) {
                        if let url = URL(string: UIApplication.openSettingsURLString) { openURL(url) }
                    }
                    Button(messages.notNow, role: .cancel) {}
                }
            } message: { kind in
                Text(kind == .denied ? messages.locationOffDetail : messages.locationRestricted)
            }
    }

    // MARK: Map

    private var map: some View {
        Map(position: $position, interactionModes: [.pan, .zoom]) {
            if locator.isAuthorized {
                UserAnnotation()
            }
        }
        .mapStyle(mapStyle)
        .mapControls {}
        // MapKit centers the camera in its safe area, so the inset puts the camera's center (and the legal
        // notice) above the card, exactly where the pin overlay sits.
        .safeAreaPadding(.bottom, mapBottomInset)
        .onMapCameraChange(frequency: .continuous) { cameraChanged($0, ended: false) }
        .onMapCameraChange(frequency: .onEnd) { cameraChanged($0, ended: true) }
    }

    // MARK: Card

    /// The glass over the map's bottom edge: the address card, Retry joined to its end while a lookup has failed, and
    /// Confirm resting apart below it. Confirm's place keeps its height while Confirm is away, so the map's center
    /// never moves as it buds and melts.
    private var card: some View {
        PieceLiquidGroup {
            VStack(spacing: PieceLiquid.apart) {
                // Above Confirm, so Confirm at home sits under it on the frosted glass before iOS 26, which doesn't merge.
                panel.zIndex(1)
                if onConfirm != nil {
                    confirmSlot
                }
            }
        }
        .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { height in
            if height > cardHeight + 0.5 { cardHeight = height }
        }
        .frame(maxWidth: 560)
        .padding(.horizontal, 12)
        .padding(.bottom, 12)
        .dynamicTypeSize(...DynamicTypeSize.accessibility3)
    }

    /// The address card, a glass panel that keeps its tallest size so nothing jumps as the text changes. While Retry
    /// is out the card gives up that much of its width at the trailing end, so Retry pinches off it on a liquid neck.
    private var panel: some View {
        let shape = RoundedRectangle(cornerRadius: style.cornerRadius, style: .continuous)
        return readout
            .padding(16)
            .frame(maxWidth: .infinity, minHeight: panelHeight, alignment: .topLeading)
            .pieceLiquid(shape, tint: surfaceTint, interactive: false)
            .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { height in
                if height > panelHeight + 0.5 { panelHeight = height }
            }
            .padding(.trailing, buds.isOut("retry") ? retryWidth + PieceLiquid.joined : 0)
            // Behind the card, so Retry at home sits under it on the frosted glass before iOS 26.
            .background(alignment: .trailing) {
                if buds.contains("retry") { retryButton }
            }
    }

    /// Street and locality, or the moving, loading, no-address and failed states. Every state keeps the same two
    /// lines, so the card never jumps.
    private var readout: some View {
        let large = dynamicTypeSize.isAccessibilitySize
        return VStack(alignment: .leading, spacing: 2) {
            switch display {
            case .loading:
                bar(font: .title3.weight(.medium), height: titleBar, fraction: 0.62)
                bar(font: .subheadline.weight(.medium), height: subtitleBar, fraction: 0.4)
            case let .text(title, subtitle, dimmed):
                line(title, font: .title3.weight(.medium), large: large, shrinks: true)
                    .foregroundStyle(style.label)
                    .opacity(dimmed ? 0.35 : 1)
                line(subtitle, font: .subheadline.weight(.medium).monospacedDigit(), large: large, shrinks: false)
                    .foregroundStyle(style.secondaryLabel)
                    // "Locating…" breathes once the pin is down and the lookup runs; it holds steady while the map moves.
                    .modifier(PickerPulse(isActive: dimmed && !isMoving))
            }
        }
        .multilineTextAlignment(.leading)
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(messages.selectedLocation)
        .accessibilityValue(spokenValue)
        .accessibilityHint(String(localized: "Swipe up or down for actions that move the map.", comment: "Location picker: VoiceOver hint of the address readout"))
        .accessibilityActions {
            Button(String(localized: "Move north", comment: "Location picker: VoiceOver action")) { nudge(north: 1, east: 0) }
            Button(String(localized: "Move south", comment: "Location picker: VoiceOver action")) { nudge(north: -1, east: 0) }
            Button(String(localized: "Move east", comment: "Location picker: VoiceOver action")) { nudge(north: 0, east: 1) }
            Button(String(localized: "Move west", comment: "Location picker: VoiceOver action")) { nudge(north: 0, east: -1) }
            Button(String(localized: "Zoom in", comment: "Location picker: VoiceOver action")) { zoom(by: 0.5) }
            Button(String(localized: "Zoom out", comment: "Location picker: VoiceOver action")) { zoom(by: 2) }
            if showsLocationButton {
                Button(messages.useMyLocation) { locate() }
            }
            if phase == .failed {
                Button(messages.retry) { retry() }
            }
        }
    }

    /// One line of the readout. It morphs letter by letter as it changes, so a nudge along a street moves only the
    /// house number. A line too long for the card, or any line at accessibility sizes, shrinks or wraps instead,
    /// which a morph can't, and blurs across.
    @ViewBuilder
    private func line(_ text: String, font: Font, large: Bool, shrinks: Bool) -> some View {
        let plain = ZStack(alignment: .leading) {
            Text(text)
                .font(font)
                .lineLimit(large ? 3 : 1)
                .minimumScaleFactor(shrinks && !large ? 0.8 : 1)
                .id(text)
                .transition(motion.swap)
        }
        if large {
            plain
        } else {
            ViewThatFits(in: .horizontal) {
                PieceMorphText(text: text, font: font)
                plain
            }
        }
    }

    /// A loading bar with the height of a line of `font`, so the card keeps its size while the address loads.
    private func bar(font: Font, height: CGFloat, fraction: CGFloat) -> some View {
        Text(verbatim: "Ag")
            .font(font)
            .hidden()
            .frame(maxWidth: .infinity, alignment: .leading)
            .overlay(alignment: .leading) {
                GeometryReader { proxy in
                    Capsule()
                        .fill(style.field)
                        .frame(width: proxy.size.width * fraction, height: height)
                        .frame(maxHeight: .infinity)
                }
            }
            .modifier(PickerPulse())
    }

    private enum Display {
        case loading
        case text(String, String, dimmed: Bool)
    }

    private var display: Display {
        if isMoving {
            return .text(lastTitle ?? messages.droppedPin, messages.locating, dimmed: true)
        }
        switch phase {
        case .idle:
            return .loading
        case .resolving:
            // What the card showed while the map moved (the last address, or "Dropped pin" before one was found) stays
            // dimmed until the next address arrives, so the readout changes once per move. Loading lines only stand in
            // for the first lookup, which no move preceded, and for Retry, where the old street would mislead.
            if lookupKey?.isRetry != true, let held = lastTitle ?? (announcesNext ? messages.droppedPin : nil) {
                return .text(held, messages.locating, dimmed: true)
            }
            return .loading
        case .resolved(let place):
            if let title = place.title {
                return .text(title, place.subtitle ?? PickerFormat.coordinates(place.coordinate), dimmed: false)
            }
            return .text(messages.droppedPin, PickerFormat.coordinates(place.coordinate), dimmed: false)
        case .failed:
            return .text(messages.lookupFailed, settled.map { PickerFormat.coordinates($0) } ?? "", dimmed: false)
        }
    }

    private var spokenValue: String {
        if isMoving { return messages.locating }
        switch phase {
        case .idle, .resolving:
            return String(localized: "Finding the address", comment: "Location picker: VoiceOver value while the address loads")
        case .resolved(let place):
            if let title = place.title {
                return [title, place.subtitle].compactMap(\.self).joined(separator: ", ")
            }
            return "\(messages.droppedPin), \(PickerFormat.coordinates(place.coordinate, spoken: true))"
        case .failed:
            return [messages.lookupFailed, settled.map { PickerFormat.coordinates($0, spoken: true) }].compactMap(\.self).joined(separator: ", ")
        }
    }

    /// Retry pinches off the card's trailing end when a lookup fails, joined to it by a liquid neck, and melts back in
    /// when it is tapped or the map moves.
    private var retryButton: some View {
        let out = buds.isOut("retry")
        return Button(action: retry) {
            Text(messages.retry)
                .font(.subheadline.weight(.medium))
                .foregroundStyle(style.label)
                .lineLimit(1)
                .pieceBudContent(out: out)
                .padding(.horizontal, 16)
                .frame(minHeight: 44)
                .pieceLiquid(PieceSquircle(), tint: surfaceTint, interactive: false)
                .contentShape(PieceSquircle())
        }
        .buttonStyle(LiquidPressStyle())
        .fixedSize()
        .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { retryWidth = $0 }
        .disabled(!out)
        // Home is just inside the card's end, which reaches back over this place as Retry melts in.
        .pieceBud(out: out, home: CGSize(width: retryWidth * (1 - PieceLiquid.homeScale) / 2 - 8, height: 0))
        .accessibilityHidden(!out)
        .accessibilityHint(String(localized: "Looks up the address again.", comment: "Location picker: VoiceOver hint of Retry"))
    }

    /// Confirm's place under the card: as tall as Confirm, so it keeps the card and the map's center where they are
    /// while Confirm is away.
    private var confirmSlot: some View {
        Text(messages.confirm)
            .font(.headline)
            .lineLimit(2)
            .multilineTextAlignment(.center)
            .padding(.horizontal, 20)
            .padding(.vertical, 12)
            .frame(maxWidth: .infinity, minHeight: 50)
            .hidden()
            .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { confirmHeight = $0 }
            .overlay {
                if buds.contains("confirm") { confirmButton }
            }
    }

    /// The ink Confirm button. It buds down out of the card once the spot has its answer and melts back up into it
    /// while the map moves, its ink draining as it goes so it never sits over the address.
    private var confirmButton: some View {
        let out = buds.isOut("confirm")
        let home = confirmHeight / 2 + PieceLiquid.apart + confirmHeight * PieceLiquid.homeScale / 2
        return Button(action: confirm) {
            ZStack {
                // Keeps the capsule's size while the spinner stands in for the label.
                Text(messages.confirm)
                    .lineLimit(2)
                    .hidden()
                if confirmPending {
                    ProgressView()
                        .tint(style.confirmInk)
                        .transition(motion.swap)
                } else {
                    Text(messages.confirm)
                        .lineLimit(2)
                        .multilineTextAlignment(.center)
                        .transition(motion.swap)
                }
            }
            .font(.headline)
            .foregroundStyle(isEnabled ? style.confirmInk : style.secondaryLabel)
            .pieceBudContent(out: out)
            .padding(.horizontal, 20)
            .padding(.vertical, 12)
            .frame(maxWidth: .infinity, minHeight: 50)
            .pieceLiquid(PieceSquircle(), tint: out && isEnabled ? style.confirm : nil, interactive: false)
            .contentShape(PieceSquircle())
        }
        .buttonStyle(LiquidPressStyle())
        .disabled(!confirmEnabled || !out)
        // Return confirms with a hardware keyboard.
        .keyboardShortcut(.defaultAction)
        .animation(motion.snap, value: confirmPending)
        .pieceBud(out: out, home: CGSize(width: 0, height: -home))
        .accessibilityHidden(!out)
        .accessibilityValue(confirmPending ? String(localized: "Waiting for the address", comment: "Location picker: VoiceOver value of Confirm while the address loads") : "")
    }

    // MARK: Locate button

    private var locateButton: some View {
        let denied = locator.status == .denied || locator.status == .restricted
        // Reduce Motion has no shake, so a failed locate blinks the glyph once instead, after it swaps back in.
        let blink = reduceMotion ? 0.3 : 1
        return Button(action: locate) {
            ZStack {
                if isLocating {
                    ProgressView()
                        .tint(style.label)
                        .transition(motion.swap)
                } else {
                    let symbol = denied ? "location.slash" : isAtUser ? "location.fill" : "location"
                    // One glyph blurs out as the next sharpens in.
                    Image(systemName: symbol)
                        .font(.body.weight(.medium))
                        .foregroundStyle(denied ? style.secondaryLabel : style.label)
                        .id(symbol)
                        .transition(motion.swap)
                }
            }
            .keyframeAnimator(initialValue: 1.0, trigger: locateFails) { glyph, level in
                glyph.opacity(level)
            } keyframes: { _ in
                LinearKeyframe(1, duration: 0.2)
                SpringKeyframe(blink, duration: 0.12, spring: PieceMotion.tight)
                SpringKeyframe(1, spring: PieceMotion.calm)
            }
            .frame(width: min(max(buttonSize, 44), 64), height: min(max(buttonSize, 44), 64))
            .pieceLiquid(.circle, tint: surfaceTint, interactive: false)
            .contentShape(.circle)
        }
        .buttonStyle(LiquidPressStyle())
        // A locate that finds nothing shakes the button once, on the beat of the error haptic.
        .pieceShake(trigger: locateFails, distance: 6)
        .opacity(isEnabled ? 1 : 0.5)
        .dynamicTypeSize(...DynamicTypeSize.accessibility2)
        .animation(motion.snap, value: isLocating)
        // The arrow fills in as the pin lands on the person: a transition only plays inside an animation.
        .animation(motion.snap, value: isAtUser)
        .accessibilityLabel(messages.useMyLocation)
        .accessibilityValue(isLocating ? String(localized: "Finding your location", comment: "Location picker: VoiceOver value of the locate button while locating") : denied ? messages.locationOff : "")
        .accessibilityHint(String(localized: "Moves the map to where you are.", comment: "Location picker: VoiceOver hint of the locate button"))
    }

    private var alertShown: Binding<Bool> {
        Binding { alert != nil } set: { if !$0 { alert = nil } }
    }

    // MARK: Camera

    /// Continuous changes lift the pin once the spot under it really changes; the end of a change settles it.
    /// MapKit also reports the camera when it appears, resizes or re-centers, which changes nothing here.
    private func cameraChanged(_ context: MapCameraUpdateContext, ended: Bool) {
        tracked.camera = context.camera
        tracked.region = context.region
        let center = context.camera.centerCoordinate
        let moved = settled.map { !Self.same($0, center, span: context.region.span) } ?? true
        if !ended {
            if moved, settled != nil, !isMoving { beginMoving() }
            return
        }
        flying = false
        guard moved else {
            if isMoving { isMoving = false }
            return
        }
        settle(at: center)
    }

    private func beginMoving() {
        // A drop still in the air is felt now, so every settle keeps its one tap.
        if dropsFelt != dropTick { dropsFelt = dropTick }
        isMoving = true
        announcesNext = true
        lookupKey = nil
        confirmPending = false
        if locateTarget == nil { isAtUser = false }
    }

    private func settle(at center: CLLocationCoordinate2D) {
        let wasMoving = isMoving
        let first = settled == nil
        isMoving = false
        settled = center
        if wasMoving { dropTick += 1 }
        if let target = locateTarget {
            isAtUser = Self.same(target, center, span: MKCoordinateSpan(latitudeDelta: 0.0005, longitudeDelta: 0.0005))
            locateTarget = nil
        }
        // A place passed in (or cached) for this spot needs no lookup.
        if let known = selection.flatMap({ $0.hasAddress && Self.near($0.coordinate, center) ? $0 : nil }) ?? cache.place(near: center) {
            resolve(known.pinned(at: center), announce: !first)
            return
        }
        phase = .resolving
        write(Place(coordinate: center))
        lookupKey = LookupKey(latitude: center.latitude, longitude: center.longitude, attempt: attempt)
    }

    // MARK: Lookup

    private func lookUp() async {
        guard let key = lookupKey else { return }
        // Debounce: a settle inside this window (a quick second nudge) cancels before anything is sent.
        do { try await Task.sleep(for: .milliseconds(300)) } catch { return }
        do {
            let found = try await geocoder.lookup(key.coordinate)
            guard !Task.isCancelled, key == lookupKey else { return }
            let place = found.pinned(at: key.coordinate)
            cache.store(place, near: key.coordinate)
            resolve(place, announce: announcesNext)
        } catch {
            guard !Task.isCancelled, !(error is CancellationError), key == lookupKey else { return }
            phase = .failed
            if key.isRetry { failTick += 1 }
            if announcesNext { announce(messages.lookupFailed) }
            finishPendingConfirm()
        }
    }

    private func resolve(_ place: Place, announce shouldAnnounce: Bool) {
        phase = .resolved(place)
        if let title = place.title { lastTitle = title }
        write(place)
        if shouldAnnounce {
            announce(place.title.map { [$0, place.subtitle].compactMap(\.self).joined(separator: ", ") } ?? "\(messages.droppedPin), \(PickerFormat.coordinates(place.coordinate, spoken: true))")
        }
        announcesNext = false
        finishPendingConfirm()
    }

    private func retry() {
        guard let settled, phase == .failed else { return }
        retryTick += 1
        attempt += 1
        announcesNext = true
        phase = .resolving
        lookupKey = LookupKey(latitude: settled.latitude, longitude: settled.longitude, attempt: attempt, isRetry: true)
    }

    // MARK: Selection

    private func write(_ place: Place) {
        written = place
        if selection != place { selection = place }
    }

    /// A place set from outside: go there. One with an address is shown as is.
    private func selectionChanged(to new: Place?) {
        guard let new, new != written else { return }
        written = new
        if new.hasAddress { cache.store(new, near: new.coordinate) }
        if let settled, Self.near(settled, new.coordinate) {
            if new.hasAddress { resolve(new.pinned(at: settled), announce: false) }
            return
        }
        move(to: new.coordinate, distance: nil)
    }

    // MARK: Confirm

    private func confirm() {
        guard confirmEnabled, onConfirm != nil else { return }
        switch phase {
        case .resolved, .failed: deliver()
        case .idle, .resolving: confirmPending = true
        }
    }

    private func finishPendingConfirm() {
        guard confirmPending else { return }
        confirmPending = false
        deliver()
    }

    /// Hands over the place as it stands: with its address once found, else the coordinate alone.
    private func deliver() {
        guard let settled, let onConfirm, !isMoving else { return }
        let place: Place
        if case .resolved(let resolved) = phase { place = resolved } else { place = Place(coordinate: settled) }
        confirmTick += 1
        onConfirm(place)
    }

    // MARK: Moving the map

    /// Flies (or, with Reduce Motion, jumps) to `center`, keeping the zoom unless a distance is given.
    private func move(to center: CLLocationCoordinate2D, distance: CLLocationDistance?) {
        let target: MapCameraPosition
        if let distance {
            target = .camera(MapCamera(centerCoordinate: center, distance: distance, heading: 0, pitch: 0))
        } else if let camera = tracked.camera {
            target = .camera(MapCamera(centerCoordinate: center, distance: camera.distance, heading: 0, pitch: 0))
        } else {
            target = .region(MKCoordinateRegion(center: center, latitudinalMeters: span, longitudinalMeters: span))
        }
        flying = true
        if reduceMotion {
            position = target
        } else {
            // MapKit flies the camera. No bounce, so the map never carries past the spot and back under the pin.
            withAnimation(.smooth(duration: flightDuration(to: center, distance: distance))) { position = target }
        }
    }

    /// Seconds for a flight, growing with how far it moves the map: about 0.55 s for a VoiceOver nudge or zoom, up to
    /// 1.2 s across town, so a long one stays readable. A 2x zoom step counts as a quarter screen, about as far as it
    /// moves what is on screen, so a zoom takes as long as a nudge.
    private func flightDuration(to center: CLLocationCoordinate2D, distance: CLLocationDistance?) -> Double {
        guard let camera = tracked.camera, let span = tracked.region?.span, span.latitudeDelta > 0, span.longitudeDelta > 0 else { return 0.7 }
        var east = abs(center.longitude - camera.centerCoordinate.longitude)
        if east > 180 { east = 360 - east }
        let screens = hypot((center.latitude - camera.centerCoordinate.latitude) / span.latitudeDelta, east / span.longitudeDelta)
        let zoomScreens = distance.map { 0.25 * abs(log2(max($0, 1) / max(camera.distance, 1))) } ?? 0
        return min(0.5 + 0.18 * log2(1 + screens + zoomScreens), 1.2)
    }

    /// Moves the map by a quarter of the visible span: VoiceOver's way to drag it.
    private func nudge(north: Double, east: Double) {
        guard let camera = tracked.camera, let span = tracked.region?.span else { return }
        var center = camera.centerCoordinate
        center.latitude = min(max(center.latitude + north * span.latitudeDelta / 4, -85), 85)
        center.longitude = center.longitude + east * span.longitudeDelta / 4
        if center.longitude > 180 { center.longitude -= 360 }
        if center.longitude < -180 { center.longitude += 360 }
        move(to: center, distance: nil)
    }

    private func zoom(by factor: Double) {
        guard let camera = tracked.camera else { return }
        move(to: camera.centerCoordinate, distance: min(max(camera.distance * factor, 150), 40_000_000))
    }

    // MARK: Locating

    private func appear() {
        guard !didAppear else { return }
        didAppear = true
        if showsLocationButton || (selection == nil && initialCenter == nil) { locator.activate() }
        // No place to start from: start where the person is, when the app may already know.
        guard selection == nil, initialCenter == nil, locator.isAuthorized else { return }
        if let known = locator.recentLocation {
            position = .region(MKCoordinateRegion(center: known.coordinate, latitudinalMeters: span, longitudinalMeters: span))
            return
        }
        locateTask = Task {
            guard let location = await locator.currentLocation(), !Task.isCancelled else { return }
            // Only if the person hasn't started picking in the meantime.
            guard !isMoving, let settled, Self.near(settled, Self.defaultCenter) else { return }
            move(to: location.coordinate, distance: nil)
        }
    }

    private func locate() {
        guard isEnabled, !isLocating else { return }
        switch locator.status {
        case .denied:
            alert = .denied
        case .restricted:
            alert = .restricted
        default:
            locateTask?.cancel()
            locateTask = Task { await flyToUser() }
        }
    }

    private func flyToUser() async {
        isLocating = true
        defer { isLocating = false }
        if locator.status == .notDetermined {
            let answer = await locator.requestAuthorization()
            guard !Task.isCancelled, answer == .authorizedWhenInUse || answer == .authorizedAlways else { return }
        }
        guard let location = await locator.currentLocation() else {
            if !Task.isCancelled {
                failTick += 1
                locateFails += 1
                announce(messages.locationUnavailable)
            }
            return
        }
        guard !Task.isCancelled else { return }
        // Already there: the map won't move, so there is no settle to wait for.
        if let settled, Self.near(settled, location.coordinate) {
            isAtUser = true
            return
        }
        // Approximate location is only good to a few kilometers: show the area it covers, not a street.
        let current = tracked.camera?.distance ?? span * 4
        let distance = locator.isApproximate ? max(current, location.horizontalAccuracy * 6) : min(current, 2_400)
        locateTarget = location.coordinate
        announcesNext = true
        move(to: location.coordinate, distance: distance)
    }

    // MARK: Helpers

    /// Two coordinates closer than about a point at the current zoom count as the same spot.
    private static func same(_ a: CLLocationCoordinate2D, _ b: CLLocationCoordinate2D, span: MKCoordinateSpan) -> Bool {
        abs(a.latitude - b.latitude) <= max(span.latitudeDelta * 0.002, 1e-7) && abs(a.longitude - b.longitude) <= max(span.longitudeDelta * 0.002, 1e-7)
    }

    /// Within a couple of meters.
    private static func near(_ a: CLLocationCoordinate2D, _ b: CLLocationCoordinate2D) -> Bool {
        abs(a.latitude - b.latitude) < 0.00002 && abs(a.longitude - b.longitude) < 0.00002
    }

    private func announce(_ message: String) {
        AccessibilityNotification.Announcement(message).post()
    }
}

/// The press for a glass control: it sinks about `depth` points a side and springs back through rest, the glass and
/// what it carries together. It scales through `pieceLiquidScale`, never a scaleEffect, which would shrink only the
/// glass's outline. Under Reduce Motion it shades instead, darker in light mode and lighter in dark.
private struct LiquidPressStyle: ButtonStyle {
    var depth: CGFloat = 2.5

    func makeBody(configuration: Configuration) -> some View {
        configuration.label.modifier(LiquidPress(pressed: configuration.isPressed, depth: depth))
    }
}

private struct LiquidPress: ViewModifier {
    let pressed: Bool
    var depth: CGFloat = 2.5
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.colorScheme) private var colorScheme
    @State private var size: CGSize = .zero

    func body(content: Content) -> some View {
        let motion = PieceMotion(reduceMotion: reduceMotion)
        content
            .onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }
            .pieceLiquidScale(pressed && !reduceMotion ? PieceMotion.pressScale(for: size, depth: depth) : 1)
            .brightness(pressed && reduceMotion ? (colorScheme == .dark ? 0.1 : -0.08) : 0)
            .animation(pressed ? motion.press : motion.release, value: pressed)
    }
}

// MARK: - Pin

/// The pin over the map's center. The tip of the stem is the exact spot and sits at the center of this view, on a
/// small mark that stays put while the pin lifts.
private struct PickerPin: View {
    let isLifted: Bool
    /// The person is moving the map, so the lift carries the gesture's give. A flight lifts it on a snap.
    let byHand: Bool
    /// Counts drops onto a new spot. Each one presses the pin into the ground as it lands.
    let drops: Int
    let style: LocationPicker.Style

    /// Seconds from the start of a drop until the tip meets the ground. The press and the tap land on it.
    static let contact = 0.09

    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private let head: CGFloat = 30
    private let dot: CGFloat = 10
    private let stem: CGFloat = 16
    private let lift: CGFloat = 12

    var body: some View {
        let motion = PieceMotion(reduceMotion: reduceMotion)
        let lifted = isLifted && !reduceMotion
        let height = head + stem
        // Copied out for the keyframes. Reduce Motion keeps the same view and presses by nothing.
        let give: CGFloat = reduceMotion ? 0 : 0.06
        let contact = Self.contact
        ZStack {
            // The shadow on the ground spreads and fades as the pin rises.
            Ellipse()
                .fill(.black)
                .frame(width: 18, height: 6)
                .blur(radius: lifted ? 3 : 1.2)
                .scaleEffect(lifted ? 1.7 : 1)
                .opacity(lifted ? 0.16 : 0.34)
            // The exact spot.
            Ellipse()
                .fill(style.pinInk)
                .frame(width: 6, height: 3)
            ZStack(alignment: .top) {
                Capsule()
                    .fill(style.pinInk)
                    .frame(width: 3, height: height - head / 2)
                    .offset(y: head / 2)
                Circle()
                    .fill(style.pin)
                    .frame(width: head, height: head)
                    .overlay {
                        Circle()
                            .fill(style.pinInk)
                            .frame(width: dot, height: dot)
                    }
                    .shadow(color: .black.opacity(0.16), radius: 2, y: 1)
            }
            .frame(width: head, height: height, alignment: .top)
            // As the tip meets the ground the pin gives a little from the tip, wider and shorter by the same factor,
            // and springs back into shape: pressed into place, never sinking through the spot.
            .keyframeAnimator(initialValue: CGFloat(0), trigger: drops) { pin, squash in
                pin.scaleEffect(x: 1 + squash, y: 1 / (1 + squash), anchor: .bottom)
            } keyframes: { _ in
                KeyframeTrack {
                    LinearKeyframe(0, duration: contact)
                    SpringKeyframe(give, duration: 0.07, spring: PieceMotion.tight)
                    SpringKeyframe(0, duration: 0.4, spring: PieceMotion.elastic)
                }
            }
            .offset(y: -height / 2 - (lifted ? lift : 0))
            // Reduce Motion: the pin dims while the map moves instead of lifting.
            .opacity(isLifted && reduceMotion ? 0.55 : 1)
        }
        .frame(width: head * 2, height: (height + lift) * 2 + 8)
        // Picked up by the person's drag, it springs a point past its lift and settles; a flight lifts it on a snap.
        // Drops on the press spring, which never overshoots, so the tip stops on the spot.
        .animation(isLifted ? (byHand ? motion.release : motion.snap) : reduceMotion ? motion.snap : motion.press, value: isLifted)
    }
}

/// The camera as MapKit last reported it. A plain reference, not observed: it changes on every frame of a pan
/// and is only read when the person acts, so keeping it out of SwiftUI state keeps panning from redrawing the view.
@MainActor
private final class PickerCamera {
    var camera: MapCamera?
    var region: MKCoordinateRegion?
}

/// A gentle breath in opacity while `isActive`: the loading lines, and "Locating…" while the address is on its
/// way. It keeps breathing under Reduce Motion, as it only fades, so a lookup never looks frozen.
private struct PickerPulse: ViewModifier {
    var isActive = true

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var dimmed = false

    func body(content: Content) -> some View {
        content
            .opacity(dimmed ? 0.45 : 1)
            .onChange(of: isActive, initial: true) { _, active in
                if active {
                    withAnimation(.easeInOut(duration: 0.8).repeatForever(autoreverses: true)) { dimmed = true }
                } else if dimmed {
                    withAnimation(PieceMotion(reduceMotion: reduceMotion).snap) { dimmed = false }
                }
            }
    }
}

// MARK: - Location

/// The person's location, on request. A `CLLocationManager` is created on first use (never on init, so the
/// picker can be re-created freely) and asks for When In Use permission only from `requestAuthorization()`.
@MainActor
@Observable
private final class PickerLocator: NSObject, CLLocationManagerDelegate {
    private(set) var status: CLAuthorizationStatus = .notDetermined
    /// Approximate location: the app may only know the area, a few kilometers wide.
    private(set) var isApproximate = false

    @ObservationIgnored private var manager: CLLocationManager?
    @ObservationIgnored private var authorizationWaiters: [CheckedContinuation<CLAuthorizationStatus, Never>] = []
    @ObservationIgnored private var locationWaiters: [CheckedContinuation<CLLocation?, Never>] = []

    var isAuthorized: Bool { status == .authorizedWhenInUse || status == .authorizedAlways }

    /// Creates the manager and reads the current permission. Asks nothing.
    func activate() {
        guard manager == nil else { return }
        let manager = CLLocationManager()
        manager.desiredAccuracy = kCLLocationAccuracyNearestTenMeters
        manager.delegate = self
        self.manager = manager
        status = manager.authorizationStatus
        isApproximate = manager.accuracyAuthorization == .reducedAccuracy
    }

    /// A fix from the last minute that is good to 100 m, if the system has one.
    var recentLocation: CLLocation? {
        guard isAuthorized, let location = manager?.location, location.horizontalAccuracy >= 0, location.horizontalAccuracy <= 100, -location.timestamp.timeIntervalSinceNow < 60 else { return nil }
        return location
    }

    /// Shows the system prompt if permission was never asked for, and returns the answer.
    func requestAuthorization() async -> CLAuthorizationStatus {
        activate()
        guard let manager, manager.authorizationStatus == .notDetermined else { return status }
        return await withCheckedContinuation { continuation in
            authorizationWaiters.append(continuation)
            manager.requestWhenInUseAuthorization()
        }
    }

    /// The person's location: a recent fix at once, else one new fix. `nil` when it can't be found.
    func currentLocation() async -> CLLocation? {
        activate()
        if let recentLocation { return recentLocation }
        guard isAuthorized, let manager else { return nil }
        return await withCheckedContinuation { continuation in
            locationWaiters.append(continuation)
            if locationWaiters.count == 1 { manager.requestLocation() }
        }
    }

    // The manager calls its delegate on the thread it was created on: the main thread.
    nonisolated func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        let status = manager.authorizationStatus
        let approximate = manager.accuracyAuthorization == .reducedAccuracy
        MainActor.assumeIsolated { self.authorizationChanged(status, approximate: approximate) }
    }

    nonisolated func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        let location = locations.last
        MainActor.assumeIsolated { self.finishLocating(location) }
    }

    nonisolated func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        MainActor.assumeIsolated { self.finishLocating(nil) }
    }

    private func authorizationChanged(_ status: CLAuthorizationStatus, approximate: Bool) {
        self.status = status
        isApproximate = approximate
        guard status != .notDetermined else { return }
        let waiters = authorizationWaiters
        authorizationWaiters = []
        waiters.forEach { $0.resume(returning: status) }
        // Permission taken away while a fix was pending.
        if !isAuthorized { finishLocating(nil) }
    }

    private func finishLocating(_ location: CLLocation?) {
        let waiters = locationWaiters
        locationWaiters = []
        waiters.forEach { $0.resume(returning: location) }
    }
}

// MARK: - Geocoding

/// Reverse geocoding for `Geocoder.mapKit`, cancellable from Swift concurrency on both paths.
private enum PickerGeocoding {
    private enum Failure: Error { case invalidCoordinate }

    @MainActor
    static func reverse(_ coordinate: CLLocationCoordinate2D) async throws -> LocationPicker.Place {
        guard CLLocationCoordinate2DIsValid(coordinate) else { throw Failure.invalidCoordinate }
        let location = CLLocation(latitude: coordinate.latitude, longitude: coordinate.longitude)
        do {
            if #available(iOS 26.0, *) {
                return try await mapKitReverse(location)
            } else {
                return try await legacyReverse(location)
            }
        } catch where isNoResult(error) {
            // Nothing there (open water, the middle of nowhere): a spot without an address, not a failure.
            return LocationPicker.Place(coordinate: coordinate)
        }
    }

    @available(iOS 26.0, *)
    @MainActor
    private static func mapKitReverse(_ location: CLLocation) async throws -> LocationPicker.Place {
        guard let request = MKReverseGeocodingRequest(location: location) else { throw Failure.invalidCoordinate }
        let lookup = PickerLookup<LocationPicker.Place>()
        return try await withTaskCancellationHandler {
            try await withCheckedThrowingContinuation { continuation in
                lookup.start(continuation) { request.cancel() }
                request.getMapItems { items, error in
                    if let item = items?.first {
                        lookup.finish(.success(place(from: item, at: location.coordinate)))
                    } else {
                        lookup.finish(.failure(error ?? MKError(.placemarkNotFound)))
                    }
                }
            }
        } onCancel: {
            Task { @MainActor in lookup.cancel() }
        }
    }

    /// iOS 17 to 25. `CLGeocoder` is deprecated in iOS 26, so it lives in this deprecated function, which is only
    /// called from the `else` branch of the iOS 26 check: the file builds without warnings on both SDK targets.
    @available(iOS, deprecated: 26.0, message: "The iOS 17 to 25 path. iOS 26 uses MKReverseGeocodingRequest.")
    @MainActor
    private static func legacyReverse(_ location: CLLocation) async throws -> LocationPicker.Place {
        let geocoder = CLGeocoder()
        let lookup = PickerLookup<LocationPicker.Place>()
        return try await withTaskCancellationHandler {
            try await withCheckedThrowingContinuation { continuation in
                lookup.start(continuation) { geocoder.cancelGeocode() }
                // The geocoder calls back on the main thread.
                geocoder.reverseGeocodeLocation(location) { placemarks, error in
                    MainActor.assumeIsolated {
                        if let placemark = placemarks?.first {
                            lookup.finish(.success(place(from: placemark, at: location.coordinate)))
                        } else {
                            lookup.finish(.failure(error ?? CLError(.geocodeFoundNoResult)))
                        }
                    }
                }
            }
        } onCancel: {
            Task { @MainActor in lookup.cancel() }
        }
    }

    private static func isNoResult(_ error: Error) -> Bool {
        if let error = error as? CLError { return error.code == .geocodeFoundNoResult }
        if let error = error as? MKError { return error.code == .placemarkNotFound }
        return false
    }

    /// iOS 26 map items carry their structured placemark only through a deprecated property, which is read
    /// dynamically so the file builds without warnings. Without it, MapKit's own strings fill in.
    @available(iOS 26.0, *)
    @MainActor
    private static func place(from item: MKMapItem, at coordinate: CLLocationCoordinate2D) -> LocationPicker.Place {
        let key = "placemark"
        if item.responds(to: NSSelectorFromString(key)), let placemark = item.value(forKey: key) as? CLPlacemark {
            return place(from: placemark, at: coordinate)
        }
        let representations = item.addressRepresentations
        guard let city = representations?.cityName else { return LocationPicker.Place(coordinate: coordinate) }
        return LocationPicker.Place(
            coordinate: coordinate,
            title: item.name ?? city,
            subtitle: representations?.cityWithContext,
            locality: city,
            countryCode: representations?.region?.identifier,
            formatted: representations?.fullAddress(includingRegion: true, singleLine: true) ?? item.address?.fullAddress
        )
    }

    /// The street line as the title, the rest of the mailing label (minus the device's own country) as the
    /// subtitle. Open water has no address.
    @MainActor
    static func place(from placemark: CLPlacemark, at coordinate: CLLocationCoordinate2D) -> LocationPicker.Place {
        let postal = placemark.postalAddress
        let street = postal?.street.nonBlank ?? [placemark.subThoroughfare, placemark.thoroughfare].compactMap(\.self).joined(separator: " ").nonBlank
        if street == nil, placemark.locality == nil, placemark.ocean != nil || placemark.inlandWater != nil {
            return LocationPicker.Place(coordinate: coordinate, countryCode: placemark.isoCountryCode)
        }
        let city = postal?.city.nonBlank ?? placemark.locality
        let state = postal?.state.nonBlank ?? placemark.administrativeArea
        let postalCode = postal?.postalCode.nonBlank ?? placemark.postalCode
        let country = postal?.country.nonBlank ?? placemark.country
        let code = (postal?.isoCountryCode.nonBlank ?? placemark.isoCountryCode)?.uppercased()
        let title = street ?? placemark.name.nonBlank ?? placemark.areasOfInterest?.first ?? placemark.subLocality ?? city
        var locality = PickerFormat.mailingLines(street: nil, city: city, state: state, postalCode: postalCode, country: country, countryCode: code)
        if locality.count > 1, let country, locality.last == country, code == Locale.current.region?.identifier {
            locality.removeLast()
        }
        let subtitle = locality.joined(separator: ", ").nonBlank
        let full = PickerFormat.mailingLines(street: street ?? title, city: city, state: state, postalCode: postalCode, country: country, countryCode: code)
        return LocationPicker.Place(
            coordinate: coordinate,
            title: title,
            subtitle: subtitle == title ? nil : subtitle,
            postalCode: postalCode,
            locality: city,
            administrativeArea: state,
            countryCode: code,
            formatted: full.joined(separator: ", ")
        )
    }
}

/// Bridges a completion-handler lookup to a continuation that resumes exactly once: with the answer, with an
/// error, or with `CancellationError` when the task is cancelled (the request is cancelled too, and a late
/// answer is ignored).
@MainActor
private final class PickerLookup<Value: Sendable> {
    private var continuation: CheckedContinuation<Value, Error>?
    private var cancelRequest: (() -> Void)?
    private var isCancelled = false

    func start(_ continuation: CheckedContinuation<Value, Error>, cancel: @escaping () -> Void) {
        if isCancelled {
            continuation.resume(throwing: CancellationError())
            return
        }
        self.continuation = continuation
        self.cancelRequest = cancel
    }

    func finish(_ result: Result<Value, Error>) {
        guard let continuation else { return }
        self.continuation = nil
        cancelRequest = nil
        continuation.resume(with: result)
    }

    func cancel() {
        isCancelled = true
        cancelRequest?()
        finish(.failure(CancellationError()))
    }
}

/// Recent answers, keyed by position rounded to 0.00005 degrees (about 5 m). Bounded to the 40 most recent, per
/// picker; nothing is shared between pickers or kept after the picker goes away.
@MainActor
private final class PickerCache {
    private struct Key: Hashable {
        let latitude: Int
        let longitude: Int

        init(_ coordinate: CLLocationCoordinate2D) {
            latitude = Int((coordinate.latitude * 20_000).rounded())
            longitude = Int((coordinate.longitude * 20_000).rounded())
        }
    }

    private var places: [Key: LocationPicker.Place] = [:]
    private var order: [Key] = []
    private let limit = 40

    func place(near coordinate: CLLocationCoordinate2D) -> LocationPicker.Place? {
        places[Key(coordinate)]
    }

    func store(_ place: LocationPicker.Place, near coordinate: CLLocationCoordinate2D) {
        let key = Key(coordinate)
        if places.updateValue(place, forKey: key) == nil {
            order.append(key)
            if order.count > limit { places[order.removeFirst()] = nil }
        }
    }
}

// MARK: - Formatting

private enum PickerFormat {
    /// "38.7110° N, 9.1395° W", or "38.7110 degrees north, 9.1395 degrees west" for VoiceOver.
    static func coordinates(_ coordinate: CLLocationCoordinate2D, spoken: Bool = false) -> String {
        let latitude = abs(coordinate.latitude).formatted(.number.precision(.fractionLength(4)))
        let longitude = abs(coordinate.longitude).formatted(.number.precision(.fractionLength(4)))
        let north = coordinate.latitude >= 0
        let east = coordinate.longitude >= 0
        if spoken {
            let ns = north ? String(localized: "north", comment: "Location picker: spoken hemisphere") : String(localized: "south", comment: "Location picker: spoken hemisphere")
            let ew = east ? String(localized: "east", comment: "Location picker: spoken hemisphere") : String(localized: "west", comment: "Location picker: spoken hemisphere")
            return String(localized: "\(latitude) degrees \(ns), \(longitude) degrees \(ew)", comment: "Location picker: coordinates read by VoiceOver")
        }
        let ns = north ? String(localized: "N", comment: "Location picker: north, after a latitude") : String(localized: "S", comment: "Location picker: south, after a latitude")
        let ew = east ? String(localized: "E", comment: "Location picker: east, after a longitude") : String(localized: "W", comment: "Location picker: west, after a longitude")
        return String(localized: "\(latitude)° \(ns), \(longitude)° \(ew)", comment: "Location picker: coordinates of a spot without an address")
    }

    /// The lines of a mailing label in the country's own order (postal code before the city in Portugal, after it
    /// in the United States).
    static func mailingLines(street: String?, city: String?, state: String?, postalCode: String?, country: String?, countryCode: String?) -> [String] {
        guard [street, city, state, postalCode, country].contains(where: { $0 != nil }) else { return [] }
        let postal = CNMutablePostalAddress()
        postal.street = street ?? ""
        postal.city = city ?? ""
        postal.state = state ?? ""
        postal.postalCode = postalCode ?? ""
        postal.country = country ?? ""
        postal.isoCountryCode = countryCode?.lowercased() ?? ""
        return CNPostalAddressFormatter.string(from: postal, style: .mailingAddress)
            .split(whereSeparator: \.isNewline)
            .map { $0.split(whereSeparator: { $0 == " " || $0 == "\u{00A0}" }).joined(separator: " ") }
            .filter { !$0.isEmpty }
    }
}

private extension Optional where Wrapped == String {
    var nonBlank: String? { self?.nonBlank }
}

private extension String {
    var nonBlank: String? {
        let trimmed = trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? nil : trimmed
    }
}

/// A house-palette color that follows the interface style.
private func pickerColor(light: UInt32, dark: UInt32) -> Color {
    Color(uiColor: UIColor { @Sendable traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}

// MARK: - Example

/// A drop-off spot in central Lisbon. Drag the map; the card follows the pin.
private struct LocationPickerExample: View {
    @State private var place: LocationPicker.Place?
    @State private var confirmed: LocationPicker.Place?

    var body: some View {
        LocationPicker(selection: $place, initialCenter: CLLocationCoordinate2D(latitude: 38.7105, longitude: -9.1366)) { place in
            confirmed = place
        }
    }
}

#Preview("Light") {
    LocationPickerExample()
}

#Preview("Dark") {
    LocationPickerExample()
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
// swiftpieces-motion: 1.1.0 (core, pressMath, shake)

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

/// A short decaying side-to-side shake for refused input, each time `trigger` changes. Under Reduce Motion it stays
/// still (same view, no identity change): pair it with a color or message change and the error haptic.
private struct PieceShake: ViewModifier {
    let trigger: AnyHashable
    var distance: CGFloat = 8
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        let distance = reduceMotion ? 0 : distance
        content.keyframeAnimator(initialValue: CGFloat(0), trigger: trigger) { view, x in
            view.offset(x: x)
        } keyframes: { _ in
            KeyframeTrack {
                CubicKeyframe(-distance, duration: 0.06)
                CubicKeyframe(distance * 0.75, duration: 0.07)
                CubicKeyframe(-distance * 0.5, duration: 0.07)
                CubicKeyframe(distance * 0.25, duration: 0.06)
                SpringKeyframe(0, duration: 0.12, spring: Spring(duration: 0.18, bounce: 0))
            }
        }
    }
}

private extension View {
    /// Shakes this view side to side once each time `trigger` changes, for input that was refused.
    func pieceShake(trigger: some Hashable & Sendable, distance: CGFloat = 8) -> some View {
        modifier(PieceShake(trigger: AnyHashable(trigger), distance: distance))
    }
}

// swiftpieces-motion: end

// MARK: - Piece liquid
//
// The SwiftPieces liquid glass language: glass shapes that merge through a neck, bubbles that bud out of
// and melt back into each other, and the frosted fallback before iOS 26. Each piece carries a copy of only
// the parts it uses, so this file stands alone. Generated from registry/foundation/PieceLiquid.swift in the
// SwiftPieces repo; edit it there, not here. The rules are in LIQUID_GLASS.md.
// swiftpieces-liquid: 1.9.0 (liquid, squircle, bud, morphText)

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
