import { Arrow, Button } from "@/components/ui/button";
import { ProBadge } from "@/components/ui/pro-badge";
import { proPlans } from "@/lib/pro-catalog";
import { pro } from "@/lib/site";
import { cn } from "@/lib/cn";

function Check() {
  return <svg aria-hidden viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0 text-foreground" fill="none" stroke="currentColor" strokeWidth="1.75"><path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

/** The creative tools, as Pro lists them (SwiftPiecesPro lib/product.ts `tools`). */
const TOOLS = [
  { id: "studio", name: "Screenshot Studio", short: "Studio", line: "App Store screenshots, made in the browser. Clean exports with no mark, every App Store size, every language at once, grains and presets." },
  { id: "playground", name: "Playground", short: "Playground", line: "Remix real apps, then open them in Xcode. 100 saved remixes, remix with AI, bigger projects and every property." },
];

/**
 * The Create suite under the plans, as Pro's pricing shows it (SwiftPiecesPro components/blocks/create-tools.tsx):
 * Pro includes every creative tool; anyone else unlocks one for $29, or every tool for the Creative
 * Suite's price. Checkout happens on Pro, so each button opens Pro's pricing at its Create band.
 */
export function CreateTools({ className }: { className?: string }) {
  const row = "grid items-center gap-x-6 gap-y-4 rounded-[20px] bg-background px-5 py-5 sm:grid-cols-[minmax(0,1fr)_auto_190px]";
  return (
    <div id="create" className={cn("tray scroll-mt-24", className)}>
      <div className="panel grid gap-x-12 gap-y-8 px-7 pt-8 pb-7 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:px-10 lg:py-10">
        <div className="flex flex-col">
          <p className="text-[12.5px] text-subtle">Create suite</p>
          <p className="mt-2.5 text-[22px] leading-tight font-medium tracking-[-0.02em]">Every creative tool comes with Pro.</p>
          <p className="mt-1.5 text-[14px] leading-[22px] text-muted">
            Pro, Pro and Games, and Team include {TOOLS.map((t) => t.name).join(" and ")}, and every tool we add. Not on Pro? Unlock just the tool you need, once, for life.
          </p>
          <ul className="mt-6 flex flex-col gap-3 border-t border-[var(--line)] pt-6">
            {["Free to use right here", "Exports on Free carry a small SwiftPieces mark", "One-time purchase · Lifetime access"].map((v) => <li key={v} className="flex gap-2.5 text-[14px] leading-5"><Check /><span>{v}</span></li>)}
          </ul>
          <p className="mt-6 text-[13px] text-subtle lg:mt-auto lg:pt-6">
            <a href="/create" className="u-link text-foreground">Try the tools free</a>
          </p>
        </div>
        <ul className="flex flex-col gap-2">
          {TOOLS.map((t) => (
            <li key={t.id} className={row}>
              <div className="min-w-0">
                <p className="flex items-center gap-2.5 text-[16px] font-medium tracking-[-0.01em]">{t.name}<ProBadge tone="addon" size="sm" label="Add-On" /></p>
                <p className="mt-1 text-[13px] leading-[19px] text-muted">{t.line}</p>
              </div>
              <p className="flex items-baseline gap-1.5 sm:block sm:text-right">
                <span className="text-[28px] leading-none tracking-[-0.04em] tabular-nums">${proPlans.tool}</span>
                <span className="text-[12px] text-subtle sm:mt-1 sm:block">Lifetime</span>
              </p>
              <Button href={pro.create} size="md" variant="outline" className="w-full">Get {t.short} <Arrow /></Button>
            </li>
          ))}
          <li className={cn(row, "ring-[1.5px] ring-foreground ring-inset")}>
            <div className="min-w-0">
              <p className="flex items-center gap-2.5 text-[16px] font-medium tracking-[-0.01em]">Creative Suite<ProBadge tone="addon" size="sm" label="Every Tool" /></p>
              <p className="mt-1 text-[13px] leading-[19px] text-muted">Every tool here, and every tool we add. Own one already? The suite is ${proPlans.suite - proPlans.tool} for you.</p>
            </div>
            <p className="flex items-baseline gap-1.5 sm:block sm:text-right">
              <span className="text-[28px] leading-none tracking-[-0.04em] tabular-nums">${proPlans.suite}</span>
              <span className="text-[12px] text-subtle tabular-nums line-through decoration-1 sm:mt-1 sm:block">${proPlans.tool * TOOLS.length}</span>
            </p>
            <Button href={pro.create} size="md" className="w-full">Get the suite <Arrow /></Button>
          </li>
        </ul>
      </div>
    </div>
  );
}
