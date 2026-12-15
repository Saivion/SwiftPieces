import { Hero } from "@/components/landing/hero";
import { FullLanding } from "@/components/landing-lab/full";
import { Light } from "@/components/landing-lab/light";
import { HeroLine, HeroPhone, HeroShelf, HeroStage, HeroTouch } from "@/components/landing-lab/heroes";

export const dynamic = "force-dynamic";

/** Brand token sets, all inside the house look (Manrope, black/white/grey, ~42% radius). Lab only. */
const TOKENS: Record<string, string> = {
  paper: "",
  white: `html.light{--background:#ffffff;--surface:#f3f3f3;--surface-2:#ffffff;--surface-muted:#ededed;--text-muted:#646464;--line:rgba(0,0,0,.08);--line-strong:rgba(0,0,0,.13)}
    html.light .lab-tray{background:transparent;padding:0;border-radius:24px}
    html.light .lab-panel{border:1px solid rgba(0,0,0,.09);border-radius:24px}`,
  mono: `html.light{--background:#ffffff;--surface:#f2f2f2;--surface-2:#ffffff;--surface-muted:#ececec;--text-muted:#6a6a6a;--line:rgba(0,0,0,.09);--line-strong:rgba(0,0,0,.16)}
    html:not(.light){--background:#000;--surface:#111;--surface-2:#0a0a0a}
    .logo-ripple svg, .new-badge, [class*=pro-badge], .btn-pro svg, nav [class*=bg-pop], nav [class*=pink]{filter:grayscale(1) contrast(1.4) brightness(.55)}
    html:not(.light) .logo-ripple svg{filter:grayscale(1) brightness(2.4)}
    .lab-panel [class*=container-type]:not(.lab-color *):not(.lab-color), .tray:not(.lab-color) .lab-panel [class*=container-type]{filter:grayscale(1);transition:filter .6s ease}
    .lab-color [class*=container-type], [class*=container-type].lab-color, .tray:hover [class*=container-type]{filter:none!important}
    header{filter:grayscale(1)} .lab-str{color:inherit!important;opacity:.6}`,
  glass: `html.light{--background:#eceef1;--surface:rgba(255,255,255,.45);--surface-2:rgba(255,255,255,.82);--surface-muted:#e4e6ea;--text-muted:#5c6068;--line:rgba(20,24,40,.08);--line-strong:rgba(20,24,40,.14)}
    html.light .lab-tray{background:rgba(255,255,255,.5);box-shadow:inset 0 0 0 1px rgba(255,255,255,.8),0 30px 60px -40px rgba(20,24,60,.35);backdrop-filter:blur(20px)}
    html.light .lab-panel{background:rgba(255,255,255,.88)}
    `,
};
const HEROES: Record<string, () => React.ReactNode> = { "0": () => <Hero />, "1": HeroTouch, "2": HeroShelf, "3": HeroLine, "4": HeroPhone, "5": HeroStage, full: FullLanding };

export default async function Lab({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const H = HEROES[q.h ?? "1"] ?? HeroTouch;
  return (
    <>
      <style>{`${TOKENS[q.t ?? "paper"] ?? ""} .lab-fade{animation:labfade .6s ease-out} @keyframes labfade{from{opacity:0;transform:translateY(6px)}}`}</style>
      {q.t === "glass" ? <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[760px] opacity-[0.85] blur-[60px] [mask-image:linear-gradient(black_30%,transparent)]"><Light k="F5b" moment={4.2} relief={0.3} speed={0.05} /></div> : null}
      <div className="relative z-10"><H /></div>
    </>
  );
}
