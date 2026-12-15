"use client";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

declare global { interface Window { FoundationLight?: { mount: (c: HTMLCanvasElement, o?: Record<string, unknown>) => () => void } } }

let loading: Promise<void> | null = null;
function load() {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.FoundationLight) return Promise.resolve();
  loading ??= new Promise((res) => { const s = document.createElement("script"); s.src = "/lab/foundation.js"; s.onload = () => res(); document.head.append(s); });
  return loading;
}

/** The foundation light (round-8 shader engine) on a canvas filling its parent. Lab only. */
export function Light({ k = "F5b", moment = 0, speed = 0.15, relief = 0.55, still, className }: { k?: string; moment?: number; speed?: number; relief?: number; still?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let off = () => {};
    load().then(() => { if (ref.current && window.FoundationLight) off = window.FoundationLight.mount(ref.current, { k, moment, speed, relief, still }); });
    return () => off();
  }, [k, moment, speed, relief, still]);
  return <canvas ref={ref} aria-hidden className={cn("absolute inset-0 size-full", className)} />;
}
