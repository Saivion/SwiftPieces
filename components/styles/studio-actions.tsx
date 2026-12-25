"use client";
// Where a style goes, pinned under the studio's settings. One clear action leads: straight into one
// of the free apps in the Playground. Under it the code as a chip (tap to copy, or paste one in),
// then square tiles for a link to it, its Swift (Theme.swift and the App root that wears it) and a
// prompt that hands the whole design to an AI assistant.
import { useMemo, useRef, useState } from "react";
import { stylePrompt, styleSwift, type Theme } from "@swiftpieces/builder";
import { UI } from "@swiftpieces/builder/react";
import type { Studio } from "./studio-state";
import { field, floating } from "./studio-frame";
import { cn } from "@/lib/cn";

export type StyleApp = { slug: string; name: string; icon: string; href: string };

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** A square tile beside the code chip: the chip's tray colour, a 42% corner like every 36px control. */
const tile = cn("ai-host grid size-9 flex-none place-items-center rounded-[15px] text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent", field);

const tool = "ai-host grid size-7 flex-none place-items-center rounded-full text-muted transition-colors hover:bg-surface-3 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

export function StudioActions({ studio, apps, preferred, onNotice }: { studio: Studio; apps: StyleApp[]; preferred: string | null; onNotice: (text: string) => void }) {
  const swift = useRef<HTMLDialogElement>(null);
  const [pasting, setPasting] = useState(false);
  // The app the visitor came from (the Playground's palette button) goes first.
  const ordered = useMemo(() => [...apps].sort((a, b) => Number(b.slug === preferred) - Number(a.slug === preferred)), [apps, preferred]);
  const { code } = studio;
  const prompt = async () => {
    const text = stylePrompt(studio.theme, { code, link: `${window.location.origin}/styles?style=${code}`, mood: studio.mood?.id, swift: styleSwift(studio.theme, "My").theme });
    onNotice((await copy(text)) ? "Prompt copied. Paste it into your AI assistant, then say what to build." : "Couldn't copy the prompt.");
  };
  return (
    <div className="z-10 flex-none border-t border-[var(--line)] bg-surface-2 p-3 max-lg:sticky max-lg:bottom-0">
      {/* One clear action first: the Playground, showing the apps it opens. */}
      <OpenMenu apps={ordered} code={code} />
      <div className="mt-1.5 flex gap-1.5">
        {pasting ? (
          <form
            className="flex h-9 min-w-0 flex-1 items-center gap-0.5 rounded-[15px] bg-surface pr-1 pl-3.5"
            onSubmit={(e) => {
              e.preventDefault();
              const value = String(new FormData(e.currentTarget).get("code") ?? "");
              if (!studio.paste(value)) return onNotice("That isn't a style code.");
              onNotice("Style opened from its code.");
              setPasting(false);
            }}
          >
            <input name="code" autoFocus spellCheck={false} autoComplete="off" placeholder="Paste a code, SP2-…" aria-label="Style code" onKeyDown={(e) => e.key === "Escape" && setPasting(false)} className="h-full min-w-0 flex-1 bg-transparent font-mono text-[11.5px] text-foreground outline-none placeholder:text-subtle" />
            <button type="submit" className={tool} aria-label="Open the style" title="Open (Return)">
              <UI name="check" size={13} />
            </button>
            <button type="button" className={tool} aria-label="Cancel" title="Cancel (Esc)" onClick={() => setPasting(false)}>
              <UI name="close" size={12} />
            </button>
          </form>
        ) : (
          // The code as a chip: tap it to copy; its end opens a paste field for someone else's code.
          <div className={cn("flex h-9 min-w-0 flex-1 items-center rounded-[15px] pr-1", field)}>
            <button
              type="button"
              title="Copy the style code: paste it into the Style tab of any Playground"
              aria-label="Copy the style code"
              onClick={async () => onNotice((await copy(code)) ? "Code copied. Paste it into any Playground's Style tab." : "Couldn't copy. Select the code and copy it.")}
              className="ai-host flex h-full min-w-0 flex-1 items-center gap-2 rounded-[15px] pl-3 text-left focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
            >
              <span className="flex-none text-muted"><UI name="copy" size={13} /></span>
              <code className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-foreground tabular-nums">{code}</code>
            </button>
            <button type="button" className={tool} aria-label="Paste a style code" title="Paste a style code" onClick={() => setPasting(true)}>
              <UI name="paste" size={13} />
            </button>
          </div>
        )}
        <button type="button" className={tile} aria-label="Copy a link to this style" title="Copy a link to this style" onClick={async () => onNotice((await copy(`${window.location.origin}/styles?style=${code}`)) ? "Link copied." : "Couldn't copy the link.")}>
          <UI name="link" size={14} />
        </button>
        <button type="button" className={tile} aria-label="Swift for this style" title="Swift for this style: Theme.swift" onClick={() => swift.current?.showModal()}>
          <UI name="code" size={14} />
        </button>
        <button type="button" className={tile} aria-label="Copy prompt" title="Copy a prompt that gives an AI assistant this whole design: colors, fonts, shape, spacing, motion and Theme.swift" onClick={prompt}>
          <UI name="prompt" size={14} />
        </button>
      </div>
      <SwiftDialog ref={swift} theme={studio.theme} onNotice={onNotice} />
    </div>
  );
}

/** Open in the Playground: the free apps, each opening with this style on every screen. */
function OpenMenu({ apps, code }: { apps: StyleApp[]; code: string }) {
  const first = apps[0];
  if (!first) return null;
  return (
    <details className="group/open relative">
      <summary className="btn-solid ai-host flex h-10 cursor-pointer list-none items-center justify-between gap-2 rounded-[17px] pr-3.5 pl-3 text-[13.5px] font-medium whitespace-nowrap [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 items-center gap-2.5">
          {/* The apps it opens, as a little stack of their icons. */}
          <span aria-hidden className="flex flex-none">
            {apps.slice(0, 3).map((a, i) => (
              <img key={a.slug} src={a.icon} alt="" width={18} height={18} className={cn("size-[18px] rounded-[5.5px] ring-[1.5px] ring-[var(--foreground)]", i > 0 && "-ml-1.5")} />
            ))}
          </span>
          <span className="truncate">Open in the Playground</span>
        </span>
        <svg aria-hidden viewBox="0 0 16 16" className="size-3 flex-none opacity-60 transition-transform duration-200 group-open/open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 10l4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      {/* The site's menu: a raised panel with a hairline, rows that take the tray colour on hover. */}
      <div className={cn("absolute right-0 bottom-full left-0 z-20 mb-2 rounded-[22px] p-1.5", floating)}>
        {apps.map((a) => (
          <a key={a.slug} href={`${a.href}?style=${encodeURIComponent(code)}`} className="flex items-center gap-2.5 rounded-[16px] px-2.5 py-2 text-[13.5px] font-medium text-foreground transition-colors hover:bg-surface">
            <img src={a.icon} alt="" width={22} height={22} className="size-[22px] rounded-[6px]" />
            {a.name}
          </a>
        ))}
      </div>
    </details>
  );
}

/**
 * The style as Swift: Theme.swift exactly as an exported Playground app has it, and an App whose
 * root wears the style. A modal <dialog>: Escape and the backdrop close it, focus stays inside.
 */
function SwiftDialog({ ref, theme, onNotice }: { ref: React.Ref<HTMLDialogElement>; theme: Theme; onNotice: (text: string) => void }) {
  const [tab, setTab] = useState<"theme" | "app">("theme");
  const files = useMemo(() => styleSwift(theme, "My"), [theme]);
  const text = tab === "theme" ? files.theme : files.app;
  const name = tab === "theme" ? "Theme.swift" : "MyApp.swift";
  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/x-swift" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <dialog
      ref={ref}
      aria-label="Swift for this style"
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="m-auto w-[min(760px,calc(100vw-32px))] max-w-none overflow-hidden rounded-[30px] border border-[var(--line-strong)] bg-surface-2 p-0 text-foreground shadow-[var(--shadow-float)] backdrop:bg-[rgb(0_0_0/.45)] backdrop:backdrop-blur-[2px]"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] px-6 pt-6 pb-5">
        <div>
          <h2 className="text-[24px] leading-[1.1] font-normal tracking-[-0.03em]">Swift for this style</h2>
          <p className="mt-2 max-w-[56ch] text-[14px] leading-[22px] text-muted">
            Apps you build from the Playground already include Theme.swift. For an app of your own, add Theme.swift to the project and give your App the root below: every view under it follows the style.
          </p>
        </div>
        <form method="dialog">
          <button aria-label="Close" className={tool}>
            <UI name="close" size={14} />
          </button>
        </form>
      </div>
      <div className="flex flex-wrap items-center gap-2 px-6 pt-5">
        <div role="tablist" aria-label="File" className="flex rounded-[14px] bg-surface p-[3px]">
          {(
            [
              ["theme", "Theme.swift"],
              ["app", "MyApp.swift"],
            ] as const
          ).map(([v, label]) => (
            <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={() => setTab(v)} className="h-7 rounded-[12px] px-3 font-mono text-[11.5px] text-muted transition-colors hover:text-foreground aria-selected:bg-surface-3 aria-selected:text-foreground aria-selected:shadow-[0_1px_2px_rgb(0_0_0/.15)]">
              {label}
            </button>
          ))}
        </div>
        <span className="flex-1" />
        <button type="button" onClick={async () => onNotice((await copy(text)) ? `${name} copied.` : "Couldn't copy.")} className={cn("ai-host inline-flex h-[34px] items-center gap-1.5 rounded-[14px] px-3.5 text-[13px] font-medium", field)}>
          <UI name="copy" size={13} />
          Copy
        </button>
        <button type="button" onClick={download} className="btn-solid ai-host inline-flex h-[34px] items-center gap-1.5 rounded-[14px] px-3.5 text-[13px] font-medium">
          <UI name="download" size={13} />
          Download
        </button>
      </div>
      <pre className="m-2 mt-4 max-h-[min(56vh,520px)] overflow-auto rounded-[23px] bg-surface p-5 font-mono text-[12px] leading-[1.6] text-foreground [scrollbar-width:thin]">
        <code>{text}</code>
      </pre>
    </dialog>
  );
}
