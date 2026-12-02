"use client";
// Save, beside Export: keeps the set in the account (lib/screenshots/cloud.ts) so it opens again
// from the account's Saved, on any device. Saving is explicit; the browser still keeps the working
// set as you go. A link from Saved (`#saved=<id>`) opens that set here.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { proOrigin, proSignInUrl, type ProSession } from "@/lib/pro-bridge";
import { errorMessage, isSignedOutError, loadLink, openFromAccount, saveToAccount, snapshotOf, storeLink, type SavedLink } from "@/lib/screenshots/cloud";
import type { Project } from "@/lib/screenshots/model";
import { cn } from "@/lib/cn";
import { focus } from "./controls";
import type { Studio } from "./use-studio";

type Pop = { kind: "saved" | "opened" | "error" | "signin"; text?: string } | null;

const shotIds = (json: string): Set<string> => {
  try {
    return new Set((JSON.parse(json) as Project).shots.map((s) => s.id));
  } catch {
    return new Set();
  }
};

const BookmarkIcon = ({ done }: { done: boolean }) => (
  <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
    {done ? <path d="m9 10 2 2 4-4" /> : null}
  </svg>
);

export function SaveButton({ studio, session }: { studio: Studio; session: ProSession }) {
  const [link, setLink] = useState<SavedLink | null>(null);
  const [busy, setBusy] = useState<"saving" | "opening" | null>(null);
  const [pop, setPop] = useState<Pop>(null);
  const wrap = useRef<HTMLSpanElement>(null);
  const { project, loaded, load, setSelected, setLocale, device, imageFor, pictureFor, images } = studio;
  // The images loaded so far, read while a save waits for the rest (so its stills aren't drawn empty).
  const imagesRef = useRef(images);
  imagesRef.current = images;

  useEffect(() => setLink(loadLink()), []);

  // Start over makes a new set: the next Save keeps it as a new item.
  const firstFresh = useRef(studio.fresh);
  useEffect(() => {
    if (studio.fresh === firstFresh.current) return;
    firstFresh.current = studio.fresh;
    storeLink(null);
    setLink(null);
  }, [studio.fresh]);

  // The set on screen is the saved one while it still has a shot of it.
  const linked = useMemo(() => {
    if (!link) return null;
    const ids = shotIds(link.snapshot);
    return project.shots.some((s) => ids.has(s.id)) ? link : null;
  }, [link, project.shots]);
  const clean = !!linked && linked.snapshot === snapshotOf(project);

  const save = useCallback(async (asNew = false) => {
    if (busy) return;
    if (session === "signed-out") return setPop({ kind: "signin" });
    setBusy("saving");
    setPop(null);
    try {
      const named = project.shots.flatMap((s) => [...Object.values(s.image), ...(s.overlays ?? []).map((o) => o.image)]).filter((id): id is string => !!id);
      for (let waited = 0; waited < 4000 && !named.every((id) => imagesRef.current.has(id)); waited += 100) await new Promise((r) => setTimeout(r, 100));
      const id = await saveToAccount(project, { id: asNew ? undefined : linked?.id, device, image: imageFor, picture: pictureFor });
      const next = { id, at: Date.now(), snapshot: snapshotOf(project) };
      storeLink(next);
      setLink(next);
      setPop({ kind: "saved" });
    } catch (e) {
      setPop(isSignedOutError(e) ? { kind: "signin" } : { kind: "error", text: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  }, [busy, session, project, linked, device, imageFor, pictureFor]);

  // ⌘S saves, here as in any editor.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save]);

  // Opened from the account's Saved: `#saved=<id>`, once the studio has loaded this browser's set.
  useEffect(() => {
    if (!loaded) return;
    const id = /^#saved=(sv_[a-z0-9]{8,32})$/.exec(window.location.hash)?.[1];
    if (!id) return;
    history.replaceState(null, "", window.location.pathname + window.location.search);
    setBusy("opening");
    openFromAccount(id)
      .then((p) => {
        load(p);
        setSelected(p.shots[0].id);
        setLocale(p.locales[0]);
        const next = { id, at: Date.now(), snapshot: snapshotOf(p) };
        storeLink(next);
        setLink(next);
        setPop({ kind: "opened", text: p.name });
      })
      .catch((e) => setPop(isSignedOutError(e) ? { kind: "signin", text: id } : { kind: "error", text: errorMessage(e) }))
      .finally(() => setBusy(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  // A confirmation leaves on its own; anything that needs reading stays until dismissed.
  useEffect(() => {
    if (pop?.kind !== "saved" && pop?.kind !== "opened") return;
    const t = window.setTimeout(() => setPop(null), 5000);
    return () => window.clearTimeout(t);
  }, [pop]);
  useEffect(() => {
    if (!pop) return;
    const away = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setPop(null);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setPop(null);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [pop]);

  const label = busy === "saving" ? "Saving…" : busy === "opening" ? "Opening…" : clean ? "Saved" : "Save";
  const savedUrl = `${proOrigin}/account#saved`;
  const back = typeof window === "undefined" ? "" : window.location.href;

  return (
    <span ref={wrap} className="relative">
      <button
        type="button"
        onClick={() => void save()}
        disabled={!!busy}
        title={clean ? "Saved to your account" : "Save to your account (⌘S)"}
        className={cn("inline-flex h-9 items-center gap-1.5 rounded-[15px] px-3.5 text-[13.5px] font-semibold text-foreground ring-1 ring-[var(--line-strong)] transition-colors hover:bg-surface disabled:cursor-default disabled:opacity-70", focus)}
      >
        <BookmarkIcon done={clean} />
        <span className="max-sm:hidden @max-[1180px]:hidden">{label}</span>
      </button>
      {pop ? (
        <span role="status" className="absolute top-[50px] right-0 z-30 block w-[280px] rounded-[18px] bg-surface-2 p-3.5 text-left shadow-[0_1px_2px_rgb(0_0_0/0.06),0_18px_40px_-16px_rgb(0_0_0/0.3)] ring-1 ring-[var(--line)] max-sm:-right-12">
          {pop.kind === "saved" || pop.kind === "opened" ? (
            <>
              <span className="block text-[13.5px] font-medium text-foreground">{pop.kind === "saved" ? "Saved to your account" : `Opened “${pop.text}”`}</span>
              <span className="mt-0.5 block text-[12.5px] leading-[18px] text-muted">
                {pop.kind === "saved" ? savedLine(project.shots.length) : "From your account's Saved. Save keeps your changes there; Undo brings back what was here before."}
              </span>
              <span className="mt-2.5 flex items-center justify-between text-[12.5px]">
                {pop.kind === "saved" ? (
                  <button type="button" onClick={() => void save(true)} className="cursor-pointer text-muted hover:text-foreground">Save a copy</button>
                ) : <span className="text-subtle">Just now</span>}
                <a href={savedUrl} className="font-semibold text-foreground hover:underline">View in Saved ↗</a>
              </span>
            </>
          ) : pop.kind === "signin" ? (
            <>
              <span className="block text-[13.5px] font-medium text-foreground">{pop.text ? "Sign in to open this set" : "Sign in to save"}</span>
              <span className="mt-0.5 block text-[12.5px] leading-[18px] text-muted">Your SwiftPieces account keeps your sets, so they open again on any device. Free accounts keep 5; Pro keeps 100.</span>
              <a href={proSignInUrl(pop.text ? `${back.split("#")[0]}#saved=${pop.text}` : back)} className="mt-3 inline-flex h-8 items-center rounded-[13.5px] bg-foreground px-3 text-[12.5px] font-semibold text-background">Sign in</a>
            </>
          ) : (
            <>
              <span className="block text-[13.5px] font-medium text-foreground">Not saved</span>
              <span className="mt-0.5 block text-[12.5px] leading-[18px] text-muted">{pop.text}</span>
              {pop.text?.includes("Delete one") ? <a href={savedUrl} className="mt-2.5 inline-block text-[12.5px] font-semibold text-foreground hover:underline">Open Saved ↗</a> : null}
            </>
          )}
        </span>
      ) : null}
    </span>
  );
}

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

/** The saved note: "All eight shots, right where you left them. Open them on any device." */
function savedLine(n: number): string {
  if (n === 1) return "Your shot, right where you left it. Open it on any device.";
  return `All ${WORDS[n] ?? n} shots, right where you left them. Open them on any device.`;
}
