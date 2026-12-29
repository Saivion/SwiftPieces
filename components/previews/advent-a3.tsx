"use client";
import { PreviewStyle } from "./preview-style";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { accent, font, ground, signal, shade } from "./palette";
import { reduced, t as tr } from "./piece-motion";
import { Liquid, LiquidGroup, MorphText } from "./piece-liquid";
import { setTimeout, clearTimeout } from "@/lib/page-timers";

/* Mention Field, Reschedule Drag and Face ID Button. Each loops through what the Swift piece does: an @ growing a
   glass list of people and landing as a mention, an event lifted and dragged to a new time, and the button scanning
   and closing into a check. The stage is 4:3; one iOS point is 0.16cqw, so the stage is 625 x 469 points. Colours
   come from the stage's --pv-* variables, so the previews follow the site theme. */

const UNIT = "0.16cqw";
const u = (n: number) => `${+(n * 0.16).toFixed(3)}cqw`;

/* Clear glass, local to this preview (skill §4): one glass body with a hairline ring, a top light and one soft
   shadow; a brighter glass lens marks the selection. */
const GLASS = "linear-gradient(180deg, var(--pv-glass-solid, #2a2a2d), color-mix(in srgb, var(--pv-glass-solid, #2a2a2d) 70%, var(--pv-bg, #121212)))";
const glassShadow = (lift = false) => `inset 0 1px 0 var(--pv-glass-rim, rgba(255,255,255,.12)), 0 0 0 0.5px var(--pv-glass-edge, rgba(255,255,255,.12)), 0 ${u(1)} ${u(2)} ${shade(0.1)}, 0 ${u(lift ? 18 : 12)} ${u(lift ? 34 : 28)} -${u(16)} ${shade(lift ? 0.8 : 0.6)}`;
const LENS = "var(--pv-glass-light, #3a3a3a)";
const lensShadow = () => `0 0 0 0.5px var(--pv-glass-edge, rgba(255,255,255,.12)), 0 ${u(1)} ${u(3)} ${shade(0.3)}`;
/** A quiet fill (chips, icon tiles, tracks) and the strong hairline (outline badges), both tints of ink. */
const FILL = "color-mix(in srgb, var(--pv-ink, #fafafa) 7%, transparent)";
const STRONG = "color-mix(in srgb, var(--pv-ink, #fafafa) 18%, transparent)";

function Stage({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: ground.bg, color: ground.text, fontFamily: font.stack, fontWeight: 400, ...style }}>
      {children}
    </div>
  );
}

/** Runs `script` in a loop until the preview unmounts. Under Reduce Motion it never starts: the first frame holds. */
function useLoop(script: (wait: (ms: number) => Promise<void>) => Promise<void>) {
  useEffect(() => {
    if (reduced()) return;
    let alive = true;
    const timers = new Set<number>();
    const wait = (ms: number) => new Promise<void>((resolve) => {
      const id = setTimeout(() => { timers.delete(id); if (alive) resolve(); }, ms);
      timers.add(id);
    });
    (async () => { while (alive) await script(wait); })();
    return () => { alive = false; timers.forEach((id) => clearTimeout(id)); };
  }, []);
}

function Caret() {
  return <span className="inline-block align-middle" style={{ width: 2, height: u(20), background: accent.main, borderRadius: 1, marginLeft: 1 }} />;
}

// MARK: Mention Field

const PEOPLE: [string][] = [["Maya Chen"], ["Marco Ruiz"], ["Mei Tanaka"]];
const MF_W = 420, MF_X = (625 - MF_W) / 2, MF_TOP = 300;

type Part = { text: string; mention?: boolean };

export function MentionFieldPreview() {
  const [parts, setParts] = useState<Part[]>([]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hit, setHit] = useState(false);
  useLoop(async (wait) => {
    setParts([]); setOpen(false); setQuery(""); setHit(false);
    await wait(400);
    let typed = "";
    for (const ch of "Can ") { typed += ch; setParts([{ text: typed }]); await wait(70); }
    typed += "@"; setParts([{ text: typed }]); setOpen(true); await wait(380);
    for (const ch of "Ma") { typed += ch; setQuery((q) => q + ch); setParts([{ text: typed }]); await wait(260); }
    await wait(1400); setHit(true); await wait(420);
    setOpen(false);
    const base: Part[] = [{ text: "Can " }, { text: "@Maya Chen", mention: true }, { text: " " }];
    setParts(base);
    await wait(350);
    let rest = "";
    for (const ch of "can you check the draft?") { rest += ch; setParts([...base, { text: rest }]); await wait(48); }
    await wait(2200);
  });
  const matches = PEOPLE.filter(([n]) => !query || n.split(" ").some((w) => w.toLowerCase().startsWith(query.toLowerCase())));
  const listH = 16 + matches.length * 40;
  return (
    <Stage>
      <LiquidGroup unit={UNIT} axis="y" className="absolute inset-0" style={{ position: "absolute" }}>
        <div className="relative" style={{ width: "100%", height: "100%" }}>
          <Liquid radius={22} className="absolute overflow-hidden" style={{
            left: u(MF_X + 6), top: u(MF_TOP - 10 - listH), width: u(240), height: u(listH),
            transform: `scale(${open ? 1 : 0.3})`, transformOrigin: "bottom left", opacity: open ? 1 : 0,
            transition: open ? `${tr(["transform", "height", "top"], "reveal")}, opacity 160ms` : `${tr("transform", "dismiss")}, opacity 200ms`,
          }}>
            <div style={{ padding: u(8), display: "grid", gap: u(2) }}>
              {matches.map(([n], i) => (
                <div key={n} className="flex items-center" style={{ gap: u(10), padding: `${u(5)} ${u(8)}`, height: u(38), borderRadius: u(14), background: i === 0 ? LENS : "transparent", boxShadow: i === 0 ? lensShadow() : "none", fontWeight: i === 0 ? 500 : 400, transform: hit && i === 0 ? "scale(0.97)" : "none", transition: "transform 120ms" }}>
                  <span className="grid place-items-center rounded-full" style={{ width: u(28), height: u(28), background: FILL, color: ground.muted, fontSize: u(11), fontWeight: 500 }}>{n.split(" ").map((w) => w[0]).join("")}</span>
                  <span style={{ fontSize: u(15) }}>{n}</span>
                </div>
              ))}
            </div>
          </Liquid>
        </div>
      </LiquidGroup>
      <div className="absolute" style={{
        left: u(MF_X), top: u(MF_TOP), width: u(MF_W), minHeight: u(50), padding: `${u(13)} ${u(16)}`,
        borderRadius: u(21), background: GLASS, boxShadow: glassShadow(), fontSize: u(17), lineHeight: 1.4,
      }}>
        {parts.length === 0 ? <><Caret /><span style={{ color: ground.muted }}>Add a comment</span></> : (
          <>
            {parts.map((p, i) => p.mention
              ? <span key={i} style={{ color: accent.main, fontWeight: 500, background: FILL, borderRadius: u(5), animation: "pv-mention-in 360ms cubic-bezier(.2,.9,.3,1.2)" }}>{p.text}</span>
              : <span key={i} style={{ whiteSpace: "pre-wrap" }}>{p.text}</span>)}
            <Caret />
          </>
        )}
      </div>
      <PreviewStyle>{"@keyframes pv-mention-in{from{opacity:0;filter:blur(4px)}to{opacity:1;filter:none}}"}</PreviewStyle>
    </Stage>
  );
}

// MARK: Reschedule Drag

const RD_TOP = 46, RD_HOUR = 76, RD_X = 150, RD_W = 368, RD_LEFT = 96;
const fmt = (mins: number) => { const h = Math.floor(mins / 60), m = mins % 60; return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")}`; };
const ampm = (mins: number) => (Math.floor(mins / 60) >= 12 ? "PM" : "AM");
const range = (start: number, len: number) => `${fmt(start)} – ${fmt(start + len)} ${ampm(start + len)}`;

export function RescheduleDragPreview() {
  const [top, setTop] = useState(30);
  const [lifted, setLifted] = useState(false);
  useLoop(async (wait) => {
    setTop(30); setLifted(false);
    await wait(1000); setLifted(true);
    await wait(420);
    for (const q of [45, 60, 75, 90, 105]) { setTop(q); await wait(240); }
    await wait(300); setLifted(false);
    await wait(2000); setTop(30);
    await wait(1100);
  });
  const y = (mins: number) => RD_TOP + (mins / 60) * RD_HOUR;
  const start = 9 * 60 + top;
  return (
    <Stage>
      {[9, 10, 11, 12, 13].map((h, i) => (
        <div key={h} className="absolute flex items-center" style={{ left: u(RD_LEFT), width: u(RD_X + RD_W - RD_LEFT), top: u(RD_TOP + i * RD_HOUR - 8), height: u(16), gap: u(8) }}>
          <span style={{ width: u(48), fontSize: u(11.5), color: ground.subtle }}>{`${((h + 11) % 12) + 1} ${h >= 12 ? "PM" : "AM"}`}</span>
          <span style={{ flex: 1, height: 1, background: ground.line }} />
        </div>
      ))}
      <div className="absolute" style={{ left: u(RD_X), width: u(RD_W), top: u(y(180)), height: u(RD_HOUR * 0.75 - 4), borderRadius: u(14), background: GLASS, boxShadow: glassShadow(), padding: `${u(7)} ${u(12)}`, lineHeight: 1.25 }}>
        <div style={{ fontSize: u(14) }}>Design review</div>
        <div style={{ fontSize: u(12), color: ground.muted }}>{range(12 * 60, 45)}</div>
      </div>
      <div className="absolute" style={{ left: u(RD_X), width: u(RD_W), top: u(y(30)), height: u(RD_HOUR - 4), borderRadius: u(14), border: `1.5px dashed ${STRONG}`, opacity: lifted || top !== 30 ? 0.8 : 0, transition: "opacity 240ms" }} />
      <div className="absolute" style={{
        left: u(RD_X), width: u(RD_W), top: u(y(top)), height: u(RD_HOUR - 4), borderRadius: u(14), padding: `${u(7)} ${u(12)}`, lineHeight: 1.25, zIndex: 2,
        background: lifted ? signal.fill : GLASS, color: lifted ? signal.on : ground.text, boxShadow: glassShadow(lifted),
        transform: `scale(${lifted ? 1.03 : 1})`,
        transition: `${tr("top", "snap")}, ${tr("transform", lifted ? "press" : "success")}, background 200ms, color 200ms, box-shadow 240ms`,
      }}>
        <span aria-hidden className="absolute" style={{ left: u(4), top: u(8), bottom: u(8), width: u(3.5), borderRadius: u(2), background: accent.main }} />
        <div style={{ fontSize: u(14) }}>Coffee with Ari</div>
        <div style={{ fontSize: u(12), opacity: 0.75, fontVariantNumeric: "tabular-nums" }}>{range(start, 60)}</div>
      </div>
    </Stage>
  );
}

// MARK: Face ID Button

const CORNERS = "M2 8V5Q2 2 5 2H8M16 2H19Q22 2 22 5V8M22 16V19Q22 22 19 22H16M8 22H5Q2 22 2 19V16";
const FEATURES = "M8.5 8.5V10M15.5 8.5V10M12 8.5V13H11M8.8 16Q12 18.4 15.2 16";
const CHECK = "M6 12.5l4 4L18 8";

export function FaceIDButtonPreview() {
  const [phase, setPhase] = useState<"idle" | "checking" | "passed">("idle");
  const [scan, setScan] = useState(0);
  useLoop(async (wait) => {
    setPhase("idle"); await wait(1300);
    setPhase("checking");
    for (let i = 0; i <= 26; i++) { setScan(0.5 - 0.5 * Math.cos((i / 26) * Math.PI * 2)); await wait(42); }
    setPhase("passed");
    await wait(2600);
  });
  const passed = phase === "passed";
  const ink = signal.on;
  return (
    <Stage style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: u(110) }}>
      <span style={{ fontSize: u(24) }}>Welcome back</span>
      <span style={{ fontSize: u(14), color: ground.muted, marginTop: u(6) }}>maya@studio.co</span>
      <div className="flex items-center justify-center" style={{ marginTop: u(74), height: u(54), borderRadius: u(22), paddingInline: u(26), gap: u(10), background: signal.fill, color: ink, fontSize: u(16), transition: tr(["width", "padding"], "morph") }}>
        <svg aria-hidden viewBox="0 0 24 24" style={{ width: u(24), height: u(24), overflow: "visible" }} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={CORNERS} stroke={ink} strokeWidth="1.7" pathLength={1} strokeDasharray="1" strokeDashoffset={passed ? 1 : 0} style={{ transition: passed ? "stroke-dashoffset 300ms ease-in" : "none" }} />
          <path d={FEATURES} stroke={ink} strokeWidth="1.7" opacity={passed ? 0 : 1} style={{ transition: "opacity 200ms" }} />
          <line x1="4" x2="20" y1={5 + 14 * scan} y2={5 + 14 * scan} stroke={accent.main} strokeWidth="1.6" opacity={phase === "checking" ? 1 : 0} />
          <path d={CHECK} stroke={accent.main} strokeWidth="2" pathLength={1} strokeDasharray="1" strokeDashoffset={passed ? 0 : 1} style={{ transition: passed ? "stroke-dashoffset 380ms cubic-bezier(.3,.7,.3,1) 220ms" : "none" }} />
        </svg>
        <MorphText text={phase === "idle" ? "Sign in with Face ID" : phase === "checking" ? "Checking" : "You're in"} />
      </div>
    </Stage>
  );
}
