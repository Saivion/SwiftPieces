"use client";
// The studio's state: a recipe (the mark, one style, one colour and three small adjustments) with undo
// and redo, and the step and appearance on screen. The icon itself is always built from the recipe
// (lib/icon-studio/styles.ts), never edited by hand. Every change saves to this browser.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { loadFace } from "@/lib/screenshots/render";
import { imagesChanged } from "@/lib/icon-studio/glass/renderer";
import type { Drawable } from "@/lib/icon-studio/glass/raster";
import { markOf } from "@/lib/icon-studio/library";
import { assetsOf, newId, type IconDoc, type MarkSource, type Rendition } from "@/lib/icon-studio/model";
import { artKeys, deleteArt, getArt, loadDoc, putArt, saveDoc } from "@/lib/icon-studio/store";
import { DEFAULT_RECIPE, buildIcon, cleanRecipe, type Recipe, type StyleId, type Tune } from "@/lib/icon-studio/styles";

export type Step = "mark" | "style" | "export";
export type View = "icon" | "home";

type Work = { name: string; recipe: Recipe; preview: IconDoc["preview"] };
const START: Work = { name: "My App", recipe: DEFAULT_RECIPE, preview: { tint: "#3d8bff", wallpaper: "dusk", os: 26 } };

/** The working state behind a stored icon. One made before recipes keeps its mark and takes the first style. */
const workOf = (doc: IconDoc): Work => ({ name: doc.name, recipe: cleanRecipe(doc.recipe, doc.groups.length ? markOf(doc) : undefined), preview: { ...doc.preview, os: 26 } });

/** Whether a picture has see-through corners: one that doesn't is a full square, so it keeps its own colours. */
async function hasClearEdges(file: Blob): Promise<boolean> {
  if (file.type === "image/jpeg") return false;
  try {
    const bmp = await createImageBitmap(file);
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(bmp, 0, 0, 32, 32);
    const d = ctx.getImageData(0, 0, 32, 32).data;
    return [0, 31, 32 * 31, 32 * 32 - 1].some((i) => d[i * 4 + 3] < 24);
  } catch {
    // An SVG a browser won't rasterise this way is nearly always a shape on nothing.
    return file.type === "image/svg+xml";
  }
}

export function useIconStudio() {
  const [work, setWorkState] = useState<Work>(START);
  // The state is also held in a ref, so undo's history is never touched from inside a state updater (React may run those twice).
  const now = useRef<Work>(START);
  const setWork = useCallback((w: Work) => {
    now.current = w;
    setWorkState(w);
  }, []);
  const [loaded, setLoaded] = useState(false);
  const [step, setStep] = useState<Step>("mark");
  const [view, setView] = useState<View>("icon");
  const [rendition, setRendition] = useState<Rendition>("default");
  const [images, setImages] = useState<Map<string, Drawable>>(() => new Map());
  /** Counts anything that makes cached drawings stale (a face or a picture arriving). */
  const [stamp, setStamp] = useState(0);
  const past = useRef<Work[]>([]);
  const future = useRef<Work[]>([]);
  const [fresh, setFresh] = useState(0);
  const lastKey = useRef<string | null>(null);
  const lastAt = useRef(0);

  const doc = useMemo(() => buildIcon(work.name, work.recipe, work.preview), [work]);

  useEffect(() => {
    setWork(workOf(loadDoc()));
    setLoaded(true);
  }, [setWork]);
  useEffect(() => {
    if (loaded) saveDoc(doc);
  }, [doc, loaded]);

  // Load the upload the icon names, and the face its letters are set in.
  useEffect(() => {
    if (!loaded) return;
    let live = true;
    for (const id of assetsOf(doc)) {
      if (images.has(id)) continue;
      void getArt(id).then((blob) => {
        if (!blob || !live) return;
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          if (!live) return;
          imagesChanged();
          setImages((m) => new Map(m).set(id, img));
        };
        img.src = URL.createObjectURL(blob);
      });
    }
    return () => {
      live = false;
    };
  }, [doc, loaded, images]);

  const mark = work.recipe.mark;
  const face = mark.kind === "monogram" ? `${mark.font}|${mark.weight}` : "";
  useEffect(() => {
    if (!face || typeof document === "undefined" || !document.fonts) return;
    let live = true;
    const [id, weight] = face.split("|");
    void loadFace(id)
      .then(() => document.fonts.load(`${weight} 40px "Manrope"`).catch(() => undefined))
      .then(() => document.fonts.ready)
      .then(() => {
        if (!live) return;
        imagesChanged();
        setStamp((n) => n + 1);
      });
    return () => {
      live = false;
    };
  }, [face]);

  /** A change. Changes sharing a `key` within a moment (one slider, typing a name) fold into one undo step. */
  const edit = useCallback((fn: (w: Work) => Work, key?: string) => {
    const w = now.current;
    const next = fn(w);
    if (next === w) return;
    const at = Date.now();
    if (!key || key !== lastKey.current || at - lastAt.current > 1200) {
      past.current.push(w);
      if (past.current.length > 80) past.current.shift();
    }
    lastKey.current = key ?? null;
    lastAt.current = at;
    future.current = [];
    setWork(next);
  }, [setWork]);
  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(now.current);
    lastKey.current = null;
    setWork(prev);
  }, [setWork]);
  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(now.current);
    lastKey.current = null;
    setWork(next);
  }, [setWork]);

  const actions = useMemo(() => {
    const recipe = (patch: Partial<Recipe>, key?: string) => edit((w) => ({ ...w, recipe: { ...w.recipe, ...patch } }), key);
    const rename = (name: string) => edit((w) => ({ ...w, name }), "name");
    const setMark = (source: MarkSource, key?: string) => recipe({ mark: source, keepColours: false }, key);
    /** Your own art becomes the mark. Art with no clear background keeps its own colours. */
    const uploadMark = async (file: Blob) => {
      const mime = (["image/svg+xml", "image/png", "image/jpeg", "image/webp"] as const).find((m) => m === file.type);
      if (!mime) return false;
      const asset = newId();
      const clear = await hasClearEdges(file);
      await putArt(asset, file);
      recipe({ mark: { kind: "upload", asset, mime }, keepColours: !clear });
      return true;
    };
    const setKeepColours = (keepColours: boolean) => recipe({ keepColours });
    const setStyle = (style: StyleId) => recipe({ style });
    const setColour = (colour: string, key?: string) => recipe({ colour }, key);
    const setTune = (patch: Partial<Tune>, key?: string) => edit((w) => ({ ...w, recipe: { ...w.recipe, tune: { ...w.recipe.tune, ...patch } } }), key);
    const setPreview = (patch: Partial<IconDoc["preview"]>, key?: string) => edit((w) => ({ ...w, preview: { ...w.preview, ...patch } }), key);
    /** Starts over. The icon on screen stays one Undo away. */
    const reset = () => {
      setFresh((n) => n + 1);
      edit((w) => ({ ...START, preview: w.preview }));
      setStep("mark");
      setView("icon");
      setRendition("default");
    };
    /** Opens an icon from the account. */
    const load = (d: IconDoc, opts?: { fresh?: boolean }) => {
      if (opts?.fresh) setFresh((n) => n + 1);
      edit(() => workOf(d));
    };
    return { rename, setMark, uploadMark, setKeepColours, setStyle, setColour, setTune, setPreview, reset, load };
  }, [edit]);

  // Uploads nothing names any more (and no undo step can bring back) are dropped on load.
  useEffect(() => {
    if (!loaded) return;
    void artKeys().then((keys) => {
      const used = new Set(assetsOf(loadDoc()));
      for (const k of keys) if (!used.has(k)) void deleteArt(k);
    });
  }, [loaded]);

  return {
    doc, recipe: work.recipe, loaded, fresh, images, stamp,
    step, setStep, view, setView, rendition, setRendition,
    canUndo: past.current.length > 0, canRedo: future.current.length > 0, undo, redo, ...actions,
  };
}

export type IconStudioState = ReturnType<typeof useIconStudio>;
