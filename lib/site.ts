// Centralized origins. Never hardcode the Pro URL anywhere else (Rev 3 §3.4).
export const site = {
  name: "SwiftPieces",
  /** The home page title: the name, then the plain category, inside ~55 characters. */
  title: "SwiftPieces: Free SwiftUI Component Library for iOS",
  description:
    "SwiftPieces is a free SwiftUI component library for iOS: production-ready pieces with motion, haptics and accessibility, added by CLI or your AI agent.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://swiftpieces.com",
  proUrl: process.env.NEXT_PUBLIC_PRO_URL ?? "https://pro.swiftpieces.com",
  mediaUrl: process.env.NEXT_PUBLIC_MEDIA_URL ?? "https://media.swiftpieces.com",
  github: "https://github.com/Saivion/SwiftPieces",
  twitter: "https://x.com/saivion",
} as const;

/** Pro destinations, kept in one place so every CTA resolves the same way. */
export const pro = {
  home: site.proUrl,
  /** "View pricing" and "Pricing" links: the plan and price page on Pro. */
  pricing: `${site.proUrl}/pro`,
  /** Every "Get Pro" button resolves here: the Pro homepage. */
  buy: site.proUrl,
  library: `${site.proUrl}/library`,
  screens: `${site.proUrl}/library/screens`,
  patterns: `${site.proUrl}/library/patterns`,
  flows: `${site.proUrl}/library/flows`,
  templates: `${site.proUrl}/library/templates`,
  kit: `${site.proUrl}/docs/build-kit`,
  docs: `${site.proUrl}/docs/introduction`,
  mcpDocs: `${site.proUrl}/docs/mcp`,
  account: `${site.proUrl}/account`,
  mcp: `${site.proUrl}/api/mcp`,
  /** SwiftPieces Games, sold on Pro: its landing and its plans. */
  games: `${site.proUrl}/games`,
  gamesPricing: `${site.proUrl}/games#pricing`,
  /** The Create suite's add-ons on Pro's pricing: each tool $29, or the Creative Suite. */
  create: `${site.proUrl}/pro#create`,
} as const;
