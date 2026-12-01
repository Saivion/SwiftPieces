"use client";

import { useEffect, useState } from "react";

/** Wide enough for the advent phone (768px and up). Phones get no phone at all: nothing renders or loads. */
export const DESKTOP = "(min-width: 768px)";

/** False on the server and on phones; follows the window as it resizes. */
export function useDesktop() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const m = window.matchMedia(DESKTOP);
    const on = () => setWide(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return wide;
}
