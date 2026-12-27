// Splits a long highlighted code block into runs of lines that the browser can skip while they're
// scrolled out of the block (content-visibility: auto, app/globals.css). components/docs/compact-code.tsx
// wraps each run in a <span class="code-chunk">.
//
// A piece's page shows its whole Swift source in the Code tab: up to 2,500 lines and 9,500 spans. Opening
// the tab used to style and lay out every one of them before the first frame (0.45 s at 4x CPU), though
// only about 30 lines fit in the block. A skipped run costs one element instead of ~150.
//
// The block keeps its exact size. A skipped run reports no width, so the block's width still comes from the
// widest line, which is never skipped: its run always renders. That is only certain for lines of plain
// printable ASCII in token-coloured spans (one advance per character in a monospace font), so a run with
// anything else (a tab, a non-ASCII character, a highlighted or diff line, an inline style) always renders.
// A skipped run's height is its line count in line heights (app/globals.css), and once it has rendered the
// browser remembers its real size (`auto`).

import { TOKEN_CLASSES, type CompactNode } from "./compact-code";

/**
 * Lines per run. A line box is the line height on the 1/64 px layout grid, so 64 lines are always a whole
 * number of pixels and every run starts on a whole pixel, the same place its lines were drawn before. (A run
 * paints on its own, and with 40 lines a run could start half a pixel off and its text be drawn half a pixel
 * away from where it was.)
 */
export const CHUNK_LINES = 64;

/** A block shorter than this many lines renders as one piece, as before. */
export const MIN_CHUNKED_LINES = CHUNK_LINES * 2;

export type CodeChunk = {
  /** The run's nodes in order: its lines and the newlines after them. */
  nodes: CompactNode[];
  /** How many lines it holds. */
  lines: number;
  /** Whether the browser may skip it while it's off screen. */
  skip: boolean;
};

const TOKENS = new Set(Object.values(TOKEN_CLASSES));
const PLAIN_TEXT = /^[\x20-\x7e]*$/;

/**
 * The block's top-level nodes (shiki's `<span class="line">` elements with a newline between each) as runs
 * of `size` lines, or null to leave the block as it is: too short, or not in that shape.
 */
export function chunkLines(nodes: CompactNode[], size = CHUNK_LINES, min = MIN_CHUNKED_LINES): CodeChunk[] | null {
  let total = 0;
  for (const node of nodes) {
    if (isLine(node)) total++;
    else if (node !== "\n") return null;
  }
  if (total < min) return null;

  const chunks: (CodeChunk & { width: number; plain: boolean })[] = [];
  let current: CompactNode[] = [];
  let lines = 0;
  let width = 0;
  let plain = true;
  const close = () => {
    chunks.push({ nodes: current, lines, skip: false, width, plain });
    current = [];
    lines = 0;
    width = 0;
    plain = true;
  };
  for (const node of nodes) {
    if (typeof node === "string") {
      current.push(node);
      if (lines >= size) close();
      continue;
    }
    current.push(node);
    lines++;
    const text = plainLineText(node);
    if (text === null) plain = false;
    else width = Math.max(width, text.length);
  }
  if (current.length > 0) close();

  // The widest plain line's run always renders, so the block is exactly as wide as before.
  let widest = -1;
  for (let i = 0; i < chunks.length; i++) {
    if (chunks[i].plain && (widest === -1 || chunks[i].width > chunks[widest].width)) widest = i;
  }
  return chunks.map(({ nodes: runNodes, lines: runLines, plain: runPlain }, i) => ({ nodes: runNodes, lines: runLines, skip: runPlain && i !== widest }));
}

function isLine(node: CompactNode): node is [string, { className?: string }, ...CompactNode[]] {
  return Array.isArray(node) && node[0] === "span" && node[1] !== 0 && (node[1].className ?? "").split(" ").includes("line");
}

/**
 * A line's text when it is plain: `<span class="line">` with nothing else on it, holding only text and
 * token-coloured spans of text, all printable ASCII. Otherwise null.
 */
export function plainLineText(node: CompactNode): string | null {
  if (!Array.isArray(node)) return null;
  const [tag, props, ...children] = node;
  if (tag !== "span" || props === 0 || Object.keys(props).length !== 1 || props.className !== "line") return null;
  let text = "";
  for (const child of children) {
    if (typeof child === "string") text += child;
    else {
      const [childTag, childProps, ...grandchildren] = child;
      if (childTag !== "span" || childProps === 0 || Object.keys(childProps).length !== 1 || !TOKENS.has(childProps.className ?? "")) return null;
      for (const grandchild of grandchildren) {
        if (typeof grandchild !== "string") return null;
        text += grandchild;
      }
    }
  }
  return PLAIN_TEXT.test(text) ? text : null;
}
