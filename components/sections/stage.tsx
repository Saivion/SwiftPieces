"use client";
import { useRef, type CSSProperties, type Ref, type PointerEvent, type ReactNode } from "react";
import { HoverLink } from "@/components/ui/hover-link";
import { cn } from "@/lib/cn";

/**
 * The landing's feature visuals stand on this: a Graphite panel (the inner surface of a tray; the
 * tray itself comes from FeatureRow / FeatureCard). `children` are clipped by the panel (a phone
 * rising out of its bottom edge); `overlay` sits above them, also inside the panel, for floating cards.
 *
 * The pointer tilts the scene a little: the stage moves its `Parallax` layers, each at its own depth.
 * Touch, and Reduce Motion, keep everything still.
 */
export function Stage({ children, overlay, className }: { children?: ReactNode; overlay?: ReactNode; className?: string }) {
  return (
    <Tilt className={cn("panel", className)}>
      <div className="absolute inset-0 overflow-hidden">{children}</div>
      {overlay}
    </Tilt>
  );
}

/**
 * Tracks the pointer over its area and moves the `Parallax` layers inside it (place, below). A stage
 * is one; a visual with a card outside its stage (the agent row's chat) wraps both in one.
 * With `href` it is the link itself, so a whole landing card (tray, well and words) can track the pointer.
 */
export function Tilt({ children, className, href }: { children: ReactNode; className?: string; href?: string }) {
  const root = useRef<HTMLElement>(null);
  const frame = useRef(0);

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = root.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 2 - 1;
    const y = ((e.clientY - r.top) / r.height) * 2 - 1;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => place(el, x, y));
  };
  const onLeave = () => {
    cancelAnimationFrame(frame.current);
    if (root.current) place(root.current, 0, 0);
  };

  const props = { "data-tilt": "", onPointerMove: onMove, onPointerLeave: onLeave, className };
  if (href?.startsWith("http")) return <a ref={root as Ref<HTMLAnchorElement>} href={href} {...props}>{children}</a>;
  if (href) return <HoverLink ref={root as Ref<HTMLAnchorElement>} href={href} {...props}>{children}</HoverLink>;
  return <div ref={root as Ref<HTMLDivElement>} {...props}>{children}</div>;
}

/**
 * Moves each `Parallax` layer inside a stage to the pointer, by writing its own `translate`. The stage
 * used to write --px/--py on itself for the layers to read, but an inherited custom property that
 * changes restyles everything under it on every pointer move: over the hero glass wall, some forty
 * live previews (2026-12-26, the wall lagged with the mouse on it).
 */
function place(stage: HTMLElement, x: number, y: number) {
  stage.querySelectorAll<HTMLElement>("[data-parallax]").forEach((layer) => {
    // A stage inside this one moves its own layers, as the nearer --px/--py used to win.
    if (layer.closest("[data-tilt]") !== stage) return;
    const depth = Number(layer.dataset.parallax);
    layer.style.translate = `${(x * depth).toFixed(2)}px ${(y * depth).toFixed(2)}px`;
  });
}

/** A layer that moves with the pointer: `depth` in px at the stage's edge (negative moves against it). */
export function Parallax({ depth, children, className, style }: { depth: number; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div
      data-parallax={depth}
      className={cn("transition-transform duration-500 ease-out motion-reduce:transition-none", className)}
      style={style}
    >
      {children}
    </div>
  );
}
