"use client";
import { lazy, useEffect, useRef, useState, useSyncExternalStore, type ComponentType } from "react";
import { flushSync } from "react-dom";
import type { DefaultSearchDialogProps } from "fumadocs-ui/components/dialog/search-default";

/**
 * The search dialog: an HTML parser (parse5), a markdown renderer (micromark) and the dialog, about
 * 100 KB compressed and 310 KB of script. For most visitors it loads exactly as Fumadocs' own
 * SearchProvider loads it (React.lazy, started while the page hydrates), so opening search is never
 * slower than before. Four things differ:
 *
 * - Visitors who asked to save data (Save-Data, or a 2G connection) don't download it with every page.
 *   It loads when they point at or tab to a search button, press ⌘ or Ctrl, or open search.
 * - Opened offline before the code is here, it says so instead of showing nothing, and the dialog
 *   appears by itself when the connection comes back. It never fetches while offline: Turbopack keeps a
 *   failed chunk failed for the life of the page, which would leave search broken until a reload.
 * - A failed download shows nothing instead of throwing the page into its error boundary.
 * - Opened before the code has arrived, it shows the moment the code lands, instead of waiting behind
 *   every other update on the page (see `asked` below).
 *
 * (Loading it only on first open for everyone was measured and dropped: the first ⌘K got slower,
 * up to 2–3 s on 3G or a slow phone.)
 */
let Loaded: ComponentType<DefaultSearchDialogProps> | null = null;
let loading: Promise<void> | null = null;

export function warmSearch(): Promise<void> {
  if (Loaded) return Promise.resolve();
  if (typeof navigator !== "undefined" && navigator.onLine === false) return Promise.reject(new Error("offline"));
  loading ??= import("fumadocs-ui/components/dialog/search-default").then(
    (m) => {
      Loaded = m.default;
    },
    (error) => {
      // A failed download: forget it, so the next try asks again.
      loading = null;
      throw error;
    },
  );
  return loading;
}

/** For pointer, focus and key handlers: start loading, quietly. */
export const prefetchSearch = () => {
  warmSearch().catch(() => {});
};

type Connection = { saveData?: boolean; effectiveType?: string };

/** Save-Data, or a 2G connection: don't spend their data on a dialog they may never open. */
const thrifty = (() => {
  if (typeof navigator === "undefined") return false;
  const connection = (navigator as Navigator & { connection?: Connection }).connection;
  return connection?.saveData === true || /(^|-)2g$/.test(connection?.effectiveType ?? "");
})();

// ⌘K and Ctrl+K: the modifier goes down a beat before the K, so start loading then (it matters only
// to visitors saving data; for everyone else the code is already on its way).
if (typeof window !== "undefined" && thrifty) {
  window.addEventListener("keydown", (e) => {
    if (e.key === "Meta" || e.key === "Control") prefetchSearch();
  });
}

/** Fumadocs' own loading: React.lazy of the same module. Never rejects (see above). */
const LazyDialog = lazy(() =>
  warmSearch().then(
    () => ({ default: Loaded as ComponentType<DefaultSearchDialogProps> }),
    () => ({ default: () => null }),
  ),
);

/**
 * Shown when search is opened offline before its code arrived: says so, and gives way to the real
 * dialog by itself once the connection is back. Escape or a click outside closes it.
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

const noSubscribe = () => () => {};

export function SearchDialog(props: DefaultSearchDialogProps) {
  // False on the server and while hydrating, true right after.
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [, setReady] = useState(Loaded !== null);
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  // Once on React.lazy, stay on it (resolved, it no longer suspends), so the dialog is never swapped
  // for the direct component mid-use, which would remount it.
  const viaLazy = useRef(false);
  // Opened while the code is still on its way: when it lands, re-render as an ordinary update. Left to
  // React.lazy alone, the retry of a suspended dialog runs at React's lowest priority, behind every
  // preview update on the home page: at 4x CPU slowdown a ⌘K pressed at load could wait close to a minute.
  const asked = useRef(false);
  if (props.open && !Loaded && !offline && !asked.current) {
    asked.current = true;
    warmSearch().then(
      () => setReady(true),
      () => {
        asked.current = false;
      },
    );
  }
  useEffect(() => {
    if (Loaded || !props.open || !offline) return;
    const back = () => {
      warmSearch().then(
        () => flushSync(() => setReady(true)),
        () => {},
      );
    };
    window.addEventListener("online", back, { once: true });
    return () => window.removeEventListener("online", back);
  }, [props.open, offline]);
  if (viaLazy.current) return <LazyDialog {...props} />;
  // The server renders the closed dialog for everyone (it can't know who saves data): its only element is
  // this empty footer. Visitors saving data hydrate against the same element without loading the dialog,
  // then drop it. (If a Fumadocs update changes that markup, React re-renders this spot on the client and
  // logs a recoverable hydration warning, for these visitors only.)
  if (thrifty && !hydrated && !props.open) return <div className="bg-fd-secondary/50 p-3 empty:hidden" />;
  // Already loaded by a hover or key (visitors saving data): render it directly.
  if (Loaded) return <Loaded {...props} />;
  // Visitors saving data: nothing until search is opened.
  if (thrifty && !props.open) return null;
  if (offline) return props.open ? <OfflineNotice onClose={() => props.onOpenChange(false)} /> : null;
  viaLazy.current = true;
  return <LazyDialog {...props} />;
}
