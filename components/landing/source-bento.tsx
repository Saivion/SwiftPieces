import type { ReactNode } from "react";
import { Reveal } from "@/components/effects/reveal";
import { Band, LandingHead, Tile } from "@/components/landing/frame";
import { Parallax, Tilt } from "@/components/sections/stage";
import { TileShader, type TileShaderMode } from "@/components/landing/tile-shader";
import { getRegistryIndex, getRegistryItem, piecePath } from "@/lib/registry";
import { categories, categoryTitle } from "@/lib/categories";
import { cn } from "@/lib/cn";

/*
 * "Source code, not a package", the bento in the MobileShaders way (Saivion, 2026-12-15): words at the
 * top left of each tile, the visual under them, some tiles on live shaders. Not Foundation Light again:
 * the three companions in tile-shader.tsx (contour lines, a dither, a dot screen). Shader tiles are ink
 * in both themes, so their type is white. Four takes (`variant`) while Saivion picks one.
 */

export type BentoVariant = "A" | "B" | "C" | "D" | "E";

/** A still in both themes. */
function Still({ name, alt, className }: { name: string; alt: string; className?: string }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
      <img src={name.replace("{t}", "light")} alt={alt} loading="lazy" decoding="async" className={cn("hidden [html.light_&]:block", className)} />
      {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
      <img src={name.replace("{t}", "dark")} alt="" aria-hidden loading="lazy" decoding="async" className={cn("[html.light_&]:hidden", className)} />
    </>
  );
}
const SLIDE = "/previews/controls/slide-to-pay/slide-to-pay-{t}.webp";
const piece = (slug: string) => `/landing/pieces/${slug}-{t}.webp`;
/** The ground the piece stills were captured on (warm paper in light, ink in dark). */
const stillGround = "bg-[#f4f2ee] [html:not(.light)_&]:bg-[#111]";
const pageOf = (name: string) => { const i = getRegistryItem(name); return i ? piecePath(i) : "/components"; };
const mono = "font-mono text-[12px] leading-[1.8]";
const kw = "text-[#c4b5fd]";
const ink = "bg-[#120b0c]";

/** A tile's words at its top left. `onInk` for the shader tiles. */
function Words({ title, line, onInk, className }: { title: ReactNode; line: ReactNode; onInk?: boolean; className?: string }) {
  return (
    <div className={cn("relative z-10 max-w-[300px] px-6 pt-6", className)}>
      <p className={cn("text-[15px] font-medium tracking-[-0.01em]", onInk && "text-[#fff]")}>{title}</p>
      <p className={cn("mt-1 text-[14px] leading-[21px] text-pretty", onInk ? "text-[#fff]/65" : "text-muted")}>{line}</p>
    </div>
  );
}

/** A tile on a live shader. */
function InkTile({ mode, seed, className, href, children }: { mode: TileShaderMode; seed: number; className?: string; href?: string; children: ReactNode }) {
  return (
    <Tile href={href} className={cn(ink, className)}>
      <TileShader mode={mode} seed={seed} />
      {children}
    </Tile>
  );
}

const TREE: [string, boolean][] = [["▾ Checkout", false], ["   CheckoutView.swift", false], ["   SlideToPay.swift", true], ["   Assets", false], ["▸ Profile", false]];

/** The editor: a file tree and SlideToPay.swift, always dark. `tree` false drops the file tree. */
function Editor({ tree = true, className }: { tree?: boolean; className?: string }) {
  return (
    <div className={cn("flex flex-col overflow-hidden bg-[#0c0c0c]/92 text-[#fff] ring-1 ring-[#fff]/10 backdrop-blur-md", className)}>
      <div className="flex h-9 shrink-0 items-center gap-1.5 border-b border-[#fff]/10 px-3.5">
        {[0, 1, 2].map((i) => <i key={i} className="size-2 rounded-full bg-[#fff]/20" />)}
        <span className="ml-3 rounded-[6px] bg-[#fff]/10 px-2 py-0.5 font-mono text-[11px] text-[#fff]/80">SlideToPay.swift</span>
        <span className="font-mono text-[11px] text-[#fff]/35">CheckoutView.swift</span>
      </div>
      <div className="flex min-h-0 flex-1">
        {tree && (
          <div className="hidden w-[160px] shrink-0 border-r border-[#fff]/10 px-2 py-3 sm:block">
            {TREE.map(([n, on]) => (
              <p key={n} className={cn("rounded-[8px] px-2.5 py-1 font-mono text-[11.5px] whitespace-pre", on ? "bg-[#fff]/10 text-[#fff]" : "text-[#fff]/45")}>{n}</p>
            ))}
          </div>
        )}
        <div className={cn("min-w-0 flex-1 overflow-hidden px-5 py-3.5", mono)}>
          <p><span className={kw}>public struct</span> SlideToPay: View {"{"}</p>
          <p className="pl-4"><span className={kw}>let</span> title: String</p>
          <p className="pl-4">@Binding <span className={kw}>var</span> isComplete: Bool</p>
          <p className="pl-4">@State <span className={kw}>private var</span> offset: CGFloat = 0</p>
          <p className="pl-4 text-[#fff]/45">// a haptic tick at each third</p>
          <p className="pl-4 text-[#fff]/45">// springs back if let go early</p>
          <p className="pl-4"><span className={kw}>public var</span> body: <span className={kw}>some</span> View {"{"} … {"}"}</p>
          <p>{"}"}</p>
        </div>
      </div>
    </div>
  );
}

const USE_LINE = <>SlideToPay(&quot;Slide to pay&quot;,<br />&nbsp;&nbsp;isComplete: $paid)</>;
function UseLine({ className }: { className?: string }) {
  return <p className={cn("rounded-[10px] bg-surface-2 px-3 py-2 text-foreground ring-1 ring-[var(--line)]", mono, className)}>{USE_LINE}</p>;
}

/** Ring Breakdown, light whole and dark cut over it on a diagonal. */
function BothLooks({ className }: { className?: string }) {
  return (
    <div className={cn("relative overflow-hidden", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
      <img src="/landing/pieces/ring-breakdown-light.webp" alt="Ring Breakdown in light and dark mode" loading="lazy" className="absolute inset-0 size-full bg-[#fff] object-contain" />
      {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
      <img src="/landing/pieces/ring-breakdown-dark.webp" alt="" aria-hidden loading="lazy" className="absolute inset-0 size-full bg-[#1e1e1e] object-contain [clip-path:polygon(62%_0,100%_0,100%_100%,38%_100%)]" />
    </div>
  );
}

const CHIPS = ["Motion", "Haptics", "VoiceOver", "Dynamic Type"];
function Chips({ glass, className }: { glass?: boolean; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {CHIPS.map((p) => (
        <li key={p} className={cn("inline-flex h-7 items-center rounded-[12px] px-3 text-[12.5px]", glass ? "bg-[#000]/45 text-[#fff] ring-1 ring-[#fff]/15 backdrop-blur-md" : "bg-surface-2 ring-1 ring-[var(--line-strong)]")}>{p}</li>
      ))}
    </ul>
  );
}

function useCounts() {
  const all = getRegistryIndex();
  const byCat = Object.keys(categories)
    .map((c) => ({ id: c, n: all.filter((e) => e.category === c).length }))
    .filter((c) => c.n > 0)
    .sort((a, b) => b.n - a.n);
  return { total: all.length, byCat };
}

/** The phone the stage variants stand a piece in. */
function Phone({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-col overflow-hidden rounded-[40px] border-[7px] border-[#141414] bg-surface-2", className)}>{children}</div>;
}

const T = {
  file: { title: "One file, yours to edit.", line: "No package, no runtime. Read every line before you ship it." },
  count: { title: "The whole library, free.", line: "iOS 17 and up. Try each one live on its page." },
  use: { title: "One line to use it.", line: "It binds to your own state." },
  deps: { title: "No SDK to trust.", line: "Plain Swift that goes through review like your own code." },
  looks: { title: "Light and dark, built in.", line: "Every piece ships both looks." },
  agent: { title: "Ask your agent.", line: "The MCP server finds the piece and drops it in." },
  done: { title: "Finished, not a demo.", line: "Every piece moves, taps back and reads aloud." },
};

/* ---------- A: Window. Three sets of visuals for the file, one-line and light/dark tiles. ---------- */

const swift = "text-[#ff8a65]";
/** 1: the editor with an edit being made, the way you'd change a piece yourself. */
function FileEdit() {
  return (
    <div className="absolute top-6 right-6 -bottom-px left-6 flex flex-col overflow-hidden rounded-t-[14px] bg-[#0c0c0c]/92 text-[#fff] ring-1 ring-[#fff]/10 backdrop-blur-md md:left-[36%]">
      <div className="flex h-9 shrink-0 items-center gap-1.5 border-b border-[#fff]/10 px-3.5">
        {[0, 1, 2].map((i) => <i key={i} className="size-2 rounded-full bg-[#fff]/20" />)}
        <span className="ml-3 font-mono text-[11px] text-[#fff]/80">SlideToPay.swift</span>
        <span className="ml-auto rounded-[6px] bg-[#fff]/10 px-1.5 font-mono text-[10.5px] text-[#fff]/60">Edited</span>
      </div>
      <div className={cn("py-3", mono)}>
        {[
          ["41", "  func release(at x: CGFloat) {", ""],
          ["42", "    if x > track * 0.9 { complete() }", ""],
          ["43", "    else { springBack() }", "del"],
          ["43", "    else { snap(to: x > track / 2) }", "add"],
          ["44", "    haptics.tick()", ""],
          ["45", "  }", ""],
          ["46", "", ""],
          ["47", "  // your copy, your rules", "dim"],
        ].map(([n, code, k], i) => (
          <p key={i} className={cn("flex gap-4 px-4 whitespace-pre", k === "del" && "bg-[#ff0000]/15 text-[#ffb3a8]", k === "add" && "bg-[#c4f6ee]/12 text-[#c4f6ee]", k === "dim" && "text-[#fff]/40")}>
            <span className="w-5 shrink-0 text-right text-[#fff]/30">{k === "del" ? "−" : k === "add" ? "+" : n}</span>{code}
            {k === "add" && <i className="ml-0.5 inline-block h-[15px] w-[2px] translate-y-[3px] animate-pulse bg-[#c4f6ee]" />}
          </p>
        ))}
      </div>
    </div>
  );
}
/** 2: the file landing in the project: a fan of file cards, the new one lifted. */
function FileStack() {
  const files = [["CheckoutView.swift", "182 lines", -9, "left-[8%] top-[58px]"], ["Assets.xcassets", "12 items", 7, "right-[6%] top-[74px]"], ["SlideToPay.swift", "514 lines · added", 0, "left-1/2 top-[30px] -translate-x-1/2"]] as const;
  return (
    <div className="absolute inset-x-6 top-[120px] -bottom-px md:top-6 md:left-[36%]">
      {files.map(([name, meta, rot, pos], i) => (
        <div key={name} className={cn("absolute w-[230px] rounded-[14px] p-4 ring-1 backdrop-blur-md", pos, i === 2 ? "z-10 bg-[#0c0c0c]/95 ring-[#fff]/20" : "bg-[#0c0c0c]/70 ring-[#fff]/10")} style={{ rotate: `${rot}deg` }}>
          <div className="flex items-center gap-3">
            <span className={cn("grid size-10 place-items-center rounded-[10px] font-mono text-[11px] font-semibold", i === 1 ? "bg-[#fff]/10 text-[#fff]/70" : "bg-[#ff0000]/20", i !== 1 && swift)}>{i === 1 ? "▦" : "swift"}</span>
            <div><p className="text-[13.5px] text-[#fff]">{name}</p><p className="text-[12px] text-[#fff]/50">{meta}</p></div>
          </div>
          {i === 2 && (
            <div className={cn("mt-4 space-y-0.5 text-[#fff]/70", mono)}>
              <p><span className={kw}>public struct</span> SlideToPay</p>
              <p className="pl-4">@Binding <span className={kw}>var</span> isComplete</p>
              <p className="pl-4 text-[#fff]/40">// a haptic tick at each third</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
/** 3: the code and what it draws, side by side in one window. */
function FileSplit() {
  return (
    <div className="absolute top-6 right-6 -bottom-px left-6 flex overflow-hidden rounded-t-[14px] bg-[#0c0c0c]/92 text-[#fff] ring-1 ring-[#fff]/10 backdrop-blur-md md:left-[36%]">
      <div className={cn("min-w-0 flex-1 px-4 py-4", mono)}>
        <p className="mb-2 text-[#fff]/45">SlideToPay.swift</p>
        <p><span className={kw}>var</span> body: <span className={kw}>some</span> View {"{"}</p>
        <p className="pl-4">Capsule()</p>
        <p className="pl-8">.fill(.black)</p>
        <p className="pl-8">.overlay(label)</p>
        <p className="pl-4">Circle()</p>
        <p className="pl-8">.offset(x: offset)</p>
        <p className="pl-8">.gesture(drag)</p>
        <p>{"}"}</p>
      </div>
      <div className="flex w-[46%] shrink-0 flex-col items-center justify-end border-l border-[#fff]/10 bg-[#111]">
        <p className="mt-4 mb-auto text-[11px] text-[#fff]/45">Preview</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
        <img src="/previews/controls/slide-to-pay/slide-to-pay-dark.webp" alt="" loading="lazy" className="block w-full" />
      </div>
    </div>
  );
}

/** 1: Xcode's completion list, open on "Slide". */
function UseComplete() {
  return (
    <div className="mx-6 mt-auto overflow-hidden rounded-t-[14px] bg-surface-2 ring-1 ring-[var(--line)]">
      <p className={cn("border-b border-[var(--line)] px-4 py-3", mono)}>
        <span className="text-subtle">TotalRow(total)</span><br />Slide<i className="ml-px inline-block h-[14px] w-[2px] translate-y-[2px] animate-pulse bg-foreground" />
      </p>
      <ul className="p-1.5 text-[12.5px]">
        {[["SlideToPay", "(_ title:, isComplete:)", true], ["SlideToPay", "(_ title:, isComplete:, action:)", false], ["Slider", "(value:, in:)", false]].map(([n, sig, on], i) => (
          <li key={i} className={cn("flex items-center gap-2 rounded-[8px] px-2.5 py-1.5 font-mono", on && "bg-foreground text-background")}>
            <span className={cn("grid size-4 place-items-center rounded-[4px] text-[9px] font-bold", on ? "bg-background/20" : "bg-[#7c3aed]/15 text-[#7c3aed]")}>S</span>
            {n}<span className={on ? "opacity-70" : "text-subtle"}>{sig}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
/** 2: the terminal: one command in, one line to paste out. */
function UseTerminal() {
  return (
    <div className={cn("mx-6 mt-auto overflow-hidden rounded-t-[14px] bg-[#0c0c0c] px-4 py-3.5 text-[#fff]", mono)}>
      <p><span className="text-[#c4f6ee]">~/checkout</span> $ npx swiftpieces add SlideToPay</p>
      <p className="text-[#fff]/55">✓ Added Sources/Pieces/SlideToPay.swift</p>
      <p className="text-[#fff]/55">  Use it:</p>
      <p className="mt-1 rounded-[8px] bg-[#fff]/10 px-2.5 py-1.5">SlideToPay(&quot;Slide to pay&quot;, isComplete: $paid)</p>
      <p className="mt-1">$ <i className="inline-block h-[14px] w-[7px] translate-y-[2px] animate-pulse bg-[#fff]/80" /></p>
    </div>
  );
}
/** 3: the line, set large, and what it makes under it. */
function UseBig() {
  return (
    <div className="mt-auto flex flex-col">
      <p className="px-6 font-mono text-[19px] leading-[1.45] tracking-[-0.02em]">
        SlideToPay(<span className="text-[#c2410c] [html:not(.light)_&]:text-[#ff8a65]">&quot;Pay&quot;</span>,<br />&nbsp;&nbsp;isComplete: <span className="text-[#7c3aed] [html:not(.light)_&]:text-[#c4b5fd]">$paid</span>)
      </p>
      <div className={cn("mx-6 mt-4 flex justify-center overflow-hidden rounded-t-[14px]", stillGround)}>
        <Still name={SLIDE} alt="Slide to Pay" className="block w-[72%]" />
      </div>
    </div>
  );
}

/** 1: before and after, split by a handle you could drag. */
function LooksSlider() {
  return (
    <div className="relative mx-6 mt-auto aspect-[16/10] overflow-hidden rounded-t-[14px]">
      {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
      <img src="/landing/pieces/amount-field-light.webp" alt="Amount Field in light and dark mode" loading="lazy" className="absolute inset-0 size-full bg-[#f4f2ee] object-cover" />
      {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
      <img src="/landing/pieces/amount-field-dark.webp" alt="" aria-hidden loading="lazy" className="absolute inset-0 size-full bg-[#111] object-cover [clip-path:inset(0_0_0_50%)]" />
      <span className="absolute inset-y-0 left-1/2 w-px bg-[#fff]/70" />
      <span className="absolute top-1/2 left-1/2 grid size-9 -translate-1/2 place-items-center rounded-full bg-[#fff] text-[13px] text-[#111] shadow-[0_2px_10px_#0004]">⇆</span>
      <span className="absolute top-3 left-3 rounded-[8px] bg-[#fff]/80 px-2 py-0.5 text-[11px] text-[#111]">Light</span>
      <span className="absolute top-3 right-3 rounded-[8px] bg-[#000]/60 px-2 py-0.5 text-[11px] text-[#fff]">Dark</span>
    </div>
  );
}
/** 2: two phones, the same screen in each look. */
function LooksPhones() {
  return (
    <div className="mt-auto flex justify-center gap-3 px-6">
      {(["light", "dark"] as const).map((t) => (
        <div key={t} className={cn("h-[190px] w-[120px] translate-y-3 overflow-hidden rounded-[26px] border-[5px] border-[#141414] pt-7", t === "light" ? "bg-[#f4f2ee]" : "bg-[#111]")}>
          {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
          <img src={`/landing/pieces/wallet-stack-${t}.webp`} alt={t === "light" ? "Wallet Stack in light and dark mode" : ""} loading="lazy" className="block w-full" />
        </div>
      ))}
    </div>
  );
}
/** 3: a light card and a dark card, stacked and turned. */
function LooksCards() {
  return (
    <div className="relative mx-6 mt-auto h-[190px]">
      {(["light", "dark"] as const).map((t, i) => (
        <div key={t} className={cn("absolute w-[64%] overflow-hidden rounded-[16px] ring-1", i === 0 ? "top-4 left-0 bg-[#f4f2ee] ring-[#0001]" : "top-10 right-0 bg-[#111] ring-[#fff2]")} style={{ rotate: i === 0 ? "-5deg" : "4deg" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
          <img src={`/landing/pieces/now-playing-${t}.webp`} alt={i === 0 ? "Now Playing in light and dark mode" : ""} loading="lazy" className="block w-full" />
        </div>
      ))}
    </div>
  );
}

/* ---------- Round 3 (Saivion, 3:57 PM): fluted glass and the set 1 slider kept; options for the rest. ---------- */

/** File tile, option 1: Package.swift with nothing in it, the piece beside it. */
function FileNoDeps() {
  return (
    <div className="absolute top-6 right-6 -bottom-px left-6 flex gap-3 md:left-[36%]">
      <div className={cn("flex-1 rounded-t-[14px] bg-[#0c0c0c]/92 px-5 py-4 text-[#fff] ring-1 ring-[#fff]/10 backdrop-blur-md", mono)}>
        <p className="mb-3 text-[#fff]/45">Package.swift</p>
        <p>dependencies: [</p>
        <p className="pl-4 text-[#fff]/40">// nothing</p>
        <p>]</p>
        <p className="mt-5 mb-3 text-[#fff]/45">Sources/Pieces</p>
        {["SlideToPay.swift", "AmountField.swift", "DateStrip.swift"].map((f, i) => (
          <p key={f} className="flex items-center gap-2"><span className={cn("rounded-[4px] px-1 text-[9.5px] font-semibold", i === 0 ? "bg-[#ff0000]/25 text-[#ff8a65]" : "bg-[#fff]/10 text-[#fff]/50")}>swift</span><span className={i === 0 ? "text-[#fff]" : "text-[#fff]/55"}>{f}</span></p>
        ))}
      </div>
    </div>
  );
}
/** File tile, option 2: the commit that adds it, one file and its lines. */
function FileCommit() {
  return (
    <div className="absolute top-6 right-6 -bottom-px left-6 flex flex-col overflow-hidden rounded-t-[14px] bg-[#0c0c0c]/92 text-[#fff] ring-1 ring-[#fff]/10 backdrop-blur-md md:left-[36%]">
      <div className="border-b border-[#fff]/10 px-5 py-4">
        <p className="text-[14px]">Add Slide to Pay to checkout</p>
        <p className="mt-0.5 text-[12px] text-[#fff]/45">main · 2 files changed</p>
      </div>
      {[["Sources/Pieces/SlideToPay.swift", "+514", "new"], ["Sources/Checkout/CheckoutView.swift", "+1", ""]].map(([f, n, tag]) => (
        <div key={f} className="flex items-center gap-3 border-b border-[#fff]/10 px-5 py-3 font-mono text-[12px]">
          <span className="truncate text-[#fff]/80">{f}</span>
          {tag && <span className="rounded-[6px] bg-[#c4f6ee]/15 px-1.5 text-[10.5px] text-[#c4f6ee]">{tag}</span>}
          <span className="ml-auto text-[#c4f6ee]">{n}</span>
        </div>
      ))}
      <div className="mt-3 flex gap-[3px] px-5">{Array.from({ length: 40 }, (_, i) => <i key={i} className={cn("h-2 flex-1 rounded-[2px]", i < 38 ? "bg-[#c4f6ee]/70" : "bg-[#fff]/15")} />)}</div>
      <p className="px-5 pt-2 text-[12px] text-[#fff]/45">No package added. Nothing to update later.</p>
    </div>
  );
}
/** File tile, option 3: one file, set as a big card, its outline down the side. */
function FileCard() {
  return (
    <div className="absolute top-6 right-6 -bottom-px left-6 flex flex-col items-center md:left-[36%]">
      <div className="mt-6 w-full max-w-[420px] flex-1 rounded-t-[18px] bg-[#0c0c0c]/92 p-6 text-[#fff] ring-1 ring-[#fff]/10 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <span className="grid size-14 place-items-center rounded-[14px] bg-[#ff0000]/20 font-mono text-[13px] font-semibold text-[#ff8a65]">swift</span>
          <div><p className="text-[17px] tracking-[-0.01em]">SlideToPay.swift</p><p className="text-[13px] text-[#fff]/50">514 lines · iOS 17 · SwiftUI only</p></div>
        </div>
        <div className={cn("mt-5 grid gap-1 border-t border-[#fff]/10 pt-4 text-[#fff]/70", mono)}>
          {["struct SlideToPay: View", "  var title, isComplete", "  func release(at:)", "  func tick()", "  var body"].map((l) => <p key={l} className="whitespace-pre">{l}</p>)}
        </div>
      </div>
    </div>
  );
}

/** One-line tile, option 1: the line, and the state it binds flipping as the button completes. */
function UseState() {
  return (
    <div className="mx-6 mt-auto flex flex-col gap-2.5 pb-6">
      <UseLine />
      <div className="flex items-center gap-2.5 rounded-[12px] bg-surface-2 p-3 ring-1 ring-[var(--line)]">
        <span className="font-mono text-[12px] text-subtle">paid</span>
        <span className="rounded-[7px] bg-foreground/[0.06] px-2 py-0.5 font-mono text-[12px] text-subtle line-through">false</span>
        <span className="text-subtle">→</span>
        <span className="rounded-[7px] bg-[#c4f6ee] px-2 py-0.5 font-mono text-[12px] text-[#0b3b36]">true</span>
        <span className="ml-auto text-[12px] text-muted">on release</span>
      </div>
    </div>
  );
}
/** One-line tile, option 2: an Xcode preview: #Preview and its canvas. */
function UsePreview() {
  return (
    <div className="mx-6 mt-auto flex overflow-hidden rounded-t-[14px] ring-1 ring-[var(--line)]">
      <div className={cn("w-[52%] shrink-0 bg-surface-2 px-3.5 py-3", mono)}>
        <p className="text-[#7c3aed] [html:not(.light)_&]:text-[#c4b5fd]">#Preview {"{"}</p>
        <p className="pl-3">SlideToPay(</p>
        <p className="pl-6">&quot;Pay&quot;,</p>
        <p className="pl-6">isComplete:</p>
        <p className="pl-6">.constant(false))</p>
        <p>{"}"}</p>
      </div>
      <div className={cn("flex flex-1 items-end justify-center", stillGround)}>
        <Still name={SLIDE} alt="Slide to Pay" className="block w-full" />
      </div>
    </div>
  );
}
/** One-line tile, option 3: the line on a copy chip, the way each piece's page hands it over. */
function UseCopy() {
  return (
    <div className="mx-6 mt-auto flex flex-col items-start gap-3 pb-6">
      <span className="inline-flex items-center gap-1.5 rounded-[10px] bg-foreground px-2.5 py-1 text-[12px] text-background">✓ Copied</span>
      <div className="flex w-full items-center gap-3 rounded-[14px] bg-surface-2 py-2.5 pr-2.5 pl-4 ring-1 ring-[var(--line-strong)]">
        <code className="min-w-0 flex-1 truncate font-mono text-[12.5px]">SlideToPay(&quot;Pay&quot;, isComplete: $paid)</code>
        <span className="rounded-[10px] bg-background px-2.5 py-1 text-[12px] ring-1 ring-[var(--line)]">Copy</span>
      </div>
      <p className="text-[12.5px] text-subtle">Paste it under any view. That is the whole setup.</p>
    </div>
  );
}

/* ---------- Round 4 (Saivion, 4:02 PM): the dependencies-only tile bottom left; new top-left options. ---------- */

/** Bottom left: the manifest's dependencies, empty, in a plain bordered box under the words. */
function UseNoDeps() {
  return (
    <div className="mx-6 mt-auto mb-6 rounded-[10px] bg-background px-6 py-5 font-mono text-[15px] leading-[1.75] ring-1 ring-[var(--line-strong)]">
      <p>dependencies<span className="text-subtle">: [</span></p>
      <p className="pl-6 text-muted">// nothing</p>
      <p className="text-subtle">]</p>
    </div>
  );
}

/** Top left, option 1: the whole file as a minimap, one window of it read up close. */
function TopMinimap() {
  // 514 lines as bars: widths from a fixed sequence, a few coloured like keywords and comments.
  const bars = Array.from({ length: 90 }, (_, i) => ({ w: 18 + ((i * 37) % 70), ind: (i * 13) % 5 === 0 ? 0 : (i * 7) % 3 === 0 ? 16 : 8, c: i % 11 === 0 ? "bg-[#c4b5fd]/60" : i % 7 === 0 ? "bg-[#fff]/20" : "bg-[#fff]/40" }));
  return (
    <div className="absolute top-6 right-6 -bottom-px left-6 flex overflow-hidden rounded-t-[14px] bg-[#0c0c0c]/92 text-[#fff] ring-1 ring-[#fff]/10 backdrop-blur-md md:left-[36%]">
      <div className={cn("min-w-0 flex-1 px-5 py-4", mono)}>
        <p className="mb-2 text-[#fff]/45">SlideToPay.swift · lines 212 to 220</p>
        {[["212", "func release(at x: CGFloat) {"], ["213", "  let done = x > track * 0.9"], ["214", "  withAnimation(.spring) {"], ["215", "    offset = done ? track : 0"], ["216", "  }"], ["217", "  if done { haptics.success() }"], ["218", "  isComplete = done"], ["219", "}"]].map(([n, l]) => (
          <p key={n} className="flex gap-4 whitespace-pre"><span className="w-7 shrink-0 text-right text-[#fff]/30">{n}</span>{l}</p>
        ))}
      </div>
      <div className="relative w-[92px] shrink-0 border-l border-[#fff]/10 px-2.5 py-3">
        {bars.map((b, i) => <i key={i} className={cn("mb-[3px] block h-[2px] rounded-full", b.c)} style={{ width: `${b.w}%`, marginLeft: b.ind }} />)}
        <span className="absolute inset-x-1 top-[38%] h-[42px] rounded-[4px] bg-[#fff]/12 ring-1 ring-[#fff]/30" />
      </div>
    </div>
  );
}
/** Top left, option 2: the file dragged into an Xcode project, landing in its folder. */
function TopDrag() {
  return (
    <div className="absolute top-6 right-6 -bottom-px left-6 md:left-[36%]">
      <div className="absolute inset-0 overflow-hidden rounded-t-[14px] bg-[#0c0c0c]/92 text-[#fff] ring-1 ring-[#fff]/10 backdrop-blur-md">
        <div className="flex h-9 items-center gap-1.5 border-b border-[#fff]/10 px-3.5">
          {[0, 1, 2].map((i) => <i key={i} className="size-2 rounded-full bg-[#fff]/20" />)}
          <span className="ml-3 text-[11.5px] text-[#fff]/60">Checkout · Xcode</span>
        </div>
        <div className="w-[230px] px-2 py-3 font-mono text-[12px]">
          {[["▾ Checkout", 0, ""], ["▾ Sources", 1, ""], ["CheckoutView.swift", 2, ""], ["▾ Pieces", 2, "drop"], ["", 3, "slot"], ["Assets.xcassets", 1, ""]].map(([n, d, k], i) => (
            <p key={i} className={cn("rounded-[7px] py-1", k === "drop" && "bg-[#c4f6ee]/15 text-[#c4f6ee] ring-1 ring-[#c4f6ee]/40", k === "slot" && "h-[2px] bg-[#c4f6ee] py-0", !k && "text-[#fff]/60")} style={{ paddingLeft: 10 + (d as number) * 14 }}>{n}</p>
          ))}
        </div>
      </div>
      {/* The file on its way in, with the cursor */}
      <div className="absolute top-[118px] left-[190px] flex rotate-[-3deg] items-center gap-3 rounded-[12px] bg-[#1b1b1b] px-3.5 py-2.5 text-[#fff] shadow-[0_12px_30px_#0008] ring-1 ring-[#fff]/20">
        <span className="rounded-[6px] bg-[#ff0000]/25 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#ff8a65]">swift</span>
        <div><p className="text-[13px]">SlideToPay.swift</p><p className="text-[11px] text-[#fff]/50">514 lines</p></div>
        <span className="absolute -right-3 -bottom-4 text-[22px] text-[#fff] drop-shadow">➚</span>
      </div>
    </div>
  );
}
/** Top left, option 3: the code with notes in the margin, pointing at what each part does. */
function TopNotes() {
  const lines: [string, string?][] = [
    ["func release(at x: CGFloat) {"], ["  let done = x > track * 0.9", "Past 90% counts as done"], ["  withAnimation(.spring) {"], ["    offset = done ? track : 0", "Springs back if let go early"], ["  }"], ["  if done { haptics.success() }", "A haptic at the end"], ["  isComplete = done"], ["}"],
  ];
  return (
    <div className="absolute top-6 right-6 -bottom-px left-6 overflow-hidden rounded-t-[14px] bg-[#0c0c0c]/92 py-4 text-[#fff] ring-1 ring-[#fff]/10 backdrop-blur-md md:left-[36%]">
      <p className={cn("mb-2 px-5 text-[#fff]/45", mono)}>SlideToPay.swift</p>
      {lines.map(([l, note], i) => (
        <div key={i} className={cn("flex items-center gap-3 pr-4 pl-5", note && "bg-[#fff]/[0.04]")}>
          <p className={cn("w-[58%] shrink-0 whitespace-pre", mono, note && "text-[#fff]")}>{l}</p>
          {note && <span className="flex items-center gap-2 text-[12px] text-[#c4f6ee]"><i className="h-px w-5 bg-[#c4f6ee]/60" />{note}</span>}
        </div>
      ))}
    </div>
  );
}
/* Round 5 (Saivion, 4:05 PM): none of 1 to 3; app-window takes like MobileShaders' "Straight into your app". */
const pieceImg = (slug: string, t: "light" | "dark") => `/landing/pieces/${slug}-${t}.webp`;
function WinBar({ path }: { path: string }) {
  return (
    <div className="flex h-9 shrink-0 items-center gap-1.5 border-b border-[#fff]/10 px-3.5">
      {[0, 1, 2].map((i) => <i key={i} className="size-2 rounded-full bg-[#fff]/20" />)}
      <span className="ml-3 text-[11.5px] text-[#fff]/45">{path}</span>
    </div>
  );
}
/** Option 4: a piece's page, the add panel open on it: SwiftUI file, CLI or agent. */
function TopAddPanel() {
  return (
    <div className="absolute top-6 right-6 -bottom-px left-6 flex flex-col overflow-hidden rounded-t-[14px] bg-[#0c0c0c]/92 text-[#fff] ring-1 ring-[#fff]/10 backdrop-blur-md md:left-[36%]">
      <WinBar path="Components / Date Strip" />
      <div className="relative flex flex-1 gap-3 p-3">
        {(["dark", "light"] as const).map((t) => (
          <div key={t} className={cn("flex h-[300px] w-[150px] shrink-0 flex-col overflow-hidden rounded-[26px] border-[5px] border-[#222] pt-8", t === "light" ? "bg-[#f4f2ee]" : "bg-[#111]")}>
            {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
            <img src={pieceImg("date-strip", t)} alt="" loading="lazy" className="block w-full" />
            <div className="mt-2 space-y-1.5 px-2.5">{[0, 1].map((i) => <i key={i} className={cn("block h-7 rounded-[8px]", t === "light" ? "bg-[#0000000d]" : "bg-[#ffffff12]")} />)}</div>
          </div>
        ))}
        <div className="absolute top-4 right-4 w-[210px] rounded-[14px] bg-[#1a1a1a] p-3.5 shadow-[0_16px_40px_#000a] ring-1 ring-[#fff]/12">
          <p className="text-[13px]">Add Date Strip</p>
          <p className="mb-3 text-[11.5px] text-[#fff]/45">One Swift file for your app</p>
          <div className="mb-3 grid grid-cols-3 rounded-[9px] bg-[#fff]/8 p-0.5 text-center text-[11px]">
            {["CLI", "Agent", "File"].map((x, i) => <span key={x} className={cn("rounded-[7px] py-1", i === 0 ? "bg-[#fff]/15 text-[#fff]" : "text-[#fff]/50")}>{x}</span>)}
          </div>
          <p className="mb-2.5 truncate rounded-[8px] bg-[#000] px-2.5 py-2 font-mono text-[11px] text-[#fff]/80">npx swiftpieces add DateStrip</p>
          <span className="block rounded-[10px] bg-[#fff] py-2 text-center text-[12.5px] font-medium text-[#111]">Copy command</span>
        </div>
      </div>
    </div>
  );
}
/** Option 5: a real screen built from pieces, each labelled where it sits. */
function TopComposed() {
  const parts = [["Date Strip", "date-strip", "top-[64px]"], ["Wallet Stack", "wallet-stack", "top-[178px]"], ["Rating Scrub", "rating-scrub", "top-[292px]"]] as const;
  return (
    <div className="absolute top-6 right-6 -bottom-px left-6 md:left-[36%]">
      <div className="absolute top-0 left-[8%] flex h-[420px] w-[210px] flex-col gap-1.5 overflow-hidden rounded-[34px] border-[6px] border-[#141414] bg-[#111] px-2 pt-10">
        {parts.map(([, slug]) => (
          // eslint-disable-next-line @next/next/no-img-element -- static stills
          <img key={slug} src={pieceImg(slug, "dark")} alt="" loading="lazy" className="block h-[108px] w-full rounded-[12px] object-cover" />
        ))}
      </div>
      {parts.map(([name, , top]) => (
        <span key={name} className={cn("absolute left-[calc(8%+218px)] flex items-center gap-2 text-[12.5px] text-[#fff]", top)}>
          <i className="h-px w-8 bg-[#fff]/50" />
          <span className="rounded-[9px] bg-[#000]/55 px-2.5 py-1 ring-1 ring-[#fff]/15 backdrop-blur-md">{name}<span className="ml-1.5 text-[#fff]/45">.swift</span></span>
        </span>
      ))}
    </div>
  );
}
/** Option 6: the library as a window of tiles, one picked with its file ready to add. */
function TopCatalog() {
  const tiles = ["date-strip", "wallet-stack", "rating-scrub", "now-playing", "scrub-chart", "voice-recorder"];
  return (
    <div className="absolute top-6 right-6 -bottom-px left-6 flex flex-col overflow-hidden rounded-t-[14px] bg-[#0c0c0c]/92 text-[#fff] ring-1 ring-[#fff]/10 backdrop-blur-md md:left-[36%]">
      <WinBar path="swiftpieces.com / components" />
      <div className="grid grid-cols-3 gap-2 p-3">
        {tiles.map((slug, i) => (
          <div key={slug} className={cn("relative overflow-hidden rounded-[10px] bg-[#111] ring-1", i === 1 ? "ring-[#c4f6ee]" : "ring-[#fff]/8")}>
            {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
            <img src={pieceImg(slug, "dark")} alt="" loading="lazy" className="block aspect-[4/3] w-full object-cover" />
            {i === 1 && <span className="absolute right-1.5 bottom-1.5 rounded-[7px] bg-[#c4f6ee] px-2 py-0.5 text-[10.5px] font-medium text-[#0b3b36]">+ Add</span>}
          </div>
        ))}
      </div>
      <p className="mt-auto border-t border-[#fff]/10 px-4 py-2.5 font-mono text-[11.5px] text-[#fff]/55">Added WalletStack.swift · 1 file · yours to edit</p>
    </div>
  );
}

/* Round 6 (Saivion, 4:07 PM: "more variations"). */
const glass = "bg-[#0c0c0c]/88 text-[#fff] ring-1 ring-[#fff]/12 backdrop-blur-md";
/** 7: a package next to a piece: a sealed box with versions to chase, and an open file. */
function TopVersus() {
  return (
    <div className="absolute top-6 right-6 bottom-6 left-6 grid grid-cols-2 gap-3 md:left-[36%]">
      <div className={cn("flex flex-col rounded-[14px] p-5 opacity-80", glass)}>
        <p className="text-[12px] text-[#fff]/45">A package</p>
        <div className="my-auto grid place-items-center">
          <span className="grid size-20 place-items-center rounded-[18px] bg-[#fff]/8 text-[34px] ring-1 ring-[#fff]/15">▣</span>
        </div>
        {[["Version", "4.2.1"], ["Update", "4.3.0 available"], ["Source", "Closed"]].map(([k, v]) => <p key={k} className="flex justify-between border-t border-[#fff]/10 py-1.5 text-[12px]"><span className="text-[#fff]/45">{k}</span><span className="text-[#fff]/75">{v}</span></p>)}
      </div>
      <div className={cn("flex flex-col rounded-[14px] p-5 ring-[#c4f6ee]/40", glass)}>
        <p className="text-[12px] text-[#c4f6ee]">A piece</p>
        <div className={cn("my-auto space-y-0.5 text-[#fff]/80", mono)}>
          <p><span className={kw}>struct</span> DateStrip</p><p className="pl-3">var selection</p><p className="pl-3">func page(by:)</p><p className="pl-3 text-[#fff]/40">// yours now</p>
        </div>
        {[["Version", "Yours"], ["Update", "When you want"], ["Source", "Every line"]].map(([k, v]) => <p key={k} className="flex justify-between border-t border-[#fff]/10 py-1.5 text-[12px]"><span className="text-[#fff]/45">{k}</span><span>{v}</span></p>)}
      </div>
    </div>
  );
}
/** 8: no window, just the code set large on the glass, a cursor in it. */
function TopType() {
  return (
    <div className="absolute right-6 bottom-6 left-6 font-mono text-[17px] leading-[1.7] tracking-[-0.01em] text-[#fff] md:left-[36%] md:text-[19px]">
      <p><span className={kw}>struct</span> DateStrip: View {"{"}</p>
      <p className="pl-6">@Binding <span className={kw}>var</span> selection: Date</p>
      <p className="pl-6"><span className={kw}>var</span> tint: Color = .<span className="bg-[#c4f6ee]/25 text-[#c4f6ee]">red</span><i className="ml-0.5 inline-block h-[20px] w-[2px] translate-y-[4px] animate-pulse bg-[#c4f6ee]" /></p>
      <p className="pl-6 text-[#fff]/40">// one file, every line yours</p>
      <p>{"}"}</p>
    </div>
  );
}
/** 9: the phone with the piece in a real Bookings screen, its file card laid over the phone's side. */
const STAYS = [
  { name: "Hotel Alma", where: "Lisbon · 2 nights", time: "Check in 3 PM", price: "$158", g: "from-[#4a0a08] via-[#ff0000] to-[#d4a0e6]" },
  { name: "Casa Mar", where: "Porto · 1 night", time: "Check in 2 PM", price: "$94", g: "from-[#1d2a44] via-[#d4a0e6] to-[#c4f6ee]" },
  { name: "Quinta Sol", where: "Sintra · 3 nights", time: "Check in 4 PM", price: "$312", g: "from-[#4a0a08] via-[#ff0000] to-[#ffc1d6]" },
];
function TopPhoneCode() {
  return (
    <div className="absolute top-6 right-6 -bottom-px left-6 md:left-[36%]">
      <div className="absolute top-0 left-0 flex h-[440px] w-[224px] flex-col overflow-hidden rounded-t-[36px] border-[6px] border-b-0 border-[#1a1a1a] bg-[#0b0b0b] text-[#fff] [&>*]:shrink-0">
        {/* Status bar and island */}
        <div className="relative flex h-9 items-center justify-between px-5 pt-1 text-[10.5px] font-semibold">
          <span>9:41</span>
          <span className="absolute top-2 left-1/2 h-[18px] w-[64px] -translate-x-1/2 rounded-full bg-[#000]" />
          <span className="flex items-center gap-1"><i className="h-[7px] w-[11px] rounded-[2px] border border-[#fff]/70" /></span>
        </div>
        {/* Large title */}
        <div className="flex items-end justify-between px-4 pt-2 pb-1.5">
          <div><p className="text-[10.5px] text-[#fff]/45">Thursday, Nov 5</p><p className="text-[20px] font-semibold tracking-[-0.02em]">Bookings</p></div>
          <i className="size-7 rounded-full bg-[linear-gradient(135deg,#ff0000,#d4a0e6)]" />
        </div>
        {/* The piece: Date Strip, Thursday picked */}
        <div className="px-3 pt-2 pb-3">
          <div className="mb-2 flex items-center justify-between px-1 text-[11px] font-semibold">
            <span>November 2026</span>
            <span className="flex gap-2 text-[#fff]/40"><i className="not-italic">‹</i><i className="not-italic">›</i></span>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {[["M", 2], ["T", 3], ["W", 4], ["T", 5], ["F", 6], ["S", 7], ["S", 8]].map(([d, n], i) => (
              <div key={i} className={cn("flex flex-col items-center gap-1 rounded-[11px] py-1.5", i === 3 ? "bg-[#ff0000] text-[#fff]" : "text-[#fff]/80")}>
                <span className={cn("text-[8.5px] font-medium", i === 3 ? "text-[#fff]/85" : "text-[#fff]/40")}>{d}</span>
                <span className="text-[12px] font-semibold tabular-nums">{n}</span>
                <i className={cn("size-[3px] rounded-full", i === 3 ? "bg-[#fff]" : [1, 4].includes(i) ? "bg-[#fff]/35" : "bg-transparent")} />
              </div>
            ))}
          </div>
        </div>
        {/* Stays on the chosen day */}
        <p className="px-4 pb-1.5 text-[10.5px] font-medium text-[#fff]/45">3 stays</p>
        <div className="space-y-1.5 px-2.5">
          {STAYS.map((x) => (
            <div key={x.name} className="flex items-center gap-2.5 rounded-[13px] bg-[#fff]/[0.06] p-2">
              <i className={cn("size-10 shrink-0 rounded-[9px] bg-gradient-to-br", x.g)} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11.5px] font-semibold">{x.name}</p>
                <p className="truncate text-[9.5px] text-[#fff]/50">{x.where}</p>
                <p className="truncate text-[9.5px] text-[#fff]/35">{x.time}</p>
              </div>
              <span className="text-[11px] font-semibold tabular-nums">{x.price}</span>
            </div>
          ))}
        </div>
      </div>
      <div className={cn("absolute top-[132px] right-0 w-[min(280px,52%)] rounded-[14px] p-4 shadow-[0_18px_40px_#0009]", glass)}>
        <p className="mb-2 flex items-center gap-2 text-[12px]"><span className="rounded-[5px] bg-[#ff0000]/25 px-1.5 font-mono text-[10px] font-semibold text-[#ff8a65]">swift</span>DateStrip.swift <span className="ml-auto text-[#fff]/40">577 lines</span></p>
        <div className={cn("text-[#fff]/80", mono)}>
          <p><span className={kw}>struct</span> DateStrip: View {"{"}</p><p className="pl-4">@Binding <span className={kw}>var</span> selection</p><p className="pl-4"><span className={kw}>var</span> tint = .red</p><p>{"}"}</p>
        </div>
      </div>
    </div>
  );
}
/** 10: the file's facts as glass cells: one file, no dependencies, its lines, its floor. */
function TopFacts() {
  const facts = [["1", "Swift file"], ["0", "dependencies"], ["577", "lines to read"], ["17", "iOS and up"]];
  return (
    <div className="absolute top-6 right-6 bottom-6 left-6 flex flex-col gap-3 md:left-[36%]">
      <p className={cn("rounded-[12px] px-4 py-3 font-mono text-[12.5px]", glass)}>Sources/Pieces/<span className="text-[#c4f6ee]">DateStrip.swift</span></p>
      <div className="grid flex-1 grid-cols-2 gap-3">
        {facts.map(([n, l]) => (
          <div key={l} className={cn("flex flex-col justify-end rounded-[14px] p-4", glass)}>
            <p className="text-[44px] leading-none tracking-[-0.04em]">{n}</p>
            <p className="mt-1.5 text-[12.5px] text-[#fff]/55">{l}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
/** 11: Xcode, three panes: navigator, the file, the canvas preview. */
function TopXcode() {
  return (
    <div className={cn("absolute top-6 right-6 -bottom-px left-6 flex flex-col overflow-hidden rounded-t-[14px] md:left-[36%]", glass)}>
      <WinBar path="Bookings · DateStrip.swift" />
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-[120px] shrink-0 border-r border-[#fff]/10 py-2 font-mono text-[11px] lg:block">
          {["▾ Bookings", "  App.swift", "▾ Pieces", "  DateStrip", "  RoomCard"].map((n, i) => <p key={i} className={cn("px-2.5 py-0.5 whitespace-pre", i === 3 ? "bg-[#fff]/12 text-[#fff]" : "text-[#fff]/45")}>{n}</p>)}
        </div>
        <div className={cn("min-w-0 flex-1 px-4 py-3", mono)}>
          <p><span className={kw}>struct</span> DateStrip: View {"{"}</p>
          <p className="pl-4">@Binding <span className={kw}>var</span> selection: Date</p>
          <p className="pl-4"><span className={kw}>var</span> body: <span className={kw}>some</span> View {"{"}</p>
          <p className="pl-8">HStack {"{"} days {"}"}</p>
          <p className="pl-4">{"}"}</p>
          <p>{"}"}</p>
        </div>
        <div className="flex w-[44%] shrink-0 flex-col items-center border-l border-[#fff]/10 bg-[#111]">
          <p className="py-2 text-[10.5px] text-[#fff]/40">Preview</p>
          <div className="h-[220px] w-[118px] overflow-hidden rounded-[22px] border-[4px] border-[#222] bg-[#111] pt-6">
            {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
            <img src={pieceImg("date-strip", "dark")} alt="" loading="lazy" className="block w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

const TOP_OPTS = { 1: TopMinimap, 2: TopDrag, 3: TopNotes, 4: TopAddPanel, 5: TopComposed, 6: TopCatalog, 7: TopVersus, 8: TopType, 9: TopPhoneCode, 10: TopFacts, 11: TopXcode } as const;

const FILE_OPTS = { 1: FileNoDeps, 2: FileCommit, 3: FileCard } as const;
const USE_OPTS = { 1: UseState, 2: UsePreview, 3: UseCopy } as const;

const SETS = {
  1: { shader: "aura", file: FileEdit, use: UseComplete, looks: LooksSlider },
  2: { shader: "fluted", file: FileStack, use: UseTerminal, looks: LooksPhones },
  3: { shader: "mesh", file: FileSplit, use: UseBig, looks: LooksCards },
} as const;
export type BentoSet = keyof typeof SETS;

function VariantA({ set = 1, opt }: { set?: BentoSet; opt?: keyof typeof TOP_OPTS }) {
  const { total, byCat } = useCounts();
  // Round 3: fluted glass and the set 1 slider, with the file and one-line options.
  const S = opt ? { shader: "fluted" as const, file: TOP_OPTS[opt], use: UseNoDeps, looks: LooksSlider } : SETS[set];
  return (
    <>
      <InkTile mode={S.shader} seed={3} className="h-[420px] md:col-span-8">
        <Words onInk {...T.file} />
        <S.file />
      </InkTile>
      <InkTile mode="dither" seed={7} href="/components" className="h-[420px] md:col-span-4">
        <Words onInk {...T.count} />
        <div className="relative mt-auto flex items-baseline gap-3 px-6 pb-6 text-[#fff]">
          <span className="text-[80px] leading-none tracking-[-0.05em]">{total}</span>
          <span className="text-[14px] text-[#fff]/65">pieces in {byCat.length} categories</span>
        </div>
      </InkTile>
      <Tile className="h-[340px] md:col-span-4">
        <Words {...(opt ? T.deps : T.use)} />
        <S.use />
      </Tile>
      <Tile href={pageOf("RingBreakdown")} className="h-[340px] md:col-span-4">
        <Words {...T.looks} />
        <S.looks />
      </Tile>
      <InkTile mode="halftone" seed={11} href={pageOf("TimerDial")} className="h-[340px] md:col-span-4">
        <Words onInk {...T.done} />
        <Chips glass className="relative mt-auto px-6 pb-6" />
      </InkTile>
    </>
  );
}

/* ---------- B: Stage. A piece in a phone leads; the editor moves to a smaller tile. ---------- */
function VariantB() {
  const { total, byCat } = useCounts();
  return (
    <>
      <InkTile mode="halftone" seed={5} className="h-[440px] md:col-span-8">
        <Words onInk {...T.use} />
        <UseLine className="absolute bottom-6 left-6 z-10 hidden bg-[#0c0c0c]/85 text-[#fff] ring-[#fff]/15 backdrop-blur-md sm:block" />
        <Phone className="absolute -bottom-10 left-1/2 h-[380px] w-[200px] -translate-x-1/2 px-3 pt-10 md:left-[62%]">
          <div className={cn("mt-auto mb-12 overflow-hidden rounded-[12px]", stillGround)}>
            <Still name={SLIDE} alt="Slide to Pay" className="block w-full" />
          </div>
        </Phone>
      </InkTile>
      <Tile href="/components" className="h-[440px] md:col-span-4">
        <Words {...T.count} />
        <p className="mt-auto px-6 text-[80px] leading-none tracking-[-0.05em]">{total}</p>
        <ul className="flex flex-wrap gap-1.5 px-6 pt-4 pb-6">
          {byCat.slice(0, 9).map((c) => (
            <li key={c.id} className="inline-flex h-7 items-center gap-1.5 rounded-[11px] border border-[var(--line-strong)] px-2.5 text-[12.5px]">
              {categoryTitle(c.id)} <span className="text-subtle">{c.n}</span>
            </li>
          ))}
        </ul>
      </Tile>
      <InkTile mode="contour" seed={3} className="h-[340px] md:col-span-4">
        <Words onInk {...T.file} />
        <Editor tree={false} className="absolute top-[128px] right-0 -bottom-px left-6 rounded-tl-[14px]" />
      </InkTile>
      <Tile href={pageOf("RingBreakdown")} className="h-[340px] md:col-span-4">
        <Words {...T.looks} />
        <BothLooks className="mx-6 mt-auto aspect-[16/10] rounded-t-[14px]" />
      </Tile>
      <InkTile mode="dither" seed={9} href={pageOf("TimerDial")} className="h-[340px] md:col-span-4">
        <Words onInk {...T.done} />
        <div className={cn("absolute right-6 -bottom-px left-6 h-[150px] overflow-hidden rounded-t-[14px]", "bg-[#111]")}>
          {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
          <img src="/landing/pieces/timer-dial-dark.webp" alt="Timer Dial" loading="lazy" className="size-full object-cover object-top" />
        </div>
      </InkTile>
    </>
  );
}

/* ---------- C: Panels. Every tile is plain; the shaders sit inside as framed panels, the item on top. ---------- */
function Panel({ mode, seed, className, children }: { mode: TileShaderMode; seed: number; className?: string; children: ReactNode }) {
  return (
    <div className={cn("relative mx-2 mt-auto mb-2 overflow-hidden rounded-[16px]", ink, className)}>
      <TileShader mode={mode} seed={seed} className="[&>div:last-child]:hidden" />
      <div className="relative flex size-full items-center justify-center">{children}</div>
    </div>
  );
}
function VariantC() {
  const { total, byCat } = useCounts();
  return (
    <>
      <Tile className="h-[440px] md:col-span-8">
        <Words {...T.file} />
        <Panel mode="contour" seed={3} className="h-[300px] items-end">
          <Editor className="absolute top-8 right-8 -bottom-px left-8 rounded-t-[14px]" />
        </Panel>
      </Tile>
      <Tile href="/components" className="h-[440px] md:col-span-4">
        <Words {...T.count} />
        <Panel mode="dither" seed={7} className="h-[300px]">
          <div className="text-center text-[#fff]">
            <p className="text-[88px] leading-none tracking-[-0.05em]">{total}</p>
            <p className="mt-2 text-[13px] text-[#fff]/70">pieces in {byCat.length} categories</p>
          </div>
        </Panel>
      </Tile>
      <Tile className="h-[360px] md:col-span-4">
        <Words {...T.use} />
        <Panel mode="halftone" seed={5} className="h-[220px] flex-col">
          <div className="flex w-full flex-col items-center gap-3 px-6">
            <p className={cn("w-full rounded-[10px] bg-[#0c0c0c]/85 px-3 py-2 text-[#fff] ring-1 ring-[#fff]/15 backdrop-blur-md", mono)}>{USE_LINE}</p>
            <div className="w-[78%] overflow-hidden rounded-[12px] bg-[#111]">
              {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
              <img src="/previews/controls/slide-to-pay/slide-to-pay-dark.webp" alt="Slide to Pay" loading="lazy" className="block w-full" />
            </div>
          </div>
        </Panel>
      </Tile>
      <Tile href={pageOf("RingBreakdown")} className="h-[360px] md:col-span-4">
        <Words {...T.looks} />
        <BothLooks className="mx-2 mt-auto mb-2 h-[220px] rounded-[16px]" />
      </Tile>
      <Tile href={pageOf("TimerDial")} className="h-[360px] md:col-span-4">
        <Words {...T.done} />
        <div className={cn("relative mx-2 mt-auto mb-2 h-[220px] overflow-hidden rounded-[16px]", stillGround)}>
          <Still name={piece("timer-dial")} alt="Timer Dial" className="size-full object-contain" />
          <Chips className="absolute inset-x-0 bottom-3 justify-center" />
        </div>
      </Tile>
    </>
  );
}

/* ---------- D: Three and two. Three tall tiles, then a wide one and a square one. ---------- */
function VariantD() {
  const { total, byCat } = useCounts();
  return (
    <>
      <InkTile mode="contour" seed={3} className="h-[440px] md:col-span-4">
        <Words onInk {...T.file} />
        <Editor tree={false} className="absolute top-[140px] -right-px -bottom-px left-6 rounded-tl-[14px]" />
      </InkTile>
      <InkTile mode="dither" seed={7} href="/components" className="h-[440px] md:col-span-4">
        <Words onInk {...T.count} />
        <div className="relative mt-auto px-6 pb-6 text-[#fff]">
          <p className="text-[96px] leading-none tracking-[-0.05em]">{total}</p>
          <p className="mt-2 text-[14px] text-[#fff]/65">pieces in {byCat.length} categories</p>
        </div>
      </InkTile>
      <Tile className="h-[440px] md:col-span-4">
        <Words {...T.use} />
        <UseLine className="mx-6 mt-5" />
        <Phone className="mx-auto mt-6 h-[300px] w-[180px] translate-y-6 px-2.5 pt-9">
          <div className={cn("mt-auto mb-10 overflow-hidden rounded-[12px]", stillGround)}>
            <Still name={SLIDE} alt="Slide to Pay" className="block w-full" />
          </div>
        </Phone>
      </Tile>
      <Tile href={pageOf("RingBreakdown")} className="h-[360px] md:col-span-8">
        <div className="flex h-full flex-col md:flex-row">
          <Words {...T.looks} className="md:w-[280px] md:shrink-0" />
          <BothLooks className="mx-6 mt-6 flex-1 rounded-t-[14px] md:mt-6 md:mr-6 md:ml-0" />
        </div>
      </Tile>
      <InkTile mode="halftone" seed={11} href={pageOf("TimerDial")} className="h-[360px] md:col-span-4">
        <Words onInk {...T.done} />
        <Chips glass className="relative mt-auto px-6 pb-6" />
      </InkTile>
    </>
  );
}

/* ---------- E: Clear glass (2026-12-16, the C10-Home boards). Tray-and-well tiles, ink and greys, no
   shaders: a phone with Date Strip and its file, the count, the empty dependencies, both looks, the craft. ---------- */
/**
 * A tray-and-well tile: the well framed by an 8px tray, radius 28; its words at the top left. It tracks the
 * pointer like the agent scene (Saivion, 2026-12-22), and its visual sits in a `Parallax` layer that drifts with it.
 */
function WellTile({ href, className, children }: { href?: string; className?: string; children: ReactNode }) {
  return <Tilt href={href} className={cn("tray-card group relative flex min-w-0 flex-col overflow-hidden text-foreground", className)}>{children}</Tilt>;
}
function GlassWords({ title, line }: { title: ReactNode; line: ReactNode }) {
  return (
    <div className="relative z-10 max-w-[240px] px-[22px] pt-[22px]">
      <p className="text-[15px] font-medium tracking-[-0.01em]">{title}</p>
      <p className="mt-1.5 text-[13px] leading-[19px] text-pretty text-muted">{line}</p>
    </div>
  );
}
function CodeCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("glass rounded-[22px] px-4 py-3.5 font-mono text-[12.5px] leading-[1.6] text-foreground", className)}>{children}</div>;
}
/* ---------- 2026-12-18 (Saivion): the file tile shows the editor mid-edit; the light-and-dark tile became
   the agent tile. ---------- */
const red = "text-[#ff0000]";

/** The file tile: the editor, mid-edit. One line out, one line in, the cursor on it. */
function GlassEditor({ className }: { className?: string }) {
  const rows: [string, string, ""|"del"|"add"|"dim"][] = [
    ["38", "func release(at x: CGFloat) {", ""],
    ["39", "  if x > track * 0.9 {", ""],
    ["40", "    complete()", ""],
    ["41", "  } else {", ""],
    ["42", "    springBack()", "del"],
    ["42", "    snap(to: x > track / 2)", "add"],
    ["43", "  }", ""],
    ["44", "}", ""],
    ["45", "", ""],
    ["46", "// your copy, your rules", "dim"],
  ];
  return (
    <div className={cn("glass flex flex-col overflow-hidden rounded-t-[22px]", className)}>
      <div className="flex h-10 shrink-0 items-center gap-1.5 border-b border-line px-4">
        {[0, 1, 2].map((i) => <i key={i} className="size-2.5 rounded-full bg-foreground/15" />)}
        <span className="ml-3 rounded-[8px] bg-foreground/[0.06] px-2 py-0.5 font-mono text-[11.5px]">SlideToPay.swift</span>
        <span className="font-mono text-[11.5px] text-subtle">CheckoutView.swift</span>
        <span className="ml-auto text-[11px] text-subtle">Edited</span>
      </div>
      <div className="py-3 font-mono text-[12.5px] leading-[1.75]">
        {rows.map(([n, code, k], i) => (
          <p key={i} className={cn("flex gap-4 px-4 whitespace-pre", k === "del" && "bg-[#ff0000]/[0.07] text-subtle line-through decoration-[#ff0000]/50", k === "add" && "bg-foreground/[0.05]", k === "dim" && "text-subtle")}>
            <span className={cn("w-5 shrink-0 text-right text-subtle", k === "del" && red)}>{k === "del" ? "−" : k === "add" ? "+" : n}</span>{code}
            {k === "add" && <i className="ml-0.5 inline-block h-[16px] w-[2px] translate-y-[3px] animate-pulse bg-[#ff0000]" />}
          </p>
        ))}
      </div>
    </div>
  );
}


/** The agent tile (Saivion, 2026-12-18, in place of light and dark): the ask, and the MCP install as the reply. */
function AgentAsk({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2 text-[12.5px]", className)}>
      <p className="self-end rounded-[16px] rounded-br-[6px] bg-foreground/[0.07] px-3.5 py-2">Add a slide to pay to checkout</p>
      <div className="glass self-start rounded-[16px] rounded-bl-[6px] px-3.5 py-2.5">
        <p className="font-mono text-[11.5px] text-subtle">install_piece(&quot;SlideToPay&quot;)</p>
        <p className="mt-1 flex items-center gap-2"><i className="size-1.5 rounded-full bg-[#ff0000]" />Added SlideToPay.swift</p>
      </div>
    </div>
  );
}
function VariantE() {
  const { total, byCat } = useCounts();
  return (
    <>
      <WellTile href={pageOf("SlideToPay")} className="h-[440px] md:col-span-8">
        <GlassWords {...T.file} />
        {/* Runs 16px past the well's bottom edge, so drifting up never shows its foot. */}
        <Parallax depth={10} className="absolute right-6 -bottom-4 left-6 md:left-[38%]">
          <GlassEditor className="h-[346px]" />
        </Parallax>
      </WellTile>
      <WellTile href="/components" className="h-[260px] md:col-span-4 md:h-[440px]">
        <GlassWords {...T.count} />
        <Parallax depth={10} className="relative mt-auto flex items-baseline gap-3 px-[22px] pb-[22px]">
          <span className="text-[72px] leading-none tracking-[-0.05em] tabular-nums">{total}</span>
          <span className="text-[13px] text-muted">pieces in {byCat.length} categories</span>
        </Parallax>
      </WellTile>
      <WellTile className="h-[300px] md:col-span-4">
        <GlassWords {...T.deps} />
        <Parallax depth={10} className="mx-[22px] mt-auto mb-[22px]">
          <CodeCard>
            <p>dependencies: [</p>
            <p className="pl-4 text-subtle">// nothing</p>
            <p>]</p>
          </CodeCard>
        </Parallax>
      </WellTile>
      <WellTile href="/docs/mcp" className="h-[300px] md:col-span-4">
        <GlassWords {...T.agent} />
        <Parallax depth={10} className="mx-[22px] mt-auto mb-[22px]">
          <AgentAsk />
        </Parallax>
      </WellTile>
      <WellTile href={pageOf("TimerDial")} className="h-[300px] md:col-span-4">
        <GlassWords {...T.done} />
        <Parallax depth={10} className="relative mt-auto px-[22px] pb-[22px]">
          <ul className="flex flex-wrap gap-1.5">
            {CHIPS.map((c) => <li key={c} className="chip h-7 rounded-[11px] px-2.5 text-[12.5px]">{c}</li>)}
          </ul>
        </Parallax>
      </WellTile>
    </>
  );
}

const VARIANTS: Record<BentoVariant, (p: { set?: BentoSet; opt?: keyof typeof TOP_OPTS }) => ReactNode> = { A: VariantA, B: VariantB, C: VariantC, D: VariantD, E: VariantE };

export function SourceBento({ variant = "E", set = 1, opt = 9 }: { variant?: BentoVariant; set?: BentoSet; opt?: keyof typeof TOP_OPTS }) {
  const Body = VARIANTS[variant];
  return (
    <Band>
      <LandingHead title="Source code, not a package." muted="Yours to read and change." body="Every piece is one Swift file in your project. Nothing to update, nothing to lock you in." />
      <Reveal className="grid gap-4 md:grid-cols-12">
        <Body set={set} opt={opt} />
      </Reveal>
    </Band>
  );
}
