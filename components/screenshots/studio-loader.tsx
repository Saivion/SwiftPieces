"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { proSession } from "@/lib/pro-bridge";
import type { StoreRef } from "@/lib/screenshots/templates";

/**
 * The studio runs in the browser only (it draws on canvases and reads this browser's saved set), so
 * it loads as its own chunk. Until it has drawn, the server-rendered shell (studio-shell.tsx) holds
 * the same frame, so nothing jumps and crawlers read what the studio does.
 */
const ScreenshotStudio = dynamic(() => import("./studio"), { ssr: false });

export function ScreenshotStudioLoader({ children, refs }: { children: ReactNode; refs: Record<string, StoreRef> }) {
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  // The visitor's plan, asked now, while the studio's chunk downloads: the studio waits for the
  // answer before it opens (useToolPlan), and asking from here lets the two load side by side.
  useEffect(() => {
    void proSession();
  }, []);
  return (
    <>
      {ready ? null : children}
      <div hidden={!ready} className="h-full">
        <ScreenshotStudio onReady={onReady} refs={refs} />
      </div>
    </>
  );
}
