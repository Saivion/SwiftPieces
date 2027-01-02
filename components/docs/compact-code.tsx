"use client";

import { createElement, useMemo, type ReactNode } from "react";
import type { CompactNode } from "@/lib/compact-code";
import { chunkLines } from "@/lib/code-chunks";

/**
 * A highlighted code block's <code>, built from the compact tree lib/compact-code.ts writes into the
 * docs at compile time. It's a client component so the page's RSC payload carries the tree as one
 * string per block rather than an element per token; the server still renders the same markup into
 * the HTML. React creates every span and escapes every piece of text, so no raw HTML is injected.
 * A long block's lines come in runs (lib/code-chunks.ts) that the browser skips while they're scrolled
 * out of the block; the text, and so what the copy button copies, is the same.
 */
export function CompactCode({ tree }: { tree: string }) {
  const children = useMemo(() => {
    const nodes = JSON.parse(tree) as CompactNode[];
    const chunks = chunkLines(nodes);
    if (!chunks) return nodes.map(toNode);
    return chunks.map((chunk) =>
      createElement(
        "span",
        { className: "code-chunk", "data-skip": chunk.skip ? "" : undefined, style: { "--lines": String(chunk.lines) } },
        ...chunk.nodes.map(toNode),
      ),
    );
  }, [tree]);
  return createElement("code", null, ...children);
}

function toNode(node: CompactNode): ReactNode {
  if (typeof node === "string") return node;
  const [tag, props, ...children] = node;
  return createElement(tag, props || null, ...children.map(toNode));
}
