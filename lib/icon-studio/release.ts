/**
 * App Icon Studio is "Coming soon" until Saivion finalizes it (2026-12-29). The code stays on develop,
 * but every way in is closed outside local dev: /create/app-icons 404s and is noindex, and it is
 * left out everywhere else (the /create grid, navbar, pricing shelf, sitemap, llms.txt, FAQ). Flip this to launch.
 */
export const ICON_STUDIO_PUBLIC = false;

/** Whether /create/app-icons renders here: always in `next dev`, in a production build only once public. */
export const iconStudioOpen = ICON_STUDIO_PUBLIC || process.env.NODE_ENV === "development";
