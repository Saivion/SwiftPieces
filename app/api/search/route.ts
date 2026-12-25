import type { StructuredData } from "fumadocs-core/mdx-plugins";
import { createSearchAPI } from "fumadocs-core/search/server";
import docs from "@/registry/__registry__/docs.json";
import { searchFeatures } from "@/lib/search-features";
import { withResultLimit } from "@/lib/search-limit";

// The docs search, from the index scripts/build-registry.ts prebuilds (the same titles, text and
// breadcrumbs fumadocs' createFromSource builds). Never import lib/source.ts here: it is the compiled
// MDX (about 20 MB), and a copy for this route is what pushed the Worker past Cloudflare's 64 MiB limit.
const api = createSearchAPI("advanced", {
  language: "english",
  // The docs pages, then the site's features and apps (lib/search-features.ts), so "playground" or an
  // app's name finds its page too.
  indexes: [...docs, ...searchFeatures].map((page) => ({ ...page, id: page.url, structuredData: page.structuredData as StructuredData })),
});

// The search dialog never sends `limit`, and fumadocs then passes `limit: undefined` over its own
// default of 60, so every match was highlighted and returned (1,127 results / 483 KB for "b").
export const GET = withResultLimit(api.GET);
