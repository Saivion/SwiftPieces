"use client";
// The set as the App Store shows it: the search result first (only the first three screenshots, at
// a size where a headline is a few points tall), then the product page's row. Screenshot tools
// stop at the canvas; this is where the set is actually judged.
import { canvasSize, copyOf, localeName } from "@/lib/screenshots/model";
import { ShotCanvas } from "./canvas";
import type { Studio } from "./use-studio";

export function StorePreview({ studio }: { studio: Studio }) {
  const { project, device, locale, imageFor, pictureFor } = studio;
  const size = canvasSize(device);
  const ipad = device === "ipad";
  const initial = (project.name.trim()[0] ?? "A").toUpperCase();
  // In search, three portrait screenshots share the card's width.
  const cardW = 358;
  const thumbW = ipad ? 172 : Math.floor((cardW - 2 * 8) / 3);
  const first = project.shots.slice(0, ipad ? 2 : 3);
  const longest = Math.max(...first.map((s) => Math.max(...copyOf(project, s.id, locale).title.split("\n").map((l) => l.length))));
  // The headline's size in points at this width (the renderer's 41 units of 1000, before any shrink).
  const pt = Math.round(((thumbW * size.h) / size.w) * (ipad ? 0.044 : 0.041) * 10) / 10;
  return (
    <div className="size-full overflow-y-auto px-6 pt-[84px] pb-8 [scrollbar-width:thin]">
      <div className="mx-auto grid max-w-[1040px] items-start gap-10 lg:grid-cols-[390px_minmax(0,1fr)]">
        <section>
          <h2 className="text-[13px] font-medium">Search result</h2>
          <p className="mt-1 text-[12.5px] leading-[19px] text-muted">Most people decide here, from the first {first.length} screenshots, without opening your page.</p>
          <div className="mt-4 rounded-[26px] bg-[#fff] p-4 text-[#141414] shadow-[0_1px_2px_rgb(0_0_0/0.06),0_24px_48px_-28px_rgb(0_0_0/0.3)] ring-1 ring-black/[0.06]" style={{ width: cardW + 32 }}>
            <div className="flex items-center gap-3">
              <span className="grid size-[60px] flex-none place-items-center rounded-[14px] bg-[#141414] text-[26px] font-semibold text-[#fff]">{initial}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[16px] font-semibold tracking-[-0.01em]">{project.name || "Your app"}</span>
                <span className="block truncate text-[13px] text-[#8a8a8e]">Your subtitle goes here</span>
                <span className="mt-0.5 flex items-center gap-1 text-[11px] text-[#8a8a8e]"><span className="tracking-[1px]">★★★★★</span>1.2K</span>
              </span>
              <span className="grid h-[30px] flex-none place-items-center rounded-full bg-[#efeff0] px-5 text-[14.5px] font-bold text-[#0a7aff]">Get</span>
            </div>
            <div className="mt-3.5 flex gap-2">
              {first.map((s) => (
                <span key={s.id} className="overflow-hidden rounded-[9px] ring-1 ring-black/[0.06]">
                  <ShotCanvas project={project} index={project.shots.indexOf(s)} device={device} locale={locale} width={thumbW} imageFor={imageFor} pictureFor={pictureFor} />
                </span>
              ))}
            </div>
          </div>
          <ul className="mt-4 flex flex-col gap-1.5 text-[12.5px] leading-[19px] text-muted">
            <li className="flex gap-2"><Dot ok={pt >= 5.5} />Headlines draw at about {pt}pt here. {pt >= 5.5 ? "Readable." : "Too small to read: use fewer, bigger words."}</li>
            <li className="flex gap-2"><Dot ok={longest <= 16} />{longest <= 16 ? "Lines are short enough to read at a glance." : `Your longest line is ${longest} characters. Aim for 16 or fewer.`}</li>
            <li className="flex gap-2"><Dot ok={project.shots.length >= 3} />{project.shots.length >= 3 ? `${project.shots.length} screenshots. The first ${first.length} carry the pitch.` : "Add at least three screenshots to fill the row."}</li>
          </ul>
        </section>
        <section className="min-w-0">
          <h2 className="text-[13px] font-medium">Product page</h2>
          <p className="mt-1 text-[12.5px] leading-[19px] text-muted">The row people swipe once they open your page{project.locales.length > 1 ? `, in ${localeName(locale)}` : ""}.</p>
          <div className="mt-4 overflow-x-auto rounded-[26px] bg-[#fff] p-4 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_24px_48px_-28px_rgb(0_0_0/0.3)] ring-1 ring-black/[0.06] [scrollbar-width:thin]">
            <div className="flex w-max gap-2.5">
              {project.shots.map((s, i) => (
                <span key={s.id} className="overflow-hidden rounded-[16px] ring-1 ring-black/[0.06]">
                  <ShotCanvas project={project} index={i} device={device} locale={locale} width={ipad ? 300 : 214} imageFor={imageFor} pictureFor={pictureFor} />
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function Dot({ ok }: { ok: boolean }) {
  return <span aria-hidden className="mt-[7px] size-1.5 flex-none rounded-full" style={{ background: ok ? "#2fb86a" : "#ff9f0a" }} />;
}
