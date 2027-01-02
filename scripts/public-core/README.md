# SwiftPieces

[Browse components](https://swiftpieces.com/components) · [Documentation](https://swiftpieces.com/docs/introduction) · [CLI guide](https://swiftpieces.com/docs/cli) · [Sponsor](https://swiftpieces.com/sponsors)

SwiftPieces is a collection of native SwiftUI interactions for iOS 17 and later. Pick a component, copy its source into your app and make it your own. Each piece uses Apple frameworks and includes an Xcode preview.

## Add your first piece

From the folder containing your `.xcodeproj`, run

```sh
npx swiftpieces add AssistantOrb
```

The CLI creates `swiftpieces.json` on first use and copies the Swift file and its Metal shader into a `SwiftPieces` folder. Make sure both files belong to your app target. You can then use the orb in a view.

```swift
import SwiftUI

struct ThinkingIndicator: View {
    var body: some View {
        AssistantOrb(size: 120, palette: .graphite)
    }
}
```

Prefer to copy the files yourself? Start with [AssistantOrb.swift](registry/swift/ai/AssistantOrb.swift), [AssistantOrb.metal](registry/swift/ai/AssistantOrb.metal) and the [usage notes](registry/swift/ai/AssistantOrb.mdx). Keep the [license notice](LICENSE) with your copy.

To browse the catalog from your terminal or add several pieces at once, use

```sh
npx swiftpieces list
npx swiftpieces add SwipeDeck GlassActionMenu
```

The CLI skips existing files by default. Review any local edits before updating a piece.

## Explore the library

| Path | Contents |
| --- | --- |
| [registry/swift](registry/swift) | Components by category, usage notes and Metal shaders |
| [registry/foundation](registry/foundation) | Shared Swift code for motion, Liquid Glass and sound |
| [registry/summaries.ts](registry/summaries.ts) | Short descriptions for the component catalog |
| [packages/cli](packages/cli) | The [swiftpieces](https://www.npmjs.com/package/swiftpieces) installer |
| [packages/brand](packages/brand) | [@swiftpieces/brand](https://www.npmjs.com/package/@swiftpieces/brand) design tokens and web primitives |
| [skills](skills) | The [App Design guide](skills/swiftpieces-tool-app-design/SKILL.md) for coding agents |

## Build the registry

Check out the `develop` branch and use Node.js 22.12.0 or newer.

```sh
npm ci
npm run registry:build
npm test
```

The build writes the catalog to `dist/r/index.json` and the installable files to per-component JSON such as `dist/r/AssistantOrb.json`. Compare those with the [published index](https://swiftpieces.com/r/index.json) and [AssistantOrb payload](https://swiftpieces.com/r/AssistantOrb.json).

For Swift changes, run `npm run swift:typecheck` on macOS with Xcode and the iOS simulator SDK. See [Contributing](CONTRIBUTING.md) for the component checklist and [Security](SECURITY.md) for private reporting.

## License

[MIT + Commons Clause License Condition v1.0](LICENSE). You may use and modify the pieces in personal and commercial products, including client work. Retain the copyright and permission notices. You may not sell, sublicense or redistribute the components themselves, individually, bundled or ported.

Built by [Saivion Hayes](https://x.com/saivion).
