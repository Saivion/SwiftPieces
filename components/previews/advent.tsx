"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { accent, font, ground } from "./palette";

/*
 * Web preview for Flip Countdown.
 * It counts down the way the Swift piece flips, paused off screen, and holds one still under Reduce Motion.
 * Colours come from the stage's --pv-* variables, so the preview follows the site theme.
 */

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const stage: CSSProperties = { position: "absolute", inset: 0, background: ground.bg, fontFamily: font.stack, fontWeight: 400, containerType: "size", overflow: "hidden", userSelect: "none" };

/* ---------- Flip Countdown ---------- */

/** One split-flap card; the countdown loop below sets its halves and flaps each frame. */
function FlipCardEl({ refEl, color = ground.text }: { refEl: (n: HTMLDivElement | null) => void; color?: string }) {
  const half: CSSProperties = { position: "absolute", left: 0, right: 0, height: "50%", overflow: "hidden", background: ground.surface, border: `1px solid ${ground.line}` };
  const glyph: CSSProperties = { position: "absolute", left: 0, right: 0, height: "200%", display: "grid", placeItems: "center", lineHeight: 1 };
  return (
    <div ref={refEl} style={{ position: "relative", width: "8.2cqmin", height: "11.8cqmin", perspective: 300, fontSize: "9cqmin", fontVariantNumeric: "tabular-nums", color }}>
      <div data-part="t" style={{ ...half, top: 0, borderRadius: "1.4cqmin 1.4cqmin 0 0", borderBottom: "none" }}><span style={{ ...glyph, top: 0 }}>0</span></div>
      <div data-part="b" style={{ ...half, bottom: 0, borderRadius: "0 0 1.4cqmin 1.4cqmin", borderTop: "none" }}><span style={{ ...glyph, bottom: 0 }}>0</span><div data-part="sh" style={{ position: "absolute", inset: 0, background: "#000", opacity: 0 }} /></div>
      <div data-part="ft" style={{ ...half, top: 0, borderRadius: "1.4cqmin 1.4cqmin 0 0", borderBottom: "none", transformOrigin: "50% 100%", zIndex: 3, backfaceVisibility: "hidden", visibility: "hidden" }}><span style={{ ...glyph, top: 0 }}>0</span><div data-part="sh" style={{ position: "absolute", inset: 0, background: "#000", opacity: 0 }} /></div>
      <div data-part="fb" style={{ ...half, bottom: 0, borderRadius: "0 0 1.4cqmin 1.4cqmin", borderTop: "none", transformOrigin: "50% 0%", zIndex: 3, backfaceVisibility: "hidden", visibility: "hidden" }}><span style={{ ...glyph, bottom: 0 }}>0</span><div data-part="sh" style={{ position: "absolute", inset: 0, background: "#000", opacity: 0 }} /></div>
      <div style={{ position: "absolute", left: 0, right: 0, top: "50%", height: 1, background: ground.line, zIndex: 5 }} />
    </div>
  );
}

export function FlipCountdownPreview() {
  const reduced = usePrefersReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    // Counts down from 2 days, 4 hours, 1 minute and 8 seconds, so the minute and hour cascades show within a loop.
    const start = 2 * 86400 + 4 * 3600 + 1 * 60 + 8, t0 = performance.now();
    const state: { v: string; from: string; at: number }[] = cards.current.map(() => ({ v: "", from: "", at: -1 }));
    const part = (c: HTMLElement, p: string) => c.querySelector<HTMLElement>(`[data-part="${p}"]`);
    const digits = (now: number) => {
      const s = Math.max(0, start - Math.floor((now - t0) / 1000) % 600);
      const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
      return [d, h, m, sec].map((n) => String(n).padStart(2, "0")).join("");
    };
    let raf = 0, visible = true;
    const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; });
    if (root.current) io.observe(root.current);
    const D = 600;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      const value = reduced ? "02040108" : digits(now);
      let n = 0;
      for (let i = cards.current.length - 1; i >= 0; i--) {
        const c = cards.current[i], st = state[i];
        if (!c) continue;
        const ch = value[i];
        if (st.v === "") { st.v = ch; st.from = ch; part(c, "t")!.firstElementChild!.textContent = ch; part(c, "b")!.firstElementChild!.textContent = ch; continue; }
        if (ch !== st.v) { st.from = st.v; st.v = ch; st.at = now + n * 70; n++; }
        if (st.at < 0) continue;
        const p = clamp01((now - st.at) / D);
        const top = part(c, "t")!, bot = part(c, "b")!, ft = part(c, "ft")!, fb = part(c, "fb")!;
        top.firstElementChild!.textContent = p > 0 ? st.v : st.from;
        bot.firstElementChild!.textContent = p >= 1 ? st.v : st.from;
        ft.firstElementChild!.textContent = st.from;
        fb.firstElementChild!.textContent = st.v;
        const fall = Math.min(1, p / 0.45), swing = Math.max(0, (p - 0.45) / 0.55);
        const settle = (x: number) => 1 - (1 - Math.pow(1 - x, 3)) - Math.sin(x * Math.PI * 2.2) * 0.07 * (1 - x);
        ft.style.visibility = p > 0 && p < 0.45 ? "visible" : "hidden";
        ft.style.transform = `rotateX(${-90 * fall * fall}deg)`;
        (ft.lastElementChild as HTMLElement).style.opacity = String(0.45 * fall);
        fb.style.visibility = p >= 0.45 && p < 1 ? "visible" : "hidden";
        fb.style.transform = `rotateX(${90 * settle(swing)}deg)`;
        (fb.lastElementChild as HTMLElement).style.opacity = String(0.4 * (1 - Math.min(1, swing * 1.25)));
        (bot.lastElementChild as HTMLElement).style.opacity = String(p > 0 && p < 1 ? 0.22 * Math.sin(Math.min(1, p / 0.8) * Math.PI) : 0);
        if (p >= 1) st.at = -1;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [reduced]);

  return (
    <div ref={root} style={{ ...stage, display: "grid", placeContent: "center", gap: "3.4cqmin", textAlign: "center", color: ground.text }}>
      <div style={{ fontSize: "3cqmin", color: ground.muted }}>Launches in · <span style={{ color: ground.text, fontWeight: 500 }}>Dec 1</span></div>
      <div style={{ display: "flex", gap: "4cqmin", justifyContent: "center" }}>
        {["days", "hrs", "min", "sec"].map((unit, u) => (
          <div key={unit} style={{ display: "grid", gap: "1.6cqmin", justifyItems: "center" }}>
            <div style={{ display: "flex", gap: "1cqmin" }}>
              {[0, 1].map((k) => <FlipCardEl key={k} color={unit === "sec" ? accent.main : ground.text} refEl={(n) => { cards.current[u * 2 + k] = n; }} />)}
            </div>
            <span style={{ fontSize: "2.4cqmin", color: ground.subtle, letterSpacing: "0.08em", textTransform: "uppercase" }}>{unit}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

