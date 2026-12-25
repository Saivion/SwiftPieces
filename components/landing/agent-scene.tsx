import type { ReactNode } from "react";
import { FoundationLight } from "@/components/visual/foundation-light";
import { Parallax, Tilt } from "@/components/sections/stage";
import { cn } from "@/lib/cn";

/*
 * The agent at work, as a conversation and nothing else (Saivion, 2026-12-15: "remove the MCP commands,
 * just stick to the chat itself"), on Foundation Light. Four takes (`variant`) while Saivion picks one.
 * Decoration only; the words around it say what happens.
 */

export type AgentVariant = "A" | "B" | "C" | "D";

const SLIDE = (t: "light" | "dark") => `/previews/controls/slide-to-pay/slide-to-pay-${t}.webp`;
const stillGround = "bg-[#f4f2ee] [html:not(.light)_&]:bg-[#111]";

/** `crop` keeps only the still's bottom, the button itself, for screens that show their own total. */
function SlideStill({ className, crop }: { className?: string; crop?: boolean }) {
  const img = crop ? "h-full w-full object-cover object-bottom" : "w-full";
  return (
    <div className={cn("overflow-hidden", stillGround, crop && "h-[64px]", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
      <img src={SLIDE("light")} alt="" loading="lazy" className={cn("hidden [html.light_&]:block", img)} />
      {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
      <img src={SLIDE("dark")} alt="" loading="lazy" className={cn("block [html.light_&]:hidden", img)} />
    </div>
  );
}

function Bar({ w, className }: { w: string; className?: string }) {
  return <i className={cn("block h-2 rounded-full bg-foreground/[0.08]", className)} style={{ width: w }} />;
}

const ASK = "Add a slide to pay button to the checkout screen.";
const DONE = "Added Slide to Pay under the total on the checkout screen. It is one Swift file in your project now, bound to your paid state.";
const ASK2 = "Can it say Hold to pay and tick as it fills?";
const DONE2 = "Done. The label reads Hold to pay, with a haptic tick at each third. Let go early and it springs back.";

/** The person's ask, in a bubble on the right. */
function Ask({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("ml-auto max-w-[80%] rounded-[16px] bg-fill px-3.5 py-2.5 text-[13.5px] leading-[20px]", className)}>{children}</p>;
}
/** The agent's answer, as plain text by a mark. */
function Reply({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex max-w-[92%] gap-3", className)}>
      <i className="mt-0.5 size-6 shrink-0 rounded-[8px] bg-foreground" />
      <div className="min-w-0 text-[13.5px] leading-[20px] text-muted">{children}</div>
    </div>
  );
}
function Composer({ className }: { className?: string }) {
  return (
    <div className={cn("flex h-11 shrink-0 items-center justify-between rounded-[18px] bg-fill pr-1.5 pl-4 text-[13.5px] text-subtle", className)}>
      Ask for anything
      <span className="size-8 rounded-[13px] bg-foreground" />
    </div>
  );
}
function TitleBar({ title }: { title: string }) {
  return (
    <div className="flex h-11 shrink-0 items-center gap-1.5 border-b border-[var(--line)] px-4">
      {[0, 1, 2].map((i) => <i key={i} className="size-2.5 rounded-full bg-foreground/[0.12]" />)}
      <span className="mx-auto truncate text-[12.5px] text-muted">{title}</span>
      <span className="w-[42px]" />
    </div>
  );
}

/** The checkout screen the agent changed: skeleton rows and the real Slide to Pay. */
function Checkout({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col overflow-hidden rounded-[44px] border-[8px] border-[#141414] bg-surface-2 px-3.5 pt-11", className)}>
      <p className="mb-3 text-center text-[13px] font-semibold">Checkout</p>
      <div className="flex flex-col gap-2.5">
        {["70%", "52%", "64%"].map((w) => (
          <div key={w} className="flex items-center gap-2.5 rounded-[12px] bg-background p-2.5">
            <i className="size-8 shrink-0 rounded-[10px] bg-foreground/[0.08]" />
            <div className="flex flex-1 flex-col gap-1.5"><Bar w={w} /><Bar w="36%" /></div>
          </div>
        ))}
      </div>
      <SlideStill className="mt-auto mb-14 rounded-[14px]" />
    </div>
  );
}


/* The phone's screen for layout C, three takes (`screen`). Each ends on the real Slide to Pay still,
   whose total ($186.40, 2 nights at Hotel Alma) the rows above add up to. */
function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return <p className={cn("flex justify-between text-[11.5px]", strong ? "font-semibold" : "text-muted")}><span>{k}</span><span className="tabular-nums">{v}</span></p>;
}
/** 1: a booking checkout: the room, the dates, the bill. */
function ScreenBooking() {
  return (
    <>
      <p className="mb-3 text-center text-[13px] font-semibold">Checkout</p>
      <div className="overflow-hidden rounded-[14px] bg-background">
        <div className="h-[86px] bg-[linear-gradient(135deg,#4a0a08,#ff0000_45%,#d4a0e6_80%,#c4f6ee)]" />
        <div className="p-2.5">
          <p className="text-[12.5px] font-semibold">Hotel Alma</p>
          <p className="text-[11px] text-muted">Deluxe King · Dec 18 to 20 · 2 guests</p>
        </div>
      </div>
      <div className="mt-2.5 space-y-1.5 rounded-[14px] bg-background p-2.5">
        <Row k="2 nights" v="$158.00" />
        <Row k="Taxes" v="$18.40" />
        <Row k="Service" v="$10.00" />
        <i className="block h-px bg-[var(--line)]" />
        <Row k="Total" v="$186.40" strong />
      </div>
    </>
  );
}
/** 2: a pay sheet risen over the dimmed booking. */
function ScreenSheet() {
  return (
    <>
      <div className="space-y-2 opacity-40">
        <div className="h-[70px] rounded-[12px] bg-[linear-gradient(135deg,#4a0a08,#ff0000_50%,#d4a0e6)]" />
        <Bar w="60%" /><Bar w="40%" />
      </div>
      <div className="-mx-3.5 mt-auto flex flex-col rounded-t-[22px] bg-background px-3.5 pt-2 shadow-[0_-8px_24px_#0002]">
        <i className="mx-auto mb-3 block h-1 w-9 rounded-full bg-foreground/20" />
        <p className="text-[13px] font-semibold">Pay Hotel Alma</p>
        <p className="mb-3 text-[11px] text-muted">2 nights · Dec 18 to 20</p>
        <div className="flex items-center gap-2.5 rounded-[12px] bg-surface-2 p-2.5">
          <i className="h-6 w-9 rounded-[5px] bg-[linear-gradient(135deg,#111,#444)]" />
          <div className="flex-1"><p className="text-[11.5px] font-medium">Visa ending 4242</p><p className="text-[10.5px] text-muted">Default card</p></div>
          <span className="text-[11px] text-muted">Change</span>
        </div>
      </div>
    </>
  );
}
/** 3: the last step of three: where, how, and the button. */
function ScreenReview() {
  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[12px] text-muted">‹ Back</span>
        <div className="flex gap-1">{[0, 1, 2].map((i) => <i key={i} className={cn("h-1 w-4 rounded-full", i === 2 ? "bg-foreground" : "bg-foreground/25")} />)}</div>
      </div>
      <p className="text-[17px] font-semibold tracking-[-0.02em]">Review and pay</p>
      <p className="mb-3 text-[11px] text-muted">Step 3 of 3</p>
      {[["Stay", "Hotel Alma, Lisbon", "Dec 18 to 20"], ["Guests", "2 adults", "Deluxe King"], ["Payment", "Visa ending 4242", "Billing in EUR"]].map(([k, a, b]) => (
        <div key={k} className="flex items-start gap-2.5 border-b border-[var(--line)] py-2">
          <i className="mt-0.5 size-6 shrink-0 rounded-[8px] bg-foreground/[0.08]" />
          <div className="min-w-0 flex-1"><p className="text-[10.5px] text-muted">{k}</p><p className="truncate text-[12px] font-medium">{a}</p><p className="text-[10.5px] text-subtle">{b}</p></div>
        </div>
      ))}
    </>
  );
}
const SCREENS = { 1: ScreenBooking, 2: ScreenSheet, 3: ScreenReview } as const;
export type AgentScreen = keyof typeof SCREENS;

function Phone({ screen, className }: { screen: AgentScreen; className?: string }) {
  const Body = SCREENS[screen];
  return (
    <div className={cn("flex flex-col overflow-hidden rounded-[44px] border-[8px] border-[#141414] bg-surface-2 px-3.5 pt-11 [&>*]:shrink-0", className)}>
      <Body />
      <SlideStill crop={screen !== 2} className={cn("rounded-[14px]", screen === 2 ? "-mx-3.5 mb-0 rounded-none pb-6" : "mt-auto mb-8")} />
    </div>
  );
}

/* Round 2 (Saivion, 3:57 PM: "change the component"): other pieces in the same layout C. Each has its
   own conversation and a small app screen built round the piece's real still. */
type PieceDemo = { slug: string; app: string; title: string; ask: string; done: string; ask2: string; done2: string; top: ReactNode; bottom?: ReactNode; /** Drawn in place of the piece's still (Clear glass: no old red stills). */ body?: ReactNode };
const PIECES: Record<string, PieceDemo> = {
  amount: {
    slug: "amount-field", app: "cash-app", title: "Send",
    ask: "Add an amount field to the send screen, with quick amounts.",
    done: "Added Amount Field to the send screen. It grows as you type, caps at your balance and offers $20, $50 and $100.",
    ask2: "Show the limit in a quiet pill.",
    done2: "Done. The limit reads Up to $2,500 under the amount.",
    top: <div className="glass mb-2 flex items-center gap-2.5 rounded-[14px] p-2.5"><span className="grid size-8 place-items-center rounded-full bg-fill text-[10px] text-muted">MC</span><div><p className="text-[12px] font-medium">To Maya Chen</p><p className="text-[10.5px] text-subtle">Always · Friends</p></div></div>,
    body: (
      <div className="flex flex-col items-center pt-6 pb-2">
        <p className="text-[46px] leading-none font-normal tracking-[-0.04em] tabular-nums">$500</p>
        <span className="mt-4 rounded-[10px] bg-fill px-2.5 py-1 text-[11px] text-muted">Up to $2,500</span>
        <div className="mt-3 flex gap-1.5">{["$20", "$50", "$100"].map((a) => <span key={a} className="rounded-[10px] bg-fill px-2.5 py-1 text-[11px] text-muted tabular-nums">{a}</span>)}</div>
      </div>
    ),
    bottom: <div className="mt-6 rounded-[18px] bg-foreground py-3 text-center text-[13px] font-medium text-background">Send</div>,
  },
  dates: {
    slug: "date-strip", app: "stays-app", title: "Pick a date",
    ask: "Put a week date strip at the top of the booking screen.",
    done: "Added Date Strip above the rooms. It shows the week, marks today and moves a page at a time.",
    ask2: "Highlight the chosen day in red.",
    done2: "Done. The chosen day sits in a red capsule and the rooms below follow it.",
    bottom: (
      <div className="mt-2 space-y-2">
        {["Deluxe King · $79", "Garden Twin · $64"].map((r) => (
          <div key={r} className="flex items-center gap-2.5 rounded-[12px] bg-background p-2.5"><i className="size-9 rounded-[9px] bg-[linear-gradient(135deg,#4a0a08,#ff0000_55%,#d4a0e6)]" /><p className="text-[11.5px] font-medium">{r}</p></div>
        ))}
      </div>
    ),
    top: null,
  },
  rating: {
    slug: "rating-scrub", app: "reviews-app", title: "Rate your stay",
    ask: "Add a star rating to the review screen that you can drag across.",
    done: "Added Rating Scrub to the review screen. Drag across the stars or tap one, and the score and word follow.",
    ask2: "Make the word turn red under two stars.",
    done2: "Done. Poor and Fair show in red, the rest in black.",
    top: <div className="mb-2 rounded-[12px] bg-background p-2.5"><p className="text-[12px] font-semibold">Hotel Alma</p><p className="text-[10.5px] text-muted">Stayed Dec 18 to 20</p></div>,
    bottom: <div className="mt-2 h-[70px] rounded-[12px] bg-background p-2.5 text-[11px] text-subtle">Tell others about your stay…</div>,
  },
  chart: {
    slug: "scrub-chart", app: "stocks-app", title: "Portfolio",
    ask: "Add a price chart I can scrub, with ranges, to the portfolio screen.",
    done: "Added Scrub Chart to the portfolio. Drag along the line to read any day, and the ranges switch from a day to a year.",
    ask2: "Show the change as a red pill when it is down.",
    done2: "Done. Down days show the change in a red pill, up days in green.",
    top: null,
    bottom: (
      <div className="mt-2 space-y-1.5">
        {[["AAPL", "$232.10"], ["NVDA", "$141.80"]].map(([k, v]) => <div key={k} className="flex justify-between rounded-[10px] bg-background px-2.5 py-2 text-[11.5px]"><span className="font-medium">{k}</span><span className="tabular-nums text-muted">{v}</span></div>)}
      </div>
    ),
  },
};
export type AgentPiece = keyof typeof PIECES;

function PieceStill({ slug, className }: { slug: string; className?: string }) {
  return (
    <div className={cn("overflow-hidden", stillGround, className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
      <img src={`/landing/pieces/${slug}-light.webp`} alt="" loading="lazy" className="hidden w-full [html.light_&]:block" />
      {/* eslint-disable-next-line @next/next/no-img-element -- static stills */}
      <img src={`/landing/pieces/${slug}-dark.webp`} alt="" loading="lazy" className="block w-full [html.light_&]:hidden" />
    </div>
  );
}

function PiecePhone({ d, className }: { d: PieceDemo; className?: string }) {
  return (
    <div className={cn("flex flex-col overflow-hidden rounded-[44px] border-[5px] border-foreground bg-background px-3.5 pt-11 [&>*]:shrink-0", className)}>
      <p className="mb-3 text-center text-[13px] font-medium">{d.title}</p>
      {d.top}
      {d.body ?? <PieceStill slug={d.slug} className="rounded-[14px]" />}
      {d.bottom}
    </div>
  );
}

function PieceScene({ piece }: { piece: AgentPiece }) {
  const d = PIECES[piece];
  return (
    <Stage tilt className="px-4 pt-12 sm:px-12 lg:px-20">
      {/* Clear glass (2026-12-16, the C10-Home boards): one window, the chat on a white well and the running
          app on the stage beside it, on Foundation Light. Ink type throughout.
          The pointer moves it as on Pro's flows panel: the window drifts with it, the phone inside drifts
          against it. The window runs 16px past the stage's bottom edge, so drifting up never shows its foot. */}
      <Parallax depth={10} className="-mb-4">
        <div className="flex h-[516px] overflow-hidden rounded-t-[22px] bg-surface-2 sm:h-[556px]">
          <div className="flex w-full flex-col pb-4 md:w-[52%]">
            <div className="flex gap-1.5 px-6 pt-5">{[0, 1, 2].map((i) => <i key={i} className="size-2.5 rounded-full bg-foreground/[0.12]" />)}</div>
            <div className="flex flex-1 flex-col gap-5 px-5 py-6 sm:px-6">
              <Ask>{d.ask}</Ask>
              <Reply>{d.done}</Reply>
              <Ask>{d.ask2}</Ask>
              <Reply>{d.done2}</Reply>
            </div>
            <Composer className="mx-5 mb-5 sm:mx-6" />
          </div>
          <div className="relative hidden flex-1 items-end justify-center overflow-hidden bg-stage md:flex">
            <Parallax depth={-14}>
              <PiecePhone d={d} className="h-[460px] w-[260px] translate-y-6" />
            </Parallax>
          </div>
        </div>
      </Parallax>
    </Stage>
  );
}

/** Foundation Light under the scene. `tilt` makes it track the pointer for the `Parallax` layers inside. */
function Stage({ children, className, tilt }: { children: ReactNode; className?: string; tilt?: boolean }) {
  const body = <div className={cn("relative", className)}>{children}</div>;
  return (
    <div aria-hidden className="relative overflow-hidden rounded-[28px]">
      <FoundationLight seed="landing-agent" mode="move" />
      {tilt ? <Tilt>{body}</Tilt> : body}
    </div>
  );
}

/* A: Chat and phone. The chat window on the left, the phone rising on the right. */
function VariantA() {
  return (
    <Stage className="flex min-h-[560px] items-end justify-center gap-10 px-4 pt-10 sm:px-10 lg:justify-between lg:px-14">
      <div className="flex w-full max-w-[560px] flex-col self-stretch overflow-hidden rounded-t-[18px] bg-surface shadow-[0_0_0_1px_var(--line)]">
        <TitleBar title="checkout-app" />
        <div className="flex flex-1 flex-col gap-5 px-5 py-6 sm:px-7">
          <Ask>{ASK}</Ask>
          <Reply>{DONE}</Reply>
          <Ask>{ASK2}</Ask>
          <Reply>{DONE2}</Reply>
        </div>
        <Composer className="mx-5 mb-5" />
      </div>
      <Checkout className="hidden h-[500px] w-[250px] shrink-0 translate-y-10 md:flex lg:mr-10" />
    </Stage>
  );
}

/* B: The phone alone, the conversation floating round it as bubbles. */
function VariantB() {
  return (
    <Stage className="flex min-h-[560px] items-end justify-center px-4 pt-14">
      <div className="relative">
        <Checkout className="h-[500px] w-[250px] translate-y-10" />
        <p className="absolute top-10 right-[calc(100%+28px)] hidden w-[300px] rounded-[18px_18px_4px_18px] bg-surface px-4 py-3 text-[14px] leading-[21px] shadow-[0_0_0_1px_var(--line)] md:block">{ASK}</p>
        <div className="absolute top-[150px] left-[calc(100%+28px)] hidden w-[320px] gap-3 rounded-[18px_18px_18px_4px] bg-surface px-4 py-3 text-[14px] leading-[21px] shadow-[0_0_0_1px_var(--line)] md:flex">
          <i className="mt-0.5 size-6 shrink-0 rounded-[8px] bg-foreground" />
          <p className="text-foreground/85">{DONE}</p>
        </div>
        <p className="absolute top-[300px] right-[calc(100%+28px)] hidden w-[260px] rounded-[18px_18px_4px_18px] bg-surface px-4 py-3 text-[14px] leading-[21px] shadow-[0_0_0_1px_var(--line)] md:block">{ASK2}</p>
        {/* A line from the reply to the button it added */}
        <span className="absolute top-[390px] left-[calc(100%+28px)] hidden h-[30px] items-center gap-2 whitespace-nowrap rounded-[11px] bg-[#000]/55 px-3 text-[12.5px] text-[#fff] backdrop-blur-md md:inline-flex">
          <i className="size-1.5 rounded-full bg-[#c4f6ee]" /> Hold to pay, live
        </span>
      </div>
    </Stage>
  );
}

/* C: One app window: the chat on the left, the running app beside it in the window's own preview pane. */
function VariantC({ screen = 1 }: { screen?: AgentScreen }) {
  return (
    <Stage className="px-4 pt-10 sm:px-10 lg:px-14">
      <div className="flex h-[560px] flex-col overflow-hidden rounded-t-[18px] bg-surface shadow-[0_0_0_1px_var(--line)]">
        <TitleBar title="checkout-app" />
        <div className="flex min-h-0 flex-1">
          <div className="flex w-full flex-col md:w-[46%] md:border-r md:border-[var(--line)]">
            <div className="flex flex-1 flex-col gap-5 px-5 py-6 sm:px-7">
              <Ask>{ASK}</Ask>
              <Reply>{DONE}</Reply>
              <Ask>{ASK2}</Ask>
              <Reply>{DONE2}</Reply>
            </div>
            <Composer className="mx-5 mb-5" />
          </div>
          <div className="relative hidden flex-1 flex-col bg-background md:flex">
            <div className="flex h-10 items-center gap-2 border-b border-[var(--line)] px-4 text-[12px] text-subtle">
              <i className="size-1.5 rounded-full bg-[#2fbf71]" /> Running on iPhone 17 · iOS 26
            </div>
            <div className="flex flex-1 items-end justify-center overflow-hidden">
              <Phone screen={screen} className="h-[470px] w-[244px] translate-y-6" />
            </div>
          </div>
        </div>
      </div>
    </Stage>
  );
}

/* D: A centred conversation; the reply carries the result as a card, no phone. */
function VariantD() {
  return (
    <Stage className="flex min-h-[560px] justify-center px-4 pt-10 sm:px-10">
      <div className="flex w-full max-w-[680px] flex-col overflow-hidden rounded-t-[18px] bg-surface shadow-[0_0_0_1px_var(--line)]">
        <TitleBar title="checkout-app" />
        <div className="flex flex-1 flex-col gap-5 px-5 py-6 sm:px-8">
          <Ask>{ASK}</Ask>
          <Reply>
            <p>{DONE}</p>
            <div className="mt-3 overflow-hidden rounded-[14px] ring-1 ring-[var(--line)]">
              <div className="flex items-center justify-between border-b border-[var(--line)] px-3.5 py-2 text-[12.5px]">
                <span className="font-medium">Checkout</span>
                <span className="text-subtle">Preview</span>
              </div>
              <SlideStill className="px-10" />
            </div>
          </Reply>
          <Ask>{ASK2}</Ask>
          <Reply><p>{DONE2}</p></Reply>
        </div>
        <Composer className="mx-5 mb-5 sm:mx-8" />
      </div>
    </Stage>
  );
}

const VARIANTS: Record<AgentVariant, (p: { screen?: AgentScreen }) => ReactNode> = { A: VariantA, B: VariantB, C: VariantC, D: VariantD };

export function AgentScene({ variant = "C", screen = 1, piece }: { variant?: AgentVariant; screen?: AgentScreen; piece?: AgentPiece }) {
  if (piece) return <PieceScene piece={piece} />;
  const Body = VARIANTS[variant];
  return <Body screen={screen} />;
}
