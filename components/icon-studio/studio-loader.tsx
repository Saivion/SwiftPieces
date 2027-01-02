"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { proSession } from "@/lib/pro-bridge";

/**
 * The studio runs in the browser only (it draws with WebGL and reads this browser's saved icon), so
 * it loads as its own chunk. Until it has drawn, the server-rendered shell (studio-shell.tsx) holds
 * the same frame, so nothing jumps and crawlers read what the studio does.
 */
const IconStudio = dynamic(() => import("./studio"), { ssr: false });

export function IconStudioLoader({ children }: { children: ReactNode }) {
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
        <IconStudio onReady={onReady} />
      </div>
    </>
  );
}
