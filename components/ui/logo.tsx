import Link from "next/link";
import { LogoMark, Wordmark } from "@swiftpieces/brand";
import { RippleMark, RippleName } from "@/components/ui/ripple-mark";
import { cn } from "@/lib/cn";

export { LogoMark };

/**
 * The navbar lockup, one step smaller than the brand package default (17px name, 24px mark). `ripple` draws
 * the mark as SVG so a hover runs the Ripple through its pieces and the name (the navbar and the studio bar).
 */
export function Logo({ className, withTag = false, ripple = false }: { className?: string; withTag?: boolean; ripple?: boolean }) {
  if (ripple) {
    return (
      <Link href="/" className={cn("logo-ripple", className)} aria-label="SwiftPieces home">
        <span className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap text-foreground">
          <RippleMark />
          <RippleName className="text-[15.5px] leading-none font-semibold tracking-[-0.03em]" />
          {withTag ? <span className="wordmark-tag text-[15px] font-bold tracking-tight text-pop">Free</span> : null}
        </span>
      </Link>
    );
  }
  return (
    <Link href="/" className={className} aria-label="SwiftPieces home">
      <Wordmark tag={withTag ? "Free" : undefined} className="[&>img]:size-[22px] [&>span:first-of-type]:text-[15.5px] [&>span:first-of-type]:font-semibold [&>span:first-of-type]:tracking-[-0.03em] [&_.wordmark-tag]:text-[15px]" />
    </Link>
  );
}
