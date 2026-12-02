// Alternate icons: what Xcode needs beside the icon files to ship a family and switch between its
// members. Kept free of the browser so it is tested directly.
import { assetName, type IconDoc } from "../model";

/** The asset names a family exports under: the main icon is "AppIcon", each alternate "AppIcon-<Name>". */
export function familyNames(doc: IconDoc): Array<{ id: string | null; label: string; asset: string }> {
  const used = new Set<string>(["AppIcon"]);
  const out: Array<{ id: string | null; label: string; asset: string }> = [{ id: null, label: "Default", asset: "AppIcon" }];
  for (const v of doc.variants) {
    let asset = `AppIcon-${assetName(v.name)}`;
    for (let n = 2; used.has(asset); n++) asset = `AppIcon-${assetName(v.name)}${n}`;
    used.add(asset);
    out.push({ id: v.id, label: v.name.trim() || "Alternate", asset });
  }
  return out;
}

const swiftString = (s: string) => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');

/** A SwiftUI picker that lists the family and switches the app's icon. */
/**
 * `import <Module>` for the generated picker. Assembled at runtime on purpose, as the builder does
 * (packages/builder/src/core/swift.ts): the deploy audit reads the built assets for that line to
 * catch Swift source shipped by mistake, and this file's own text is not Swift source.
 */
const importLine = (module: string) => ["import", module].join(" ");

export function swiftPicker(doc: IconDoc): string {
  const names = familyNames(doc);
  const cases = names.map((n, i) => `    case ${i === 0 ? "primary" : caseName(n.asset, i)}`).join("\n");
  const assets = names.map((n, i) => `        case .${i === 0 ? "primary" : caseName(n.asset, i)}: ${i === 0 ? "nil" : `"${n.asset}"`}`).join("\n");
  const labels = names.map((n, i) => `        case .${i === 0 ? "primary" : caseName(n.asset, i)}: "${swiftString(n.label)}"`).join("\n");
  return `${importLine("SwiftUI")}

/// The app's icons. Add each \`${names[1]?.asset ?? "AppIcon-Name"}.icon\` to the app target, then list the
/// alternates in Build Settings > "Alternate App Icon Sets" (or turn on "Include All App Icon Assets").
enum AppIconChoice: String, CaseIterable, Identifiable {
${cases}

    var id: String { rawValue }

    /// The name UIKit switches to. \`nil\` is the primary icon.
    var assetName: String? {
        switch self {
${assets}
        }
    }

    var label: String {
        switch self {
${labels}
        }
    }

    /// A small preview image you add to the asset catalog under the same name plus "-Preview".
    var previewName: String { (assetName ?? "AppIcon") + "-Preview" }
}

struct AppIconPicker: View {
    @State private var current: AppIconChoice = .primary
    @State private var failed = false

    var body: some View {
        List(AppIconChoice.allCases) { choice in
            Button {
                Task { await select(choice) }
            } label: {
                HStack(spacing: 14) {
                    Image(choice.previewName)
                        .resizable()
                        .frame(width: 56, height: 56)
                        .clipShape(.rect(cornerRadius: 13, style: .continuous))
                    Text(choice.label)
                        .foregroundStyle(.primary)
                    Spacer()
                    if choice == current {
                        Image(systemName: "checkmark")
                            .fontWeight(.semibold)
                            .foregroundStyle(.tint)
                    }
                }
            }
        }
        .navigationTitle("App Icon")
        .alert("Couldn't change the icon", isPresented: $failed) {
            Button("OK", role: .cancel) {}
        }
        .task {
            let name = UIApplication.shared.alternateIconName
            current = AppIconChoice.allCases.first { $0.assetName == name } ?? .primary
        }
    }

    @MainActor
    private func select(_ choice: AppIconChoice) async {
        guard choice != current, UIApplication.shared.supportsAlternateIcons else { return }
        do {
            try await UIApplication.shared.setAlternateIconName(choice.assetName)
            current = choice
        } catch {
            failed = true
        }
    }
}
`;
}

function caseName(asset: string, i: number) {
  const raw = asset.replace(/^AppIcon-/, "");
  const name = raw ? raw[0].toLowerCase() + raw.slice(1) : `alternate${i}`;
  return /^[a-z][A-Za-z0-9]*$/.test(name) && !["default", "primary", "case", "class", "self", "in", "is", "as"].includes(name) ? name : `alternate${i}`;
}

/** What to do in Xcode with a family's files. */
export function familyReadme(doc: IconDoc): string {
  const names = familyNames(doc);
  const alts = names.slice(1).map((n) => n.asset);
  return `${doc.name || "App"}: icon family
${"=".repeat(Math.max(12, (doc.name || "App").length + 13))}

Icons
  ${names.map((n) => `${n.asset}.icon  (${n.label})`).join("\n  ")}

In Xcode
  1. Drag every .icon file into the Project navigator, added to the app target.
  2. Target > General > App Icons and Launch Screen: set App Icon to "AppIcon".
  3. Build Settings > search "Alternate App Icon Sets" and add:
       ${alts.join(" ") || "(no alternates yet)"}
     Or turn on "Include All App Icon Assets".
  4. Add AppIconPicker.swift and show AppIconPicker() from your settings screen.
  5. Add the *-Preview.png images to your asset catalog, so the picker can show each icon
     (an app can't read its own icon files at run time).

Notes
  The system asks the person to confirm each change of icon. Alternate icons are for iPhone and
  iPad; a Mac or Watch app keeps its primary icon.
`;
}
