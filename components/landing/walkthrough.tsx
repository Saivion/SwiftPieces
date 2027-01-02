"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CopyButton } from "@swiftpieces/brand";
import { cn } from "@/lib/cn";
import { PLAN_COVER } from "@/lib/plan-cover";
import { cliCommand } from "@/lib/registry-paths";
import { useInView } from "@/lib/use-in-view";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import styles from "./walkthrough.module.css";

const stepDuration = 5000;
const steps = [
  { title: "Pick a piece", detail: "Try a like, bookmark, or star." },
  { title: "Add it to your project", detail: "Run one command to get the Swift file." },
  { title: "Make it yours", detail: "Try the heart in a music player." },
];
const command = cliCommand({ name: "ReactionToggle" });
const shapes = {
  Like: "M20.9 4.9a5.65 5.65 0 0 0-8 0l-.9.94-.9-.94a5.65 5.65 0 1 0-8 8L12 21.5l8.9-8.6a5.65 5.65 0 0 0 0-8Z",
  Bookmark: "M6 3h12a1 1 0 0 1 1 1v17l-7-4.6L5 21V4a1 1 0 0 1 1-1Z",
  Star: "m12 2 3 6.65 7 .95-5.15 5.1 1.35 7.1-6.2-3.6-6.2 3.6 1.35-7.1L2 9.6l7-.95Z",
};
type ReactionName = keyof typeof shapes;

function Reaction({ name, on, toggle, small = false }: { name: ReactionName; on: boolean; toggle: () => void; small?: boolean }) {
  const like = name === "Like";
  return (
    <button
      type="button"
      aria-label={name}
      aria-pressed={on}
      onClick={toggle}
      className={cn(
        "flex cursor-pointer items-center justify-center font-semibold tabular-nums motion-safe:transition-transform motion-safe:hover:scale-105 motion-safe:active:scale-95",
        small ? "h-10 gap-2 rounded-2xl px-4 text-[15px]" : "h-14 gap-3 rounded-[22px] px-4 text-lg sm:h-16 sm:px-5 sm:text-xl",
        !on ? "glass" : like ? "bg-[#dc1612] text-[#fff] shadow-[inset_0_1px_1px_#ff8a7d,0_10px_20px_-8px_#e129244a]" : "bg-foreground text-background",
      )}
    >
      <svg aria-hidden viewBox="0 0 24 24" className={small ? "size-[18px]" : "size-6 sm:size-7"} stroke="currentColor" fill={on ? "currentColor" : "none"} strokeWidth="1.8" strokeLinejoin="round">
        <path d={shapes[name]} />
      </svg>
      {like && <span>{on ? 129 : 128}</span>}
    </button>
  );
}

function Terminal() {
  return (
    <div className="glass w-full max-w-[394px] overflow-hidden rounded-[20px]">
      <div className="relative flex h-12 items-center justify-center border-b border-[var(--line)] text-[13px] font-medium text-muted">
        <span aria-hidden className="absolute left-4 flex gap-1.5">
          {[0, 1, 2].map((n) => <i key={n} className="size-2 rounded-full bg-[var(--line-strong)]" />)}
        </span>
        Terminal
        <CopyButton text={command} className="absolute right-1.5 cursor-pointer" />
      </div>
      <div className="grid gap-2 p-2.5 font-mono text-[clamp(10px,4.1cqw,14px)] tracking-[-0.035em] sm:p-5">
        <div className="flex items-center gap-2">
          <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0 stroke-[#f43e35]" fill="none" strokeWidth="2"><path d="m6 3 5 5-5 5" /></svg>
          <code className="select-all">{command}</code>
        </div>
        <div className="flex items-center gap-2 text-muted">
          <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0 stroke-current" fill="none" strokeWidth="1.6"><path d="m2 8 4 4 8-8" /></svg>
          Added ReactionToggle.swift
        </div>
      </div>
    </div>
  );
}

const bars = Array.from({ length: 58 }, (_, i) => Math.round(4 + Math.abs(Math.sin(i * 0.77) * Math.cos(i * 0.19)) * 20));

function Player({ liked, toggle }: { liked: boolean; toggle: () => void }) {
  return (
    <div className="grid w-full max-w-[356px] justify-items-center">
      <div aria-hidden className="relative -mb-2.5 w-[min(84%,224px)] sm:w-[250px] aspect-[250/166]">
        <div className={styles.vinyl} />
        <div className={styles.cover} style={{ backgroundImage: `url(${PLAN_COVER.still.src})` }}>
          <strong className="text-[21cqw] leading-none font-semibold tracking-[-0.07em]">Afterglow</strong>
          <span className="font-mono text-[9px] tracking-widest">MIRA VALE</span>
        </div>
      </div>
      <div className="glass relative w-full rounded-[22px] px-4 py-4 sm:px-5 sm:py-[18px]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[17px] leading-6 font-semibold tracking-[-0.025em]">Afterglow</p>
            <p className="text-xs leading-5 text-muted">Mira Vale</p>
          </div>
          <Reaction name="Like" small on={liked} toggle={toggle} />
        </div>
        <div aria-hidden className="mt-3.5 flex h-6 items-center gap-0.5">
          <svg viewBox="0 0 16 16" className="mr-2 size-4 fill-current"><path d="M3 1.5v13L14 8Z" /></svg>
          {bars.map((height, i) => <i key={i} className={cn("flex-1 rounded-full bg-foreground", i >= 28 && "opacity-25")} style={{ height }} />)}
        </div>
      </div>
    </div>
  );
}

export function Walkthrough() {
  const id = useId();
  const stage = useRef<HTMLDivElement>(null);
  const inView = useInView(stage, { margin: "-100px 0px" });
  const reducedMotion = usePrefersReducedMotion();
  const [autoplay, setAutoplay] = useState<boolean | null>(null);
  const [visible, setVisible] = useState(true);
  const [active, setActive] = useState(0);
  const playing = autoplay ?? !reducedMotion;
  const running = playing && inView && visible;
  const [reactions, setReactions] = useState({ Like: true, Bookmark: false, Star: false });

  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setActive((active + 1) % steps.length), stepDuration);
    return () => window.clearTimeout(timer);
  }, [running, active]);

  function pause() {
    setAutoplay(false);
  }

  function toggle(name: ReactionName) {
    setReactions((current) => ({ ...current, [name]: !current[name] }));
  }

  return (
    <div className="tray-card grid overflow-hidden text-foreground lg:grid-cols-[43%_57%]">
      <div role="group" aria-label="Getting started steps" onFocus={pause} className="grid content-center p-2 lg:gap-1 lg:p-4 xl:px-8 xl:py-7">
        {steps.map(({ title, detail }, i) => (
          <button
            key={title}
            type="button"
            aria-pressed={active === i}
            aria-controls={id}
            onClick={() => { pause(); setActive(i); }}
            className="flex cursor-pointer items-center gap-3 rounded-[18px] px-2 py-3 text-left transition-colors hover:bg-fill aria-pressed:bg-fill sm:gap-4 sm:px-5 lg:py-[18px]"
          >
            <span className={cn("grid size-[26px] shrink-0 place-items-center rounded-full text-[13px] font-semibold", active === i ? "bg-foreground text-background" : "bg-fill text-muted")}>{i + 1}</span>
            <span>
              <span className="block leading-[1.38] font-semibold tracking-[-0.026em] sm:text-[18px]">{title}</span>
              <span className="mt-1 block text-[13px] leading-[1.55] text-muted sm:text-[14px]">{detail}</span>
            </span>
            <svg aria-hidden className={cn("ml-auto hidden size-4 shrink-0 sm:block", active !== i && "opacity-40")} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7" /></svg>
          </button>
        ))}
      </div>
      <div ref={stage} className={styles.stage}>
        <button
          type="button"
          aria-label={playing ? "Pause walkthrough" : "Play walkthrough"}
          aria-controls={id}
          onClick={() => setAutoplay(!playing)}
          className="absolute top-1 right-1 z-10 grid size-11 cursor-pointer place-items-center rounded-full text-muted hover:text-foreground sm:top-2 sm:right-2"
        >
          <svg aria-hidden viewBox="0 0 32 32" className="glass size-8 rounded-full fill-current">
            {running && !reducedMotion && (
              <circle key={active} className={styles.progress} style={{ animationDuration: stepDuration + "ms" }}
                cx="16" cy="16" r="15" fill="none" stroke="currentColor" strokeWidth="1.5" pathLength="1" transform="rotate(-90 16 16)" />
            )}
            <path d={playing ? "M11 10h3v12h-3zm7 0h3v12h-3z" : "M12 9.5v13L23 16Z"} />
          </svg>
        </button>
        <div id={id} key={active} role="region" aria-label={steps[active].title} onFocus={pause} onClickCapture={pause} className="grid w-full place-items-center">
          {active === 0 && (
            <div className="flex items-center gap-3 sm:gap-5">
              {(["Like", "Bookmark", "Star"] as const).map((name) => <Reaction key={name} name={name} on={reactions[name]} toggle={() => toggle(name)} />)}
            </div>
          )}
          {active === 1 && <Terminal />}
          {active === 2 && <Player liked={reactions.Like} toggle={() => toggle("Like")} />}
          {active !== 2 && (
            <a className="absolute bottom-5 text-[13px] font-medium text-muted underline decoration-[var(--line-strong)] underline-offset-4 hover:text-foreground" href={active === 0 ? "/components" : "/docs/installation"}>
              {active === 0 ? "Browse components" : "Installation guide"}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
