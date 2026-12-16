import Link from "next/link";
import { LogoMark, Wordmark } from "@swiftpieces/brand";

export { LogoMark };

/** The navbar lockup: the mark at 20px in ink (`.logo-ink`, app/globals.css: chrome carries no hue) and the name at 15/500. */
export function Logo({ className, withTag = false }: { className?: string; withTag?: boolean }) {
  return (
    <Link href="/" className={className} aria-label="SwiftPieces home">
      <Wordmark tag={withTag ? "Free" : undefined} className="logo-ink gap-2.5 [&>img]:size-5 [&>span:first-of-type]:text-[15px] [&>span:first-of-type]:font-medium [&>span:first-of-type]:tracking-[-0.02em] [&_.wordmark-tag]:text-[15px]" />
    </Link>
  );
}
