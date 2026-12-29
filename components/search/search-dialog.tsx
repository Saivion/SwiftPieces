"use client";
import { useEffect, useSyncExternalStore, type ComponentType } from "react";
import type { DefaultSearchDialogProps } from "fumadocs-ui/components/dialog/search-default";

/**
 * Fumadocs' own search dialog, loaded so that opening it never waits on React's scheduler.
 *
 * Fumadocs loads the dialog with React.lazy inside a Suspense boundary. On the home page, while the hero wall
 * plays, that boundary could still be waiting to hydrate when the visitor pressed ⌘K: the dialog's code was only
 * then requested, the dialog suspended, and React retried it at its lowest priority, behind every preview update.
 * At 4x CPU slowdown search took 36–50 s to open (measured 2026-12-27), although its code arrived in half a second.
 *
 * Here the code starts downloading as soon as this module runs (the same bytes, the same moment as before, but no
 * longer tied to a render), the component never suspends, and the dialog appears through a store update, which React
 * renders at once. Until the code is here an open dialog renders nothing, exactly like Fumadocs' empty fallback.
 */
let Loaded: ComponentType<DefaultSearchDialogProps> | null = null;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function load(): Promise<void> {
  loading ??= import("fumadocs-ui/components/dialog/search-default").then(
    (m) => {
      Loaded = m.default;
      for (const l of listeners) l();
    },
    () => {
      // A failed download (offline, a deploy in between): forget it, so the next open asks again.
      loading = null;
    },
  );
  return loading;
}

if (typeof window !== "undefined") void load();

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const getLoaded = () => Loaded;
// The server and the hydrating client both draw nothing, so the markup always matches.
const getServer = () => null;

export function SearchDialog(props: DefaultSearchDialogProps) {
  const Dialog = useSyncExternalStore(subscribe, getLoaded, getServer);
  // Opened before the code arrived (or after a failed download): ask for it; the store renders it when it lands.
  useEffect(() => {
    if (props.open && !Loaded) void load();
  }, [props.open]);
  return Dialog ? <Dialog {...props} /> : null;
}
