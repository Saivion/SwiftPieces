// The Create tools' shared classes: the frame's panes and the floating bars over the work. Plain
// strings, so server-drawn shells (a tool's loading state) and the live tool use the same ones.

/** The frame's grid: the panel under the work on phones, beside it from lg. */
export const toolGrid = "grid size-full grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,56fr)_minmax(0,44fr)] bg-surface lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-3 lg:p-3 xl:grid-cols-[372px_minmax(0,1fr)]";
/** The work's pane: a container (`/stage`), so the room left for the bars over it follows its own width, not the window's. */
export const toolStage = "@container/stage relative min-h-0 min-w-0 overflow-hidden bg-background lg:order-2 lg:rounded-[22px] lg:ring-1 lg:ring-[var(--line)]";
/** The panel's pane. */
export const toolPanel = "flex min-h-0 flex-col bg-surface-2 ring-1 ring-[var(--line)] max-lg:rounded-t-[22px] lg:order-1 lg:rounded-[22px]";

// The header's floating bars: corners about 42% of their height, as everywhere on the site.
const lift = "shadow-[0_1px_2px_rgb(0_0_0/0.05),0_12px_28px_-18px_rgb(0_0_0/0.3)] ring-1 ring-[var(--line)]";
/** A floating bar over the work. */
export const bar = `flex h-12 items-center rounded-[20px] bg-surface-2 ${lift}`;
/** A segmented choice that is a bar of its own. */
export const segBar = `h-12 gap-1 rounded-[20px] bg-surface-2 p-1.5 ${lift} [&>button]:rounded-[15px] [&>button]:px-3.5 [&>button]:text-[13.5px] [&>button[aria-checked=true]]:bg-surface [&>button[aria-checked=true]]:shadow-none [&>button[aria-checked=true]]:ring-0 @max-[1180px]:[&>button]:px-2.5 max-md:h-11 max-md:[&>button]:px-2.5 max-md:[&>button]:text-[13px]`;
/** A segmented choice inside a bar: the same buttons, no frame of its own. */
export const innerSeg = "h-full gap-1 bg-transparent p-0 [&>button]:rounded-[15px] [&>button]:px-2.5 max-md:[&>button]:px-2 [&>button]:text-[13.5px] [&>button[aria-checked=true]]:bg-surface [&>button[aria-checked=true]]:shadow-none [&>button[aria-checked=true]]:ring-0";
