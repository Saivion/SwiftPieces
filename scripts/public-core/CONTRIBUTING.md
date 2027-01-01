# Contributing to SwiftPieces

For a small fix, open a pull request against `develop`. For a new piece, [open an issue](https://github.com/Saivion/SwiftPieces/issues/new/choose) first. Describe a specific interaction and how it differs from the existing [catalog](https://swiftpieces.com/components).

## Set up

Use Node.js 22.12.0 or newer. For Swift changes, use macOS with Xcode 26, the iOS simulator SDK and the Metal toolchain.

```sh
npm ci
npm run registry:build
npm test
```

The registry build produces local JSON in `dist/r/`. Commit changes to the source files and leave generated output out of the pull request.

## Add a component

1. Place a Swift file under `registry/swift/<category>/` and name it after the public Swift type. See [SwipeDeck.swift](registry/swift/cards/SwipeDeck.swift) for a complete example.
2. Start the file with a `// swiftpieces:` header. Set the title, description, category, minimum iOS version, version and tags. Declare any shaders, registry dependencies, capabilities or Info.plist requirements. Include shader files alongside the Swift file.
3. Document the initializer parameters with `///` comments and add a small, runnable `#Preview`. Put usage notes and accessibility guidance in a matching `.mdx` file.
4. Add a summary of at most 150 characters to [registry/summaries.ts](registry/summaries.ts), keyed by the Swift type name.
5. Check the preview in Xcode. Test light and dark appearances, larger text, VoiceOver, Reduce Motion and Reduce Transparency where applicable.

Use Apple frameworks and support iOS 17. Gate newer APIs with availability checks and provide a fallback. Use regular or medium font weights. For motion, glass and sound, follow the [foundation sources](registry/foundation). After using a new helper, run the sync script to copy the sections your piece needs. Edit the foundation source when changing a shared helper.

```sh
npm run motion:sync
npm run swift:typecheck
npm run registry:build
npm test
```

The Swift check covers both default and main actor isolation. If a layout helper or shape fails under main actor isolation, check which members SwiftUI needs to call off the main actor.

## Send a change

Keep the pull request focused. Include the problem, what changed, and which checks you ran. For a visual change, add a screenshot or short recording and name the device or simulator and OS version. For CLI changes, include the command and expected output with any credentials removed.

Use a short [Conventional Commit](https://www.conventionalcommits.org/) title such as `fix(cards): keep taps working after a swipe`.

Contributions follow the [Code of Conduct](CODE_OF_CONDUCT.md) and the library’s [MIT + Commons Clause license](LICENSE). Report vulnerabilities [privately](SECURITY.md).
