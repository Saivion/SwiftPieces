import { pro } from "@/lib/site";
import { proPlans } from "@/lib/pro-catalog";

export type Promo = {
  /** Bump when the offer changes, so a visitor who closed the last one sees the next. */
  id: string;
  message: string;
  /** The bold part after the message: the hook. */
  emphasis?: string;
  /** Shorter message for phones, where the full line won't fit beside the pill. */
  short?: string;
  /** ISO time the offer starts. Before it the bar stays hidden (promo-boot.js), so a sale deployed early only shows on its day. */
  startsAt?: string;
  /** ISO time the offer ends. With it the bar counts down, and it leaves on its own at zero. */
  endsAt?: string;
  cta: { label: string; href: string };
};

/** localStorage key for a closed bar; PromoBoot reads the same key before first paint. */
export const promoKey = (id: string) => `sp-promo-${id}`;

/**
 * Pro's Christmas sale (Pro lib/product.ts `advent.d24`): every plan 50% off, Pro $99, from midnight
 * Pacific on Christmas Eve through Dec 26. Its bar shows only inside that window (promo-boot.js) and
 * counts down to the end. After it ends, set `promo` back to `regularPromo`.
 */
const christmas: Promo = {
  id: "christmas-2026",
  message: "Christmas: 50% off Pro, Games and Team.",
  emphasis: "Pro is $99.",
  short: "Christmas: 50% off.",
  startsAt: "2026-12-24T08:00:00Z",
  endsAt: "2026-12-27T08:00:00Z",
  cta: { label: "See prices", href: `${pro.pricing}#pricing` },
};

/** The everyday bar, back once the sale is over. */
export const regularPromo: Promo = {
  id: "pro-2026-10",
  message: "Every screen, pattern, flow and app template in SwiftPieces Pro, for good.",
  emphasis: `$${proPlans.pro} once.`,
  short: `All of Pro, $${proPlans.pro} once.`,
  cta: { label: "Get Pro", href: pro.home },
};

/**
 * The announcement bar over the marketing pages (components/announce/promo-bar.tsx), the same words
 * as Pro's bar, its price from lib/pro-catalog.ts. Set to null to take the bar down.
 */
export const promo: Promo | null = christmas;
