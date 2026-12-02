import { LogoMark } from "@/components/ui/logo";
import { LAYOUTS, SIZES } from "@/lib/screenshots/model";

/**
 * The studio as the server draws it, while the live one loads: the same frame, with quiet
 * placeholders where the panel's fields and the canvas's shots go, and what the studio does in
 * words for crawlers and readers without JavaScript. Nothing here is interactive.
 */
export function StudioShell() {
  return (
    <div aria-busy="true" className="grid size-full grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,56fr)_minmax(0,44fr)] bg-surface lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-3 lg:p-3 xl:grid-cols-[372px_minmax(0,1fr)]">
      <div className="relative min-h-0 min-w-0 overflow-hidden bg-background lg:order-2 lg:rounded-[22px] lg:ring-1 lg:ring-[var(--line)]">
        <div className="flex size-full items-center justify-center gap-5 px-8 pt-[84px] pb-14">
          {[0, 1, 2].map((i) => <div key={i} className="aspect-[1320/2868] h-full max-h-[760px] animate-pulse rounded-[14px] bg-foreground/[.05]" />)}
        </div>
      </div>
      <aside className="flex min-h-0 flex-col overflow-hidden bg-surface-2 ring-1 ring-[var(--line)] max-lg:rounded-t-[22px] lg:order-1 lg:rounded-[22px]">
        <div className="flex h-[58px] flex-none items-center gap-2.5 pr-3 pl-5">
          <span className="flex-none [&_img]:size-[22px]"><LogoMark /></span>
          <h1 className="min-w-0 flex-1 truncate text-[15.5px] font-semibold tracking-[-0.03em]">Screenshot Studio</h1>
        </div>
        <div className="flex flex-col gap-1.5 px-4">
          {[36, 72, 20, 60, 60, 20, 66, 66].map((h, i) => <div key={i} className="animate-pulse rounded-[15px] bg-surface" style={{ height: h }} />)}
        </div>
        <section className="sr-only">
          <p>Make App Store screenshots in your browser: drop in your screens, write a headline, pick a layout and a background, and export at the exact sizes App Store Connect asks for. Free to try; export with Pro or the Studio add-on. Nothing is uploaded.</p>
          <h2>Layouts</h2>
          <ul>{LAYOUTS.map((l) => <li key={l.id}>{l.name}: {l.hint}</li>)}</ul>
          <h2>Export sizes</h2>
          <ul>{SIZES.map((s) => <li key={s.id}>{s.label}, {s.w} × {s.h} px. {s.note}</li>)}</ul>
        </section>
      </aside>
    </div>
  );
}
