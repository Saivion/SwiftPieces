"use client";

// The root layout is gone when this renders (it replaces it), so it brings the site's stylesheet itself.
import "./globals.css";
import { useEffect, useState } from "react";
import { captureException } from "@/lib/analytics";
import { Arrow, Button } from "@/components/ui/button";

/**
 * A page's code failed to download: Turbopack names the error ChunkLoadError; the other wordings are
 * browsers' own for a failed `import()`. Turbopack keeps the failed download as the chunk's answer, so
 * Try again (`reset`) can never fix it, only a fresh page load can.
 */
function isChunkFailure(error: Error | undefined): boolean {
  if (!error) return false;
  return error.name === "ChunkLoadError" || /Failed to load chunk|Loading (CSS )?chunk|dynamically imported module|Importing a module script failed/i.test(error.message ?? "");
}

/** When the page last reloaded itself for a chunk that failed while online, so a broken deploy can't loop. */
const RELOADED_KEY = "sp-chunk-reload";
const RELOAD_GUARD_MS = 15_000;

/**
 * The last-resort error page, shown when the root layout itself fails. It used to render Next's built-in
 * error screen, white and styled inline; this is the site's own ground and type instead (Graphite), with
 * the same way out: try again. next-themes is not running here, so the remembered light/dark choice is
 * read back by hand.
 */
export default function GlobalError({
  error,
  reset,
}: Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>) {
  const chunk = isChunkFailure(error);
  // Going offline and then clicking a link landed here: the next page's code couldn't download. Read once,
  // on the client (this page is never server-rendered for a chunk failure).
  const [offline] = useState(() => chunk && typeof navigator !== "undefined" && navigator.onLine === false);

  useEffect(() => {
    // A dropped connection is not a bug worth a report; a chunk that fails online (a stale deploy) is.
    if (!(chunk && navigator.onLine === false)) captureException(error);
  }, [error, chunk]);

  useEffect(() => {
    if (!chunk) return;
    // The address already shows the page that was clicked, so a fresh load opens it.
    const reload = () => {
      try {
        sessionStorage.setItem(RELOADED_KEY, String(Date.now()));
      } catch {
        // Storage blocked: reload anyway.
      }
      window.location.reload();
    };
    if (navigator.onLine === false) {
      // Wait calmly and open the page by itself the moment the connection comes back.
      window.addEventListener("online", reload);
      return () => window.removeEventListener("online", reload);
    }
    // Online but the code still failed (a deploy replaced it, or the connection blinked): one fresh
    // load fixes it. Not twice in a row, so a deploy that is really broken shows this page instead of looping.
    let last = 0;
    try {
      last = Number(sessionStorage.getItem(RELOADED_KEY)) || 0;
    } catch {
      // Storage blocked: treat as never reloaded.
    }
    if (Date.now() - last > RELOAD_GUARD_MS) reload();
  }, [chunk]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("theme");
      const light = saved === "light" || (saved !== "dark" && matchMedia("(prefers-color-scheme: light)").matches);
      document.documentElement.classList.toggle("light", light);
    } catch {
      // Storage blocked: stay on the dark ground.
    }
  }, []);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col justify-center antialiased">
        <main className="mx-auto w-full max-w-[var(--container)] px-5 py-24 sm:px-8 lg:px-12">
          <h1 className="max-w-[760px] text-[36px] leading-none font-normal tracking-[-0.04em] text-balance sm:text-[48px] lg:text-[58px] lg:tracking-[-0.045em]">{offline ? "You’re offline." : "Something went wrong."}</h1>
          <p className="mt-[26px] max-w-[480px] text-[16.5px] leading-[27px] text-pretty text-muted sm:text-[18px] sm:leading-[30px]">
            {offline
              ? "This page needs a connection to open. It will load by itself as soon as you’re back online."
              : "The page hit an error it could not recover from. Try again, or start over from the home page."}
          </p>
          <div className="mt-[38px] flex flex-wrap items-center gap-2.5">
            {/* A failed chunk stays failed until the page loads afresh, so Try again reloads for that one. */}
            <Button onClick={chunk ? () => window.location.reload() : reset}>Try again</Button>
            {/* A full page load, not a client navigation: the app that failed is the one that would route it. */}
            <a href="/" className="btn-glass group inline-flex h-11 items-center gap-2 rounded-[18px] px-5 text-[14.5px] font-medium">Home <Arrow /></a>
          </div>
        </main>
      </body>
    </html>
  );
}
