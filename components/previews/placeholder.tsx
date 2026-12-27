"use client";
import { createContext, type ReactNode, type RefObject } from "react";

/**
 * Where a PiecePreview sits (components/previews/index.tsx): what its frame showed before the
 * preview mounted (a PreviewFrame's `placeholder`, a still), which it keeps showing until its chunk
 * has loaded and its turn to mount comes, and the frame's element, so previews on screen mount first.
 */
export const PreviewSlot = createContext<{ placeholder: ReactNode; ref: RefObject<HTMLElement | null> | null }>({ placeholder: null, ref: null });
