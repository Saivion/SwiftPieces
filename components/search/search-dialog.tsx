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
 *
 * On top of that:
 * - Visitors who asked to save data (Save-Data, or a 2G connection) don't download it (about 100 KB compressed) with
 *   every page. It loads when they point at or tab to a search button, press ⌘ or Ctrl, or open search.
 * - Opened offline before the code is here, it says so instead of showing nothing, and the dialog appears by itself
 *   when the connection comes back. It never fetches while offline.
 * - A failed download is forgotten, so the next open asks again, and never throws the page into its error boundary.
 */
let Loaded: ComponentType<DefaultSearchDialogProps> | null = null;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

const isOffline = () => typeof navigator !== "undefined" && navigator.onLine === false;

function load(): Promise<void> {
  if (Loaded) return Promise.resolve();
  // Offline: don't ask (it would only fail); coming back online asks again.
  if (isOffline()) return Promise.resolve();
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

/** For pointer, focus and key handlers: start loading, quietly. */
export const prefetchSearch = () => {
  void load();
};

type Connection = { saveData?: boolean; effectiveType?: string };

/** Save-Data, or a 2G connection: don't spend their data on a dialog they may never open. */
const thrifty = (() => {
  if (typeof navigator === "undefined") return false;
  const connection = (navigator as Navigator & { connection?: Connection }).connection;
  return connection?.saveData === true || /(^|-)2g$/.test(connection?.effectiveType ?? "");
})();

if (typeof window !== "undefined") {
  if (thrifty) {
    // ⌘K and Ctrl+K: the modifier goes down a beat before the K, so start loading then.
    window.addEventListener("keydown", (e) => {
      if (e.key === "Meta" || e.key === "Control") prefetchSearch();
    });
  } else {
    void load();
    // The page loaded offline: fetch once the connection is back, as it would have at load.
    window.addEventListener("online", prefetchSearch);
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const getLoaded = () => Loaded;
// The server and the hydrating client both draw nothing, so the markup always matches.
const getServer = () => null;

const subscribeOnline = (l: () => void) => {
  window.addEventListener("online", l);
  window.addEventListener("offline", l);
  return () => {
    window.removeEventListener("online", l);
    window.removeEventListener("offline", l);
  };
};
const getOnline = () => !isOffline();
const getServerOnline = () => true;

/**
 * Shown when search is opened offline before its code arrived: says so, and gives way to the real dialog by itself
 * once the connection is back. Escape or a click outside closes it.
 */
function OfflineNotice({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 px-4 pt-[14vh] backdrop-blur-[2px]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="search-offline-title" className="bg-fd-popover w-full max-w-[440px] p-5 text-fd-popover-foreground" onClick={(e) => e.stopPropagation()}>
        <p id="search-offline-title" className="text-[15px] font-medium">You’re offline.</p>
        <p className="mt-1.5 text-[14px] leading-[22px] text-muted">Search needs a connection. It will open here by itself as soon as you’re back online.</p>
      </div>
    </div>
  );
}

export function SearchDialog(props: DefaultSearchDialogProps) {
  const Dialog = useSyncExternalStore(subscribe, getLoaded, getServer);
  const online = useSyncExternalStore(subscribeOnline, getOnline, getServerOnline);
  // Opened before the code arrived (saving data, offline, or after a failed download): ask for it; the store renders
  // it when it lands. Coming back online while open asks again.
  useEffect(() => {
    if (props.open && !Loaded && online) void load();
  }, [props.open, online]);
  if (Dialog) return <Dialog {...props} />;
  if (props.open && !online) return <OfflineNotice onClose={() => props.onOpenChange(false)} />;
  return null;
}
