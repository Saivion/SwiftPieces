import type { ReactNode } from "react";
import { Tilt, Parallax } from "@/components/sections/stage";
import { FoundationLight } from "@/components/visual/foundation-light";

type Exchange = { ask: string; answer: ReactNode };

function Turn({ ask, answer }: Exchange) {
  return (
    <div className="grid gap-3 text-[clamp(13px,1.5cqw,15px)] leading-[1.5] tracking-[-0.012em] text-pretty md:gap-4">
      <p className="max-w-[86%] justify-self-end rounded-[18px_18px_5px_18px] bg-fill px-3 py-2 md:px-[15px] md:py-2.5">{ask}</p>
      <div className="flex max-w-[95%] gap-[11px] text-muted [&_strong]:font-semibold [&_strong]:text-foreground">
        <svg viewBox="0 0 24 24" width="20" height="20" className="mt-px shrink-0 text-[#ff0000]" stroke="currentColor" strokeWidth="2.6">
          {[0, 30, 60, 90, 120, 150].map((a) => <path key={a} d="M12 1v22" transform={`rotate(${a} 12 12)`} />)}
        </svg>
        <p>{answer}</p>
      </div>
    </div>
  );
}

/** An illustrative conversation. The surrounding heading and link describe the feature. */
export function AgentChat({ project, turns, phone }: {
  project: string;
  turns: [Exchange, Exchange];
  phone: ReactNode;
}) {
  return (
    <div aria-hidden className="isolate overflow-hidden rounded-[28px] border border-[var(--line)] bg-surface-2 [container-type:inline-size]">
      <Tilt className="grid place-items-center md:grid-cols-2">
        <Parallax depth={4} className="grid w-full max-w-[454px] gap-[18px] px-4 pt-2.5 pb-8 md:w-[85%] md:max-w-[438px] md:gap-[30px] md:px-0 md:pt-8 md:pb-[52px]">
          <div className="flex items-center gap-[9px] border-b border-[var(--line)] py-3.5 text-[13px] font-semibold md:py-[18px]">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1.75" y="2.75" width="16.5" height="14.5" rx="4" />
              <path d="m5.5 7.5 2.5 2.5-2.5 2.5m5 0h3.5" />
            </svg>
            Claude Code
            <span className="font-normal text-subtle">/</span>
            <span className="font-normal text-subtle">{project}</span>
            <svg className="ml-auto text-subtle" width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
              {[3, 9, 15].map((x) => <circle key={x} cx={x} cy="9" r="1.3" />)}
            </svg>
          </div>
          <Turn {...turns[0]} />
          <Turn {...turns[1]} />
        </Parallax>
        <div className="relative grid w-full place-items-center self-stretch overflow-hidden pt-9 md:pt-[52px]">
          <FoundationLight seed="landing-agent" />
          <Parallax depth={-6} className="relative -mb-[112px] w-[clamp(240px,28cqw,312px)]">{phone}</Parallax>
        </div>
      </Tilt>
    </div>
  );
}
