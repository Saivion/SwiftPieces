"use client";

import { type ComponentProps, type ComponentType, useEffect, useState } from "react";
import type { FoldStage } from "./fold/fold-stage";

type Props = ComponentProps<typeof FoldStage>;
let loaded: ComponentType<Props> | null = null;

/**
 * The 3D phone, fetched only once it is rendered. A plain import() in an effect rather than next/dynamic,
 * which can preload its chunk with the page: on phones it is never rendered, so it never loads.
 */
export function LazyFoldStage(props: Props) {
  const [Stage, setStage] = useState<ComponentType<Props> | null>(() => loaded);
  useEffect(() => {
    if (Stage) return;
    let on = true;
    void import("./fold/fold-stage").then((m) => {
      loaded = m.FoldStage;
      if (on) setStage(() => m.FoldStage);
    });
    return () => {
      on = false;
    };
  }, [Stage]);
  return Stage ? <Stage {...props} /> : null;
}
