"use client";
import { useEffect, useState, type ComponentType } from "react";
import type { DefaultSearchDialogProps } from "fumadocs-ui/components/dialog/search-default";

/**
 * The search dialog, loaded on first open instead of with every page (`preload: false` in
 * app/layout.tsx). It is an HTML parser (parse5), a markdown renderer (micromark) and the dialog:
 * about 100 KB compressed, 310 KB of script, that every page downloaded and compiled for the few
 * visitors who search.
 *
 * Pointing at or tabbing to a search button calls `prefetchSearch`, so the code is usually here before the
 * click and the dialog opens as fast as before. For ⌘K it starts on the ⌘ (or Ctrl) keydown.
 *
 * Not React.lazy, which Fumadocs uses by default: a lazy component suspends on its first render even
 * when its module is already loaded, and React retries a suspended boundary at its lowest priority.
 * On the home page, where the previews update all the time, that retry waited behind them: measured
 * at 4x CPU slowdown, the first ⌘K took 17–35 s to show the dialog. Here an opened dialog renders at
 * once when the code is loaded, and otherwise as an ordinary update the moment it arrives.
 */
let Loaded: ComponentType<DefaultSearchDialogProps> | null = null;
let loading: Promise<void> | null = null;

export function warmSearch(): Promise<void> {
  if (Loaded) return Promise.resolve();
  // Not while offline: a chunk that fails to download stays failed for the life of the page (Turbopack
  // keeps the rejection), so a hover in a tunnel would leave search broken until a reload.
  if (typeof navigator !== "undefined" && navigator.onLine === false) return Promise.reject(new Error("offline"));
  loading ??= import("fumadocs-ui/components/dialog/search-default").then(
    (m) => {
      Loaded = m.default;
    },
    (error) => {
      // A failed download: forget it, so the next open or hover asks again.
      loading = null;
      throw error;
    },
  );
  return loading;
}

/** For pointer and focus handlers: start loading, and let a failed download wait for the next try. */
export const prefetchSearch = () => {
  warmSearch().catch(() => {});
};

// ⌘K and Ctrl+K: the modifier goes down a beat before the K, so start loading then.
if (typeof window !== "undefined") {
  window.addEventListener("keydown", (e) => {
    if (e.key === "Meta" || e.key === "Control") prefetchSearch();
  });
}

export function SearchDialog(props: DefaultSearchDialogProps) {
  const [, setReady] = useState(Loaded !== null);
  useEffect(() => {
    if (Loaded || !props.open) return;
    let live = true;
    const load = () => {
      warmSearch().then(
        () => live && setReady(true),
        () => {},
      );
    };
    if (navigator.onLine === false) {
      // Opened offline: load the moment the connection is back (the dialog appears then).
      window.addEventListener("online", load, { once: true });
      return () => {
        live = false;
        window.removeEventListener("online", load);
      };
    }
    load();
    return () => {
      live = false;
    };
  }, [props.open]);
  return Loaded ? <Loaded {...props} /> : null;
}
