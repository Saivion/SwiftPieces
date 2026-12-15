import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * A coding agent at work, drawn as a desktop app (Saivion, 2026-12-15: "make it look like a real app,
 * the real app can be a skeleton placeholder"): a sidebar of past chats as skeleton rows, the chat
 * with the ask, the agent's tool calls and its diff, and a simulator phone with the result. Decoration
 * only: the words around it say what happens, so it is hidden from assistive tech.
 */
export type AgentCall = { name: string; result: string };

function Bar({ w, h = 8, className }: { w: string; h?: number; className?: string }) {
  return <i className={cn("block rounded-full bg-foreground/[0.08]", className)} style={{ width: w, height: h }} />;
}

export function AgentWindow({ title, prompt, calls, diff, screen, className }: {
  title: string;
  prompt: string;
  calls: AgentCall[];
  /** The file, the unchanged line before the change, and the added line. */
  diff: { file: string; before: string; added: string };
  /** What the simulator shows: a small screen drawn from skeleton rows and real pieces. */
  screen: ReactNode;
  className?: string;
}) {
  return (
    <div aria-hidden className={cn("landing-tile overflow-hidden rounded-[22px] bg-surface-2", className)}>
      {/* Title bar */}
      <div className="flex h-11 items-center gap-1.5 border-b border-[var(--line)] px-4">
        {[0, 1, 2].map((i) => <i key={i} className="size-2.5 rounded-full bg-foreground/[0.12]" />)}
        <span className="mx-auto truncate text-[12.5px] text-muted">{title}</span>
        <span className="w-[42px]" />
      </div>
      <div className="flex min-h-[520px]">
        {/* Sidebar: past chats as skeleton rows */}
        <div className="hidden w-[220px] shrink-0 flex-col gap-1 border-r border-[var(--line)] px-2.5 py-3.5 lg:flex">
          <Bar w="50%" h={10} className="mx-3 mb-3" />
          {["70%", "55%", "62%", "48%", "58%", "40%"].map((w, i) => (
            <div key={i} className={cn("flex items-center gap-2.5 rounded-[10px] px-3 py-2.5", i === 0 && "bg-background")}>
              <Bar w="14px" h={14} />
              <Bar w={w} />
            </div>
          ))}
        </div>
        {/* Chat */}
        <div className="flex min-w-0 flex-1 flex-col md:border-r md:border-[var(--line)]">
          <div className="flex-1 px-5 py-6 sm:px-7">
            <p className="ml-auto max-w-[340px] rounded-[16px_16px_4px_16px] bg-background px-3.5 py-2.5 text-[14px]">{prompt}</p>
            <div className="mt-5 grid gap-2"><Bar w="86%" /><Bar w="64%" /></div>
            {calls.map((c) => (
              <div key={c.name} className="mt-2.5 rounded-[12px] border border-[var(--line)] px-3 py-2.5 font-mono text-[12px]">
                <span className="text-muted">● {c.name}</span>
                <div className="mt-1 text-subtle">{c.result}</div>
              </div>
            ))}
            <div className="mt-2.5 overflow-hidden rounded-[12px] border border-[var(--line)] font-mono text-[12px]">
              <div className="border-b border-[var(--line)] px-3 py-2 text-muted">{diff.file}</div>
              <div className="px-3 py-2 text-subtle">{diff.before}</div>
              <div className="agent-add px-3 py-1.5">+ {diff.added}</div>
            </div>
            <div className="mt-4 grid gap-2"><Bar w="72%" /></div>
          </div>
          <div className="mx-5 mb-5 flex h-[46px] items-center justify-between rounded-[14px] border border-[var(--line)] pr-2 pl-4 text-[13.5px] text-subtle">
            Ask for anything…
            <span className="size-[30px] rounded-[12px] bg-foreground" />
          </div>
        </div>
        {/* Simulator */}
        <div className="hidden w-[380px] shrink-0 flex-col items-center justify-center gap-3.5 bg-background md:flex">
          <div className="flex h-[480px] w-[236px] flex-col overflow-hidden rounded-[44px] border-[8px] border-[#141414] bg-surface-2 px-3.5 pt-11 pb-4">
            {screen}
          </div>
          <span className="text-[12px] text-subtle">iPhone 17 · iOS 26</span>
        </div>
      </div>
    </div>
  );
}

/** A list of skeleton rows for a simulator screen: an avatar, two lines and a value. */
export function SkeletonRows({ rows = 3 }: { rows?: number }) {
  return (
    <div>
      {["70%", "55%", "62%", "48%"].slice(0, rows).map((w, i) => (
        <div key={i} className="flex items-center gap-2.5 border-b border-[var(--line)] py-2">
          <Bar w="34px" h={34} />
          <div className="grid flex-1 gap-1.5"><Bar w={w} /><Bar w="40%" h={6} /></div>
          <Bar w="30px" />
        </div>
      ))}
    </div>
  );
}
