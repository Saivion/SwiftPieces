"use client";

import { type CSSProperties, type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CSS as APP_CSS } from "./advent-app";
import { MEDIA_CSS } from "./door-media";

/**
 * The calendar's own styles, inside a shadow root. In the Duo it ran in a frame; on the page, the site's
 * classes (`.stage`, `.spa`, `.grain`, Tailwind's preflight) would leak into it, so it gets a clean page
 * of its own: the site's inherited text styles are reset (but not visibility or pointer-events, which the phone
 * uses to hide and lock its screens), and nothing it defines leaks out.
 */
export const SHADOW_CSS = `:host{display:block}
.root{all:initial;visibility:inherit;pointer-events:inherit;display:block;position:absolute;inset:0;font:16px/normal Manrope,-apple-system,system-ui,sans-serif;color:#141414;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-align:left}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;border:0 solid}
button{font:inherit;color:inherit;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
svg{display:block}
${APP_CSS}${MEDIA_CSS}`;

/** Puts a copy of `node` (a shadow page's root) on `host`, in a shadow root of its own. */
export function mirror(host: HTMLElement, node: HTMLElement | null, style: string) {
  const root = host.shadowRoot ?? host.attachShadow({ mode: "open" });
  const css = document.createElement("style");
  css.textContent = SHADOW_CSS;
  const copy = node ? (node.cloneNode(true) as HTMLElement) : null;
  if (copy) copy.style.cssText = style;
  root.replaceChildren(css, ...(copy ? [copy] : []));
}

/** Renders `children` into a shadow root on a host div; `rootRef` is the element inside that holds them. */
export function Shadow({
  children,
  style,
  rootRef,
}: {
  children: ReactNode;
  style?: CSSProperties;
  rootRef?: { current: HTMLDivElement | null };
}) {
  const host = useRef<HTMLDivElement>(null);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const h = host.current;
    if (!h) return;
    const shadow = h.shadowRoot ?? h.attachShadow({ mode: "open" });
    const css = document.createElement("style");
    css.textContent = SHADOW_CSS;
    const div = document.createElement("div");
    div.className = "root";
    shadow.replaceChildren(css, div);
    if (rootRef) rootRef.current = div;
    setRoot(div);
    return () => {
      if (rootRef?.current === div) rootRef.current = null;
    };
  }, [rootRef]);
  return (
    <div ref={host} style={style}>
      {root ? createPortal(children, root) : null}
    </div>
  );
}
