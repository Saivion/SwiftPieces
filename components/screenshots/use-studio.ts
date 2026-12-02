"use client";
// The studio's state: the project with undo and redo, what is selected and shown, and the loaded
// screenshots. Every edit saves to this browser (lib/screenshots/store.ts).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MAX_SHOTS, copyOf, hasHighlight, markLastWord, isSample, newId, orientationOf, sampleProject, blankProject, type Copy, type DeviceClass, type LayoutId, type Orientation, type Project, type Shot, type Style } from "@/lib/screenshots/model";
import { deleteImage, getImage, imageKeys, loadProject, putImage, saveProject } from "@/lib/screenshots/store";
import { isStoreScreen, loadStoreScreen } from "@/lib/screenshots/screens";
import type { Drawable, Hit } from "@/lib/screenshots/render";

export type View = "canvas" | "templates" | "store";

export function useStudio() {
  const [project, setProject] = useState<Project>(() => sampleProject());
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<string>("s1");
  /** The piece in hand on the canvas (a badge, the words, the device, a pop-out), so the panel can open on it. */
  const [piece, setPiece] = useState<{ shot: string; key: string } | null>(null);
  /** Where each shot's pieces were last drawn on the canvas (canvas pixels, the canvas's size, and how many make a CSS pixel), so the panel can line them up. */
  const [hits, setHits] = useState<Record<string, ShotHits>>({});
  const noteHits = useCallback((id: string, list: Hit[], k: number, w: number, h: number) => {
    const sig = JSON.stringify(list.map((x) => [x.key, Math.round(x.cx), Math.round(x.cy), Math.round(x.w), Math.round(x.h), Math.round(x.rotate * 10), x.text?.align])) + k + w + h;
    setHits((m) => (m[id]?.sig === sig ? m : { ...m, [id]: { list, k, w, h, sig } }));
  }, []);
  const [device, setDevice] = useState<DeviceClass>("iphone");
  const [locale, setLocale] = useState("en-US");
  const [view, setView] = useState<View>("canvas");
  const [images, setImages] = useState<Map<string, Drawable>>(() => new Map());
  const past = useRef<Project[]>([]);
  const future = useRef<Project[]>([]);
  const [, bump] = useState(0);
  /** Counts the times the set was replaced by a new one (Start over), for Save (save-button.tsx). A template restyles the same set. */
  const [fresh, setFresh] = useState(0);
  const lastKey = useRef<string | null>(null);
  const lastAt = useRef(0);

  // This browser's project, once mounted.
  useEffect(() => {
    const p = loadProject();
    setProject(p);
    setSelected(p.shots[0].id);
    setLocale(p.locales[0]);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) saveProject(project);
  }, [project, loaded]);

  // Load every screenshot the project names; drop stored ones nothing names any more.
  useEffect(() => {
    if (!loaded) return;
    let live = true;
    const wanted = new Set<string>();
    for (const s of project.shots) {
      for (const id of Object.values(s.image)) if (id) wanted.add(id);
      for (const o of s.overlays ?? []) if (o.image) wanted.add(o.image);
    }
    for (const id of wanted) {
      if (images.has(id)) continue;
      void (async () => {
        if (isStoreScreen(id)) {
          const c = await loadStoreScreen(id);
          if (c && live) setImages((m) => new Map(m).set(id, c));
          return;
        }
        const src = isSample(id) ? id : await getImage(id).then((b) => (b ? URL.createObjectURL(b) : null));
        if (!src || !live) return;
        const img = new Image();
        img.decoding = "async";
        img.onload = () => live && setImages((m) => new Map(m).set(id, img));
        img.src = src;
      })();
    }
    return () => {
      live = false;
    };
  }, [project.shots, loaded, images]);

  /** An edit. Edits sharing a `key` within a moment (typing in one field) fold into one undo step. */
  const edit = useCallback((fn: (p: Project) => Project, key?: string) => {
    setProject((p) => {
      const next = fn(p);
      if (next === p) return p;
      const now = Date.now();
      // One drag on the canvas is one step however long it is held.
      if (!key || key !== lastKey.current || (now - lastAt.current > 1200 && !key.startsWith("drag:"))) {
        past.current.push(p);
        if (past.current.length > 80) past.current.shift();
      }
      lastKey.current = key ?? null;
      lastAt.current = now;
      future.current = [];
      return next;
    });
    bump((n) => n + 1);
  }, []);

  const undo = useCallback(() => {
    setProject((p) => {
      const prev = past.current.pop();
      if (!prev) return p;
      future.current.push(p);
      return prev;
    });
    lastKey.current = null;
    bump((n) => n + 1);
  }, []);
  const redo = useCallback(() => {
    setProject((p) => {
      const next = future.current.pop();
      if (!next) return p;
      past.current.push(p);
      return next;
    });
    lastKey.current = null;
    bump((n) => n + 1);
  }, []);

  // Keep the selection and language on something that exists (after undo, delete, a removed language).
  useEffect(() => {
    if (!project.shots.some((s) => s.id === selected)) setSelected(project.shots[0].id);
    if (!project.locales.includes(locale)) setLocale(project.locales[0]);
  }, [project, selected, locale]);

  const shot = project.shots.find((s) => s.id === selected) ?? project.shots[0];
  const index = project.shots.indexOf(shot);

  const actions = useMemo(() => {
    /** Picking a highlight on a set with no *starred* words marks each headline's last word, so the pick shows. */
    const setStyle = (patch: Partial<Style>, key?: string) =>
      edit((p) => {
        const next = { ...p, style: { ...p.style, ...patch } };
        const titles = Object.values(p.copy).flatMap((c) => Object.values(c).map((x) => x.title ?? ""));
        if (!patch.emphasis || titles.some(hasHighlight)) return next;
        const copy = Object.fromEntries(Object.entries(p.copy).map(([loc, c]) => [loc, Object.fromEntries(Object.entries(c).map(([id, x]) => [id, { ...x, title: markLastWord(x.title ?? "") }]))]));
        return { ...next, copy };
      }, key);
    const setShot = (id: string, patch: Partial<Shot>, key?: string) => edit((p) => ({ ...p, shots: p.shots.map((s) => (s.id === id ? { ...s, ...patch } : s)) }), key);
    /** One accent for every piece in the set: the set's default, each piece's own dropped. Unset: the brand ramp. */
    const setPiecesAccent = (color: string | undefined) =>
      edit((p) => ({
        ...p,
        style: { ...p.style, pieces: color },
        shots: p.shots.map((s) => (s.overlays?.some((o) => o.accent) ? { ...s, overlays: s.overlays.map(({ accent: _, ...o }) => o) } : s)),
      }));
    const setCopy = (id: string, loc: string, patch: Partial<Copy>) =>
      edit((p) => ({ ...p, copy: { ...p.copy, [loc]: { ...p.copy[loc], [id]: { ...copyOf(p, id, loc), ...patch } } } }), `copy:${id}:${loc}:${Object.keys(patch)[0]}`);
    const rename = (name: string) => edit((p) => ({ ...p, name }), "name");
    /** Turns the whole set. Going landscape moves words-over-device shots to words beside it, the layout landscape sets lead with; going back undoes that. */
    const setOrientation = (o: Orientation) =>
      edit((p) => {
        if (orientationOf(p) === o) return p;
        const shots = p.shots.map((s) => (o === "landscape" && (s.layout === "top" || s.layout === "bottom") ? { ...s, layout: "side" as const } : o === "portrait" && s.layout === "side" ? { ...s, layout: "top" as const } : s));
        return { ...p, orientation: o === "portrait" ? undefined : o, shots };
      });
    const addShot = (after?: string, image?: Partial<Record<DeviceClass, string>>, layout?: LayoutId) => {
      const id = newId();
      edit((p) => {
        if (p.shots.length >= MAX_SHOTS) return p;
        const at = after ? p.shots.findIndex((s) => s.id === after) + 1 : p.shots.length;
        const prev = p.shots[Math.max(0, at - 1)];
        const next: Shot = { id, layout: layout ?? (orientationOf(p) === "landscape" ? "side" : prev?.layout === "top" ? "bottom" : "top"), image: image ?? {} };
        const shots = [...p.shots.slice(0, at), next, ...p.shots.slice(at)];
        const src = p.locales[0];
        return { ...p, shots, copy: { ...p.copy, [src]: { ...p.copy[src], [id]: { title: "Say what\nthis screen *does*", subtitle: "One line that adds to it." } } } };
      });
      setSelected(id);
      return id;
    };
    const duplicate = (id: string) => {
      const copyId = newId();
      edit((p) => {
        if (p.shots.length >= MAX_SHOTS) return p;
        const at = p.shots.findIndex((s) => s.id === id);
        if (at < 0) return p;
        const shots = [...p.shots.slice(0, at + 1), { ...p.shots[at], id: copyId }, ...p.shots.slice(at + 1)];
        const copy = Object.fromEntries(Object.entries(p.copy).map(([loc, words]) => [loc, words[id] ? { ...words, [copyId]: { ...words[id] } } : words]));
        return { ...p, shots, copy };
      });
      setSelected(copyId);
    };
    const remove = (id: string) =>
      edit((p) => {
        if (p.shots.length <= 1) return p;
        return { ...p, shots: p.shots.filter((s) => s.id !== id) };
      });
    const move = (id: string, to: number) =>
      edit((p) => {
        const from = p.shots.findIndex((s) => s.id === id);
        const at = Math.max(0, Math.min(p.shots.length - 1, to));
        if (from < 0 || from === at) return p;
        const shots = [...p.shots];
        const [s] = shots.splice(from, 1);
        shots.splice(at, 0, s);
        return { ...p, shots };
      });
    /** Stores a dropped or picked file and sets it as a shot's screenshot for a device class. */
    const setImage = async (id: string, file: Blob, cls: DeviceClass) => {
      const imageId = newId();
      await putImage(imageId, file);
      edit((p) => ({ ...p, shots: p.shots.map((s) => (s.id === id ? { ...s, image: { ...s.image, [cls]: imageId } } : s)) }));
    };
    /** Stores a file as a picture overlay's image. */
    const setPicture = async (shotId: string, overlayId: string, file: Blob) => {
      const imageId = newId();
      await putImage(imageId, file);
      edit((p) => ({ ...p, shots: p.shots.map((s) => (s.id === shotId ? { ...s, overlays: s.overlays?.map((o) => (o.id === overlayId ? { ...o, image: imageId } : o)) } : s)) }));
    };
    const addLocale = (code: string) => edit((p) => (p.locales.includes(code) ? p : { ...p, locales: [...p.locales, code], copy: { ...p.copy, [code]: {} } }));
    const removeLocale = (code: string) =>
      edit((p) => {
        if (p.locales[0] === code || !p.locales.includes(code)) return p;
        const { [code]: _gone, ...copy } = p.copy;
        return { ...p, locales: p.locales.filter((l) => l !== code), copy };
      });
    /** Starts a new set: blank, or the sample. The one on screen stays one Undo away. */
    const reset = (kind: "blank" | "sample" = "sample") => {
      const p = kind === "blank" ? blankProject() : sampleProject();
      setFresh((n) => n + 1);
      edit(() => p);
      setSelected(p.shots[0].id);
      setLocale(p.locales[0]);
      setPiece(null);
      setView("canvas");
    };
    /** Replaces the set. `fresh`: a new set, not the same one changed, so Save makes a new item. */
    const load = (p: Project, opts?: { fresh?: boolean }) => {
      if (opts?.fresh) setFresh((n) => n + 1);
      edit(() => p);
    };
    return { setStyle, setShot, setPiecesAccent, setCopy, rename, setOrientation, addShot, duplicate, remove, move, setImage, setPicture, addLocale, removeLocale, reset, load };
  }, [edit]);

  // Stored screenshots nothing names any more (and no undo step can bring back) are dropped on load.
  useEffect(() => {
    if (!loaded) return;
    void imageKeys().then((keys) => {
      const used = new Set(loadProject().shots.flatMap((s) => [...Object.values(s.image), ...(s.overlays ?? []).map((o) => o.image)]));
      for (const k of keys) if (!used.has(k)) void deleteImage(k);
    });
    // Once, on load: later edits may be undone, so their images stay until the next visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  /** The screenshot a shot shows on a device class: its own, else the other class's. */
  const imageFor = useCallback(
    (i: number, cls: DeviceClass): Drawable | null => {
      const s = project.shots[i];
      if (!s) return null;
      const id = s.image[cls] ?? s.image[cls === "ipad" ? "iphone" : "ipad"];
      return (id && images.get(id)) || null;
    },
    [project.shots, images],
  );

  const pictureFor = useCallback((id: string): Drawable | null => images.get(id) ?? null, [images]);

  return {
    project, loaded, fresh, shot, index, selected, setSelected, piece, setPiece, hits, noteHits, device, setDevice, locale, setLocale, view, setView, images, imageFor, pictureFor,
    canUndo: past.current.length > 0, canRedo: future.current.length > 0, undo, redo, ...actions,
  };
}

export type Studio = ReturnType<typeof useStudio>;
export type ShotHits = { list: Hit[]; k: number; w: number; h: number; sig: string };
