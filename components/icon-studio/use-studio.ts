"use client";
// The studio's state: the icon with undo and redo, what is selected and shown, and the uploaded art.
// Every edit saves to this browser (lib/icon-studio/store.ts).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { loadFace } from "@/lib/screenshots/render";
import { imagesChanged } from "@/lib/icon-studio/glass/renderer";
import type { Drawable } from "@/lib/icon-studio/glass/raster";
import { applyLook, arrange, blankDoc, buildScene, lookById, markOf, sampleDoc, SPARKLE, type Look, type Scene } from "@/lib/icon-studio/library";
import {
  MAX_GROUPS, assetsOf, newGroup, newId, newLayer, solid,
  type Appearance, type ArrangementId, type Fidelity, type Fill, type Group, type IconDoc, type Layer, type MarkSource, type Rendition, type ShapeId, type Studio as StudioFx, type Variant, type Vary,
} from "@/lib/icon-studio/model";
import { artKeys, deleteArt, getArt, loadDoc, putArt, saveDoc } from "@/lib/icon-studio/store";

export type View = "canvas" | "compare" | "home" | "sizes";
export type Tab = "mark" | "arrange" | "glass" | "looks" | "appearances" | "family";

const mapLayers = (doc: IconDoc, fn: (l: Layer, g: Group) => Layer): IconDoc => ({ ...doc, groups: doc.groups.map((g) => ({ ...g, layers: g.layers.map((l) => fn(l, g)) })) });
const setVary = <T,>(v: Vary<T>, a: Appearance, value: T | undefined): Vary<T> => {
  if (a === "base") return value === undefined ? v : { ...v, base: value };
  const next = { ...v };
  if (value === undefined) delete next[a];
  else next[a] = value;
  return next;
};

export function useIconStudio() {
  const [doc, setDoc] = useState<IconDoc>(() => sampleDoc());
  const [loaded, setLoaded] = useState(false);
  const [layerId, setLayerId] = useState<string | null>(null);
  const [rendition, setRendition] = useState<Rendition>("default");
  const [view, setView] = useState<View>("canvas");
  const [fidelity, setFidelity] = useState<Fidelity>("studio");
  const [alive, setAlive] = useState(false);
  const [grid, setGrid] = useState(false);
  const [tab, setTab] = useState<Tab>("mark");
  /** The alternate icon on screen; null is the main icon. */
  const [variantId, setVariantId] = useState<string | null>(null);
  const [images, setImages] = useState<Map<string, Drawable>>(() => new Map());
  /** Counts anything that makes cached drawings stale (a face or a picture arriving). */
  const [stamp, setStamp] = useState(0);
  const past = useRef<IconDoc[]>([]);
  const future = useRef<IconDoc[]>([]);
  const [, bump] = useState(0);
  const [fresh, setFresh] = useState(0);
  const lastKey = useRef<string | null>(null);
  const lastAt = useRef(0);

  useEffect(() => {
    setDoc(loadDoc());
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) saveDoc(doc);
  }, [doc, loaded]);

  // Load every upload the icon names, and every face its monograms are set in.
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

  const fonts = useMemo(() => {
    const ids = new Set<string>();
    const note = (s: MarkSource | undefined) => s?.kind === "monogram" && ids.add(`${s.font}|${s.weight}`);
    for (const g of doc.groups) for (const l of g.layers) note(l.source);
    for (const v of doc.variants) note(v.mark);
    return [...ids].sort().join(",");
  }, [doc.groups, doc.variants]);
  useEffect(() => {
    if (!fonts || typeof document === "undefined" || !document.fonts) return;
    let live = true;
    void Promise.all(fonts.split(",").map(async (f) => {
      const [id, weight] = f.split("|");
      await loadFace(id);
      await document.fonts.load(`${weight} 40px "Manrope"`).catch(() => undefined);
    })).then(() => document.fonts.ready).then(() => {
      if (!live) return;
      imagesChanged();
      setStamp((n) => n + 1);
    });
    return () => {
      live = false;
    };
  }, [fonts]);

  /** An edit. Edits sharing a `key` within a moment (one slider, one drag) fold into one undo step. */
  const edit = useCallback((fn: (d: IconDoc) => IconDoc, key?: string) => {
    setDoc((d) => {
      const next = fn(d);
      if (next === d) return d;
      const now = Date.now();
      if (!key || key !== lastKey.current || (now - lastAt.current > 1200 && !key.startsWith("drag:"))) {
        past.current.push(d);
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
    setDoc((d) => {
      const prev = past.current.pop();
      if (!prev) return d;
      future.current.push(d);
      return prev;
    });
    lastKey.current = null;
    bump((n) => n + 1);
  }, []);
  const redo = useCallback(() => {
    setDoc((d) => {
      const next = future.current.pop();
      if (!next) return d;
      past.current.push(d);
      return next;
    });
    lastKey.current = null;
    bump((n) => n + 1);
  }, []);

  // Keep the selection on something that exists.
  const all = useMemo(() => doc.groups.flatMap((g) => g.layers.map((l) => ({ layer: l, group: g }))), [doc.groups]);
  const picked = all.find((x) => x.layer.id === layerId) ?? all[all.length - 1] ?? null;
  useEffect(() => {
    if (variantId && !doc.variants.some((v) => v.id === variantId)) setVariantId(null);
  }, [doc.variants, variantId]);

  const actions = useMemo(() => {
    const rename = (name: string) => edit((d) => ({ ...d, name }), "name");
    const setBackground = (a: Appearance, fill: Fill | undefined, key?: string) => edit((d) => ({ ...d, background: setVary(d.background, a, fill) }), key ?? `bg:${a}`);
    const setGroup = (id: string, patch: Partial<Group>, key?: string) => edit((d) => ({ ...d, look: undefined, groups: d.groups.map((g) => (g.id === id ? { ...g, ...patch } : g)) }), key);
    const setLayer = (id: string, patch: Partial<Layer>, key?: string) => edit((d) => mapLayers(d, (l) => (l.id === id ? { ...l, ...patch } : l)), key);
    const setLayerFill = (id: string, a: Appearance, fill: Fill | "artwork" | undefined, key?: string) => edit((d) => mapLayers(d, (l) => (l.id === id ? { ...l, fill: setVary(l.fill, a, fill) } : l)), key ?? `fill:${id}:${a}`);
    const setLayerHidden = (id: string, a: Appearance, hidden: boolean) => edit((d) => mapLayers(d, (l) => (l.id === id ? { ...l, hidden: setVary(l.hidden ?? { base: false }, a, hidden) } : l)));
    const setStudio = (patch: Partial<StudioFx>, key?: string) => edit((d) => ({ ...d, studio: { ...d.studio, ...patch } }), key);
    const setPreview = (patch: Partial<IconDoc["preview"]>, key?: string) => edit((d) => ({ ...d, preview: { ...d.preview, ...patch } }), key);
    const setPlatforms = (patch: Partial<IconDoc["platforms"]>) => edit((d) => ({ ...d, platforms: { ...d.platforms, ...patch } }));

    /** A new mark: every mark layer takes it. An icon with no mark layer is arranged around it. */
    const setMark = (source: MarkSource, key?: string) =>
      edit((d) => {
        const has = d.groups.some((g) => g.layers.some((l) => l.role === "mark"));
        if (!has) return arrange(d, "centered", source);
        return mapLayers(d, (l) => {
          if (l.role !== "mark") return l;
          // An upload keeps its own colours until a fill is chosen; anything else takes the layer's fill.
          const fill = source.kind === "upload" ? { base: "artwork" as const } : l.fill.base === "artwork" ? { base: solid("#ffffff") } : l.fill;
          return { ...l, source, fill };
        });
      }, key);
    const uploadMark = async (file: Blob) => {
      const mime = (["image/svg+xml", "image/png", "image/jpeg", "image/webp"] as const).find((m) => m === file.type);
      if (!mime) return false;
      const asset = newId();
      await putArt(asset, file);
      setMark({ kind: "upload", asset, mime });
      return true;
    };
    const setArrangement = (id: ArrangementId) => edit((d) => arrange(d, id, markOf(d)));
    const setLook = (look: Look) => edit((d) => applyLook(d, look));
    const setScene = (scene: Scene) => edit((d) => applyLook({ ...d, arrangement: undefined, groups: buildScene(scene) }, lookById(d.look)));

    const addPart = (shape: ShapeId) => {
      const layer = newLayer(shape[0].toUpperCase() + shape.slice(1), { kind: "shape", id: shape }, solid("#ffffff"), { role: "part" });
      edit((d) => {
        // A fifth group has nowhere to go in Apple's format, so the part joins the front group.
        if (d.groups.length >= MAX_GROUPS) return { ...d, groups: d.groups.map((g, i) => (i === d.groups.length - 1 ? { ...g, layers: [...g.layers, layer] } : g)) };
        return { ...d, groups: [...d.groups, newGroup(layer.name, [layer])] };
      });
      setLayerId(layer.id);
    };
    const removeLayer = (id: string) => edit((d) => ({ ...d, groups: d.groups.map((g) => ({ ...g, layers: g.layers.filter((l) => l.id !== id) })).filter((g) => g.layers.length) }));
    /** Moves a layer one step forward or back, through its group and into the next. */
    const moveLayer = (id: string, dir: 1 | -1) =>
      edit((d) => {
        const gi = d.groups.findIndex((g) => g.layers.some((l) => l.id === id));
        if (gi < 0) return d;
        const g = d.groups[gi];
        const li = g.layers.findIndex((l) => l.id === id);
        const groups = d.groups.map((x) => ({ ...x, layers: [...x.layers] }));
        if (li + dir >= 0 && li + dir < g.layers.length) {
          const [l] = groups[gi].layers.splice(li, 1);
          groups[gi].layers.splice(li + dir, 0, l);
        } else if (gi + dir >= 0 && gi + dir < groups.length) {
          const [l] = groups[gi].layers.splice(li, 1);
          if (dir > 0) groups[gi + dir].layers.unshift(l);
          else groups[gi + dir].layers.push(l);
        } else return d;
        return { ...d, groups: groups.filter((x) => x.layers.length) };
      });
    /** Joins a group into the one behind it: the fix when there are more groups than Apple's format holds. */
    const mergeGroup = (id: string) =>
      edit((d) => {
        const gi = d.groups.findIndex((g) => g.id === id);
        if (gi < 1) return d;
        const groups = [...d.groups];
        groups[gi - 1] = { ...groups[gi - 1], layers: [...groups[gi - 1].layers, ...groups[gi].layers] };
        groups.splice(gi, 1);
        return { ...d, groups };
      });

    const addVariant = (v: Omit<Variant, "id">) => {
      const id = newId();
      edit((d) => (d.variants.length >= 12 ? d : { ...d, variants: [...d.variants, { ...v, id }] }));
      setVariantId(id);
    };
    const setVariant = (id: string, patch: Partial<Variant>, key?: string) => edit((d) => ({ ...d, variants: d.variants.map((v) => (v.id === id ? { ...v, ...patch } : v)) }), key);
    const removeVariant = (id: string) => edit((d) => ({ ...d, variants: d.variants.filter((v) => v.id !== id) }));

    /** Starts a new icon: blank (the spark alone), or the sample. The one on screen stays one Undo away. */
    const reset = (kind: "blank" | "sample" = "sample") => {
      const next = kind === "blank" ? arrange(blankDoc(), "centered", SPARKLE) : sampleDoc();
      setFresh((n) => n + 1);
      edit(() => next);
      setLayerId(null);
      setVariantId(null);
      setRendition("default");
      setView("canvas");
    };
    const load = (d: IconDoc, opts?: { fresh?: boolean }) => {
      if (opts?.fresh) setFresh((n) => n + 1);
      edit(() => d);
      setLayerId(null);
      setVariantId(null);
    };
    return { rename, setBackground, setGroup, setLayer, setLayerFill, setLayerHidden, setStudio, setPreview, setPlatforms, setMark, uploadMark, setArrangement, setLook, setScene, addPart, removeLayer, moveLayer, mergeGroup, addVariant, setVariant, removeVariant, reset, load };
  }, [edit]);

  // Uploads nothing names any more (and no undo step can bring back) are dropped on load.
  useEffect(() => {
    if (!loaded) return;
    void artKeys().then((keys) => {
      const used = new Set(assetsOf(loadDoc()));
      for (const k of keys) if (!used.has(k)) void deleteArt(k);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  const variant = doc.variants.find((v) => v.id === variantId) ?? null;

  return {
    doc, loaded, fresh, edit, images, stamp,
    layer: picked?.layer ?? null, group: picked?.group ?? null, selectLayer: setLayerId, selected: layerId !== null && picked?.layer.id === layerId,
    rendition, setRendition, view, setView, fidelity, setFidelity, alive, setAlive, grid, setGrid, tab, setTab,
    variant, variantId, setVariantId,
    canUndo: past.current.length > 0, canRedo: future.current.length > 0, undo, redo, ...actions,
  };
}

export type IconStudioState = ReturnType<typeof useIconStudio>;
