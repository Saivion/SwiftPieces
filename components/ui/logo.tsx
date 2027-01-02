import { SaveDataLink as Link } from "@/components/ui/hover-link";
import { LogoMark, Wordmark } from "@swiftpieces/brand";
import { RippleMark, RippleName } from "@/components/ui/ripple-mark";
import { cn } from "@/lib/cn";

export { LogoMark };

/**
 * The navbar lockup, the red mark at 20px (the one accent, #FF0000, as the PNG carries it) and the name at 15/500. `ripple` draws
 * the mark as SVG so a hover runs the Ripple through its pieces and the name (the navbar and the studio bar).
 */
export function Logo({ className, withTag = false, ripple = false }: { className?: string; withTag?: boolean; ripple?: boolean }) {
  if (ripple) {
    return (
      <Link href="/" className={cn("logo-ripple", className)} aria-label="SwiftPieces home">
        <span className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap text-foreground">
          <RippleMark className="size-5" />
          <RippleName className="text-[15px] leading-none font-medium tracking-[-0.02em]" />
          {withTag ? <span className="wordmark-tag text-[15px] font-bold tracking-tight text-pop">Free</span> : null}
        </span>
      </Link>
    );
  }
  return (
    <Link href="/" className={className} aria-label="SwiftPieces home">
      <Wordmark tag={withTag ? "Free" : undefined} className="gap-2.5 [&>img]:size-5 [&>span:first-of-type]:text-[15px] [&>span:first-of-type]:font-medium [&>span:first-of-type]:tracking-[-0.02em] [&_.wordmark-tag]:text-[15px]" />
    </Link>
  );
}
