import { THEME_BOOT_SCRIPT } from "@/lib/theme-boot";

/**
 * Sets the theme class on <html> from <head>, before the first paint (lib/theme-boot.ts says why). A plain
 * inline script: it runs where it sits, takes microseconds, and never waits for the bundle or the network.
 */
export function ThemeBootScript() {
  return <script id="theme-boot" dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />;
}
