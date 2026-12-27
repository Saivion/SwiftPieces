"use client";
import { createContext, type ReactNode } from "react";

/**
 * What a PreviewFrame shows before its live preview mounts (its `placeholder`, a still), so a
 * PiecePreview inside it can keep showing that until the preview's chunk has loaded
 * (components/previews/index.tsx).
 */
export const PreviewPlaceholder = createContext<ReactNode>(null);
