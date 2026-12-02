"use client";
// What every Create tool shares (Screenshot Studio first; Shader Lab, App Icon Studio and Motion Lab
// next): the window's frame, a settings panel docked on the left and the work on the right with
// its bars floating over the top edge, the bars' own look, and who the visitor is (free to try,
// or unlocked by Pro, the tool's add-on or the Creative Suite). A new tool brings its panel, its
// canvas and its export; the frame, the bars and the plan come from here.
import { useEffect, useState, type ReactNode } from "react";
import { useProSession, useToolSession, type ProSession, type ToolId } from "@/lib/pro-bridge";
import { cn } from "@/lib/cn";
import { toolGrid, toolPanel, toolStage } from "./tool-ui";

export { bar, innerSeg, segBar, toolGrid, toolPanel, toolStage } from "./tool-ui";


/** The frame: the work (with its bars) and the panel. */
export function ToolFrame({ stage, panel, panelLabel, children, busy }: { stage: ReactNode; panel: ReactNode; panelLabel: string; children?: ReactNode; busy?: boolean }) {
  return (
    <div aria-busy={busy || undefined} className={toolGrid}>
      <div className={toolStage}>{stage}</div>
      <aside aria-label={panelLabel} className={cn(toolPanel, "max-lg:overflow-y-auto max-lg:overscroll-contain lg:overflow-hidden")}>{panel}</aside>
      {children}
    </div>
  );
}

/**
 * The visitor's tier in a tool: "pro" with Pro, the Creative Suite or the tool's add-on, and whether
 * that is Pro itself (the header's badge says which). `known` turns true once the Pro site has
 * answered (or stopped answering): until then nothing tier-specific is drawn, so no badge shows in
 * one place and then jumps to another. In development, `?plan=pro`, `?plan=addon` or `?plan=free`
 * stands in for the Pro site's answer.
 */
export function useToolPlan(tool: ToolId): { session: ProSession; ownsPro: boolean; known: boolean } {
  const session = useToolSession(tool);
  const plan = useProSession();
  const [forced, setForced] = useState<"pro" | "addon" | "free" | null>(null);
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      const v = new URLSearchParams(location.search).get("plan");
      if (v === "pro" || v === "addon" || v === "free") setForced(v);
    }
    // A slow Pro site never holds the tool back for long: past this, it opens as Free.
    const t = window.setTimeout(() => setGaveUp(true), 2500);
    return () => window.clearTimeout(t);
  }, []);
  if (forced) return { session: forced === "free" ? "free" : "pro", ownsPro: forced === "pro", known: true };
  const known = gaveUp || (session !== "checking" && plan !== "checking");
  return { session, ownsPro: plan === "pro", known };
}
