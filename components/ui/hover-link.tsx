"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore, type ComponentProps } from "react";

/**
 * A link that is prefetched when someone points at it, focuses it or touches it, not when it scrolls into
 * view. For long lists of links (the component grid's cards, the menus' rows, the footer): prefetch on view
 * sent a Worker request and a page's worth of data for every one of them, 141 requests and 3.2 MB on one
 * scroll down /components, parsed while the page was scrolling. The docs sidebar does the same
 * (app/docs/layout.tsx, components/docs/sidebar-preview.tsx).
 */
export function HoverLink({ href, onPointerEnter, onFocus, onTouchStart, ...rest }: Omit<ComponentProps<typeof Link>, "href" | "prefetch"> & { href: string }) {
  const router = useRouter();
  const warm = () => {
    if (href.startsWith("/")) router.prefetch(href);
  };
  return (
    <Link
      href={href}
      prefetch={false}
      onPointerEnter={(e) => { warm(); onPointerEnter?.(e); }}
      onFocus={(e) => { warm(); onFocus?.(e); }}
      onTouchStart={(e) => { warm(); onTouchStart?.(e); }}
      {...rest}
    />
  );
}

const noSubscribe = () => () => {};
const readSaveData = () => !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

/** True when the visitor asked to save data (Save-Data / Lite mode). False on the server and while hydrating. */
export function useSaveData() {
  return useSyncExternalStore(noSubscribe, readSaveData, () => false);
}

/**
 * A Next link that prefetches as usual, except for a visitor who asked to save data: then it is prefetched
 * when pointed at, focused or touched, as HoverLink is. Next's App Router doesn't look at Save-Data itself,
 * so the navbar's pills, the logo and a guide's links prefetched every route in view on load for them too
 * (17 routes, 722 KB of route data on /docs/introduction). Everyone else keeps prefetch on view: it's what
 * makes a click on a slow link land fast.
 */
export function SaveDataLink({ href, prefetch, onPointerEnter, onFocus, onTouchStart, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const router = useRouter();
  const saveData = useSaveData();
  const warm = () => {
    if (saveData && href.startsWith("/")) router.prefetch(href);
  };
  return (
    <Link
      href={href}
      prefetch={saveData ? false : prefetch}
      onPointerEnter={(e) => { warm(); onPointerEnter?.(e); }}
      onFocus={(e) => { warm(); onFocus?.(e); }}
      onTouchStart={(e) => { warm(); onTouchStart?.(e); }}
      {...rest}
    />
  );
}

/** SaveDataLink in the shape Fumadocs asks for (app/layout.tsx, RootProvider `components.Link`): a guide's own links and Fumadocs' (the sidebar keeps its own prefetch: false). */
export function DocsLink({ href = "#", ...rest }: ComponentProps<"a"> & { prefetch?: boolean }) {
  return <SaveDataLink href={href} {...rest} />;
}
