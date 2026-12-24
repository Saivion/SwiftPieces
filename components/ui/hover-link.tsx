"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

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
