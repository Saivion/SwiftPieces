"use client";

import { useEffect, useState } from "react";

/**
 * True once the tab has stayed hidden for `ms`. The live Duo is a full 3D simulator (two of them, folded and
 * open) that keeps running in a background tab, and a phone left running across a release ends in the
 * simulator's "updating" sheet, so a long-hidden tab unloads it and the corner still stands in. Quick tab
 * switches stay under `ms` and never reload it; coming back after a park boots a fresh phone.
 */
export function useParked(ms = 60_000) {
  const [parked, setParked] = useState(false);
  useEffect(() => {
    let t: number | undefined;
    const on = () => {
      window.clearTimeout(t);
      if (document.visibilityState === "hidden") t = window.setTimeout(() => setParked(true), ms);
      else setParked(false);
    };
    on();
    document.addEventListener("visibilitychange", on);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("visibilitychange", on);
    };
  }, [ms]);
  return parked;
}
