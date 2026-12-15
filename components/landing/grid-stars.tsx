"use client";
import { useEffect, useRef } from "react";

/**
 * Shooting stars on the gutter grid (Saivion, 2026-12-15): short comets in the hero ribbon's colours
 * that run along the mosaic's own hairlines, never off them. Each one starts somewhere on the grid in
 * view, travels up, down or sideways, turns at junctions now and then, and ends at the content edge,
 * since the middle of the page has no lines. Desktop only, off under Reduce Motion, stopped in a
 * hidden tab.
 *
 * The lines are the same tile as the mask in app/globals.css (.landing-gutter::after, 400 x 1600,
 * anchored at the content edge and mirrored on the right). Keep MOSAIC equal to that path.
 */
const MOSAIC = "M0 0.5H100M100 0.5H150M150 0.5H200M200 0.5H300M300 0.5H350M350 0.5H400M0 100.5H200M200 100.5H300M300 100.5H350M350 100.5H400M200 150.5H300M200 200.5H400M0 300.5H100M100 300.5H200M0 400.5H200M200 400.5H400M0 600.5H200M200 600.5H300M300 600.5H400M200 650.5H300M0 700.5H100M100 700.5H200M200 700.5H300M300 700.5H400M0 800.5H100M300 800.5H350M350 800.5H400M0 900.5H200M200 900.5H400M0 1100.5H100M100 1100.5H200M200 1100.5H400M0 1200.5H200M200 1200.5H300M300 1200.5H400M200 1250.5H300M300 1250.5H400M200 1300.5H400M0 1400.5H50M50 1400.5H100M100 1400.5H300M300 1400.5H400M0 1500.5H100M100 1500.5H200M200 1500.5H300M300 1500.5H400M100 1550.5H200M300 1550.5H400M0.5 0V100M0.5 100V300M0.5 300V400M0.5 400V600M0.5 600V700M0.5 700V800M0.5 800V900M0.5 900V1100M0.5 1100V1200M0.5 1200V1400M0.5 1400V1500M0.5 1500V1600M50.5 1400V1500M100.5 0V100M100.5 300V400M100.5 700V900M100.5 1100V1200M100.5 1400V1500M100.5 1500V1550M100.5 1550V1600M150.5 0V100M200.5 0V100M200.5 100V150M200.5 150V200M200.5 200V400M200.5 400V600M200.5 600V650M200.5 650V700M200.5 700V900M200.5 900V1100M200.5 1100V1200M200.5 1200V1250M200.5 1250V1300M200.5 1300V1400M200.5 1500V1600M300.5 0V100M300.5 100V200M300.5 600V700M300.5 700V800M300.5 800V900M300.5 1200V1250M300.5 1250V1300M300.5 1400V1500M300.5 1500V1550M300.5 1550V1600M350.5 0V100M350.5 100V200M350.5 800V900";
const TW = 400;
const TH = 1600;
const U = 50;
const COLOURS = ["#f2361c", "#ff4a3a", "#d4a0e6", "#c4f6ee", "#ff005c", "#ffc1d6"];

/** Unit edges on the 50px lattice, keyed by their lower-left node. X runs outward from the content edge. */
const edges = (() => {
  const h = new Set<string>();
  const v = new Set<string>();
  for (const m of MOSAIC.matchAll(/M([\d.]+) ([\d.]+)([HV])([\d.]+)/g)) {
    const [a, b, dir, c] = [+m[1], +m[2], m[3], +m[4]];
    if (dir === "H") {
      // Tile x runs toward the content edge; X = TW - x runs away from it.
      const y = Math.round(b - 0.5) / U;
      for (let x = Math.min(a, c); x < Math.max(a, c); x += U) h.add(`${(TW - x - U) / U},${y}`);
    } else {
      const X = ((TW - Math.round(a - 0.5)) % TW) / U;
      for (let y = Math.min(b, c); y < Math.max(b, c); y += U) v.add(`${X},${y / U}`);
    }
  }
  return { h, v };
})();
const CX = TW / U;
const CY = TH / U;
const mod = (n: number, m: number) => ((n % m) + m) % m;
/** Whether the unit edge from node (i, j) one step in (di, dj) is a drawn line. */
const open = (i: number, j: number, di: number, dj: number) => {
  if (di) {
    const a = di > 0 ? i : i - 1;
    return edges.h.has(`${mod(a, CX)},${mod(j, CY)}`);
  }
  const b = dj > 0 ? j : j - 1;
  return edges.v.has(`${mod(i, CX)},${mod(b, CY)}`);
};
const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

type Star = { side: 1 | -1; pts: [number, number][]; i: number; j: number; di: number; dj: number; f: number; speed: number; colour: string; len: number; done: boolean; tail: number };

export function GridStars() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const frame = canvas?.closest(".landing-frame");
    const probe = frame?.querySelector<HTMLElement>(".landing-probe");
    if (!canvas || !frame || !probe) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wide = window.matchMedia("(min-width: 1024px)");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let vw = 0, vh = 0, dpr = 1, edgeL = 0, edgeR = 0, top = 0;
    const measure = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      const r = probe.getBoundingClientRect();
      edgeL = r.left + window.scrollX;
      edgeR = r.left + window.scrollX + r.width;
      top = r.top + window.scrollY;
    };

    const stars: Star[] = [];
    const gutterUnits = () => Math.floor(edgeL / U);
    const spawn = (): Star | null => {
      const maxI = gutterUnits();
      if (maxI < 1) return null;
      const side = Math.random() < 0.5 ? 1 : -1;
      for (let tries = 0; tries < 40; tries++) {
        const i = 1 + Math.floor(Math.random() * maxI);
        const j = Math.floor((window.scrollY - top + Math.random() * vh) / U);
        if (j < 0) continue;
        const ways = DIRS.filter(([di, dj]) => open(i, j, di, dj));
        if (!ways.length) continue;
        const [di, dj] = ways[Math.floor(Math.random() * ways.length)];
        return { side, pts: [[i, j]], i, j, di, dj, f: 0, speed: 3 + Math.random() * 3, colour: COLOURS[Math.floor(Math.random() * COLOURS.length)], len: 2.2 + Math.random() * 1.6, done: false, tail: 0 };
      }
      return null;
    };
    /** At a node: carry on mostly straight, sometimes turn, never back the way it came. */
    const step = (s: Star) => {
      s.i += s.di;
      s.j += s.dj;
      s.pts.push([s.i, s.j]);
      if (s.pts.length > 12) s.pts.shift();
      // The content edge (X = 0) and the gutter's far side end the run; so does the navbar band.
      if (s.i <= 0 || s.i > gutterUnits() || s.j <= 0) return (s.done = true);
      const ahead = open(s.i, s.j, s.di, s.dj);
      const turns = DIRS.filter(([di, dj]) => !(di === -s.di && dj === -s.dj) && !(di === s.di && dj === s.dj) && open(s.i, s.j, di, dj));
      if (ahead && (Math.random() < 0.7 || !turns.length)) return;
      if (!turns.length) return (s.done = true);
      [s.di, s.dj] = turns[Math.floor(Math.random() * turns.length)];
    };
    /** A node (in units) to the page's viewport pixels, on the centre of the 1px hairline. */
    const px = (s: Star, i: number, j: number): [number, number] => [
      (s.side > 0 ? edgeL - i * U + 0.5 : edgeR + i * U + 0.5) - window.scrollX,
      top + j * U + 0.5 - window.scrollY,
    ];

    let raf = 0;
    let last = 0;
    let next = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      if (now > next && stars.length < 6) {
        const s = spawn();
        if (s) stars.push(s);
        next = now + 500 + Math.random() * 1400;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);
      ctx.lineCap = "round";
      for (let k = stars.length - 1; k >= 0; k--) {
        const s = stars[k];
        if (!s.done) {
          s.f += s.speed * dt;
          while (s.f >= 1 && !s.done) {
            s.f -= 1;
            step(s);
          }
          if (s.done) s.f = 0;
        } else {
          s.tail += s.speed * dt;
          if (s.tail >= s.len) {
            stars.splice(k, 1);
            continue;
          }
        }
        // The path from the head back along the nodes it passed, len units long.
        const [hi, hj] = [s.i + (s.done ? 0 : s.di * s.f), s.j + (s.done ? 0 : s.dj * s.f)];
        const path: [number, number][] = [[hi, hj]];
        let room = s.len - s.tail;
        let [ci, cj] = [hi, hj];
        for (let p = s.pts.length - 1; p >= 0 && room > 0; p--) {
          const [ni, nj] = s.pts[p];
          const d = Math.abs(ni - ci) + Math.abs(nj - cj);
          if (d === 0) continue;
          if (d > room) {
            const t = room / d;
            path.push([ci + (ni - ci) * t, cj + (nj - cj) * t]);
            room = 0;
            break;
          }
          path.push([ni, nj]);
          room -= d;
          [ci, cj] = [ni, nj];
        }
        if (path.length < 2) continue;
        const total = s.len;
        let run = s.tail;
        for (let p = 0; p < path.length - 1; p++) {
          const [a, b] = [px(s, ...path[p]), px(s, ...path[p + 1])];
          const d = Math.abs(path[p][0] - path[p + 1][0]) + Math.abs(path[p][1] - path[p + 1][1]);
          const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
          g.addColorStop(0, alpha(s.colour, 1 - run / total));
          g.addColorStop(1, alpha(s.colour, Math.max(0, 1 - (run + d) / total)));
          run += d;
          ctx.strokeStyle = g;
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          // A soft halo under a crisp hairline, both on the grid line's own pixel row.
          ctx.globalAlpha = 0.28;
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }
        // A small bright head while it runs.
        if (!s.done) {
          const [x, y] = px(s, hi, hj);
          ctx.fillStyle = alpha(s.colour, 0.9);
          ctx.beginPath();
          ctx.arc(x, y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };
    const start = () => {
      if (!raf && wide.matches && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVis = () => (document.hidden ? stop() : start());
    const onWide = () => (wide.matches ? (measure(), start()) : stop());
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    measure();
    start();
    document.addEventListener("visibilitychange", onVis);
    wide.addEventListener("change", onWide);
    window.addEventListener("resize", measure);
    return () => {
      stop();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      wide.removeEventListener("change", onWide);
      window.removeEventListener("resize", measure);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="landing-stars" />;
}

const cache = new Map<string, string>();
function alpha(hex: string, a: number) {
  const q = Math.max(0, Math.min(1, Math.round(a * 20) / 20));
  const key = hex + q;
  let v = cache.get(key);
  if (!v) {
    const n = parseInt(hex.slice(1), 16);
    v = `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${q})`;
    cache.set(key, v);
  }
  return v;
}
