"use client";
// The SwiftPieces sounds for the web previews: the same Detent recipes as registry/foundation/PieceSound.swift,
// rendered sample by sample into a buffer the way the Swift pieces fill theirs, so a preview sounds like its piece.
// Change both together.
//
// Previews stay silent unless a `SoundScope` above them says they may be heard: the landing's sound section turns one
// preview on at a time, so a page full of looping previews never turns into noise. Browsers start audio only after a
// tap, so nothing here plays until a visitor has pressed something that turned sound on.
import { createContext, createElement, useCallback, useContext, useEffect, useRef, type ReactNode } from "react";

/** What happened, as in Swift's `PieceSound.Cue`. A tick's `step` picks its pitch on a pentatonic scale. */
export type Cue = "tap" | "tick" | "on" | "off" | "open" | "close" | "success" | "confirm";

const RATE = 48000;
const PENTA = [0, 2, 4, 7, 9];
const scale = (k: number) => PENTA[k % 5] + 12 * Math.floor(k / 5);
const note = (s: number) => 587.33 * Math.pow(2, s / 12);

class Synth {
  samples = new Float32Array(Math.ceil(1.2 * RATE));
  private seed = 7;

  tone(at: number, f0: number, amp: number, decay: number, opt: { to?: number; glide?: number; attack?: number } = {}) {
    const { to, glide = 0.06, attack = 0.0015 } = opt;
    const start = Math.floor(at * RATE), length = Math.min(this.samples.length - start, Math.floor((attack + decay * 7) * RATE));
    let phase = 0;
    for (let i = 0; i < length; i++) {
      const t = i / RATE;
      let f = f0;
      if (to) { const k = Math.min(t / glide, 1); f = f0 * Math.pow(to / f0, 1 - (1 - k) * (1 - k)); }
      phase += (2 * Math.PI * f) / RATE;
      const env = t < attack ? t / attack : Math.exp(-(t - attack) / decay);
      this.samples[start + i] += Math.sin(phase) * amp * env;
    }
  }

  noise(at: number, duration: number, amp: number, opt: { f: number; q: number; highPass?: boolean; attack?: number; decay?: number }) {
    const { f, q, highPass = false, attack = 0.001, decay } = opt;
    const start = Math.floor(at * RATE), length = Math.min(this.samples.length - start, Math.floor(duration * RATE));
    const w = (2 * Math.PI * Math.min(f, RATE * 0.45)) / RATE, c = Math.cos(w), alpha = Math.sin(w) / (2 * q), a0 = 1 + alpha;
    const b0 = (highPass ? (1 + c) / 2 : alpha) / a0, b1 = (highPass ? -(1 + c) : 0) / a0, b2 = (highPass ? (1 + c) / 2 : -alpha) / a0;
    const a1 = (-2 * c) / a0, a2 = (1 - alpha) / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < length; i++) {
      this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
      const x = this.seed / 2147483648 - 1, y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x; y2 = y1; y1 = y;
      const t = i / RATE;
      let env = t < attack ? t / attack : decay ? Math.exp(-(t - attack) / decay) : 1;
      env *= Math.min(1, (duration - t) / 0.008);
      this.samples[start + i] += y * amp * env;
    }
  }

  click(at: number, f: number, amp = 1) {
    this.noise(at, 0.008, amp, { f, q: 4, attack: 0.0003, decay: 0.0016 });
    this.tone(at, f * 0.5, amp * 0.25, 0.005);
  }

  out(peak: number, seconds: number): Float32Array {
    const count = Math.min(this.samples.length, Math.floor(seconds * RATE)), out = new Float32Array(count);
    let loudest = 0;
    for (let i = 0; i < count; i++) loudest = Math.max(loudest, Math.abs(this.samples[i]));
    const gain = loudest ? 1.25 / loudest : 1, knee = Math.tanh(1.25), fadeIn = Math.floor(0.0005 * RATE), fadeOut = Math.floor(0.006 * RATE);
    for (let i = 0; i < count; i++) {
      let v = (Math.tanh(this.samples[i] * gain) / knee) * peak;
      if (i < fadeIn) v *= i / fadeIn;
      if (i > count - fadeOut) v *= (count - i) / fadeOut;
      out[i] = v;
    }
    return out;
  }
}

/** The Detent recipes, step for step as in Swift. */
function render(cue: Cue, step: number): Float32Array {
  const s = new Synth();
  switch (cue) {
    case "tap": s.click(0, 3000); s.tone(0, 170, 0.7, 0.018, { to: 120, glide: 0.02 }); return s.out(0.5, 0.12);
    case "tick": s.click(0, 3000 * Math.pow(2, scale(step) / 30)); return s.out(0.3, 0.05);
    case "on": s.click(0, 2500, 0.9); s.tone(0, 150, 0.4, 0.012); s.click(0.045, 4200); return s.out(0.45, 0.16);
    case "off": s.click(0, 4200, 0.8); s.click(0.04, 2300); s.tone(0.04, 140, 0.4, 0.012); return s.out(0.36, 0.15);
    case "open":
      [0, 0.03, 0.054, 0.072, 0.086].forEach((at, i) => s.click(at, 2200 + i * 500, 0.6 + i * 0.1));
      s.noise(0, 0.11, 0.08, { f: 3000, q: 0.7, highPass: true, attack: 0.04 });
      return s.out(0.38, 0.22);
    case "close":
      [0, 0.014, 0.032, 0.056, 0.086].forEach((at, i) => s.click(at, 4200 - i * 500, 1 - i * 0.1));
      s.noise(0, 0.09, 0.08, { f: 3000, q: 0.7, highPass: true, attack: 0.005 });
      return s.out(0.36, 0.2);
    case "success": s.click(0, 3200, 0.8); s.tone(0.02, note(12), 0.7, 0.12); s.tone(0.1, note(19), 0.8, 0.26); return s.out(0.48, 1);
    case "confirm":
      s.tone(0, 120, 1, 0.05, { to: 78, glide: 0.05 }); s.click(0, 2500); s.tone(0.05, note(19), 0.6, 0.3); s.tone(0.05, note(12), 0.35, 0.22);
      return s.out(0.6, 1.1);
  }
}

let context: AudioContext | null = null;
const buffers = new Map<string, AudioBuffer>();

/** Plays `cue` now. Call it only from a tap, or once a tap has started audio. */
export function playCue(cue: Cue, step = 0) {
  if (typeof window === "undefined") return;
  try {
    if (!context) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      context = new Ctx({ sampleRate: RATE });
    }
    if (context.state === "suspended") void context.resume();
    const k = cue === "tick" ? (((step % 15) + 15) % 15) : 0, key = `${cue}${k}`;
    let buffer = buffers.get(key);
    if (!buffer) {
      const data = render(cue, k);
      buffer = context.createBuffer(1, data.length, RATE);
      buffer.copyToChannel(data as Float32Array<ArrayBuffer>, 0);
      buffers.set(key, buffer);
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.start();
  } catch {
    // No audio here (an old browser, a blocked context): the preview still plays, silently.
  }
}

const Scope = createContext<{ current: boolean } | null>(null);

/** Lets the previews inside be heard while `audible` is true. Outside one, previews are silent. */
export function SoundScope({ audible, children }: { audible: boolean; children: ReactNode }) {
  const ref = useRef(audible);
  useEffect(() => { ref.current = audible; }, [audible]);
  return createElement(Scope.Provider, { value: ref }, children);
}

/** A preview's player: plays a cue when the nearest `SoundScope` is audible, and does nothing otherwise. Stable. */
export function usePieceSound(): (cue: Cue, step?: number) => void {
  const scope = useContext(Scope);
  return useCallback((cue: Cue, step = 0) => { if (scope?.current) playCue(cue, step); }, [scope]);
}
