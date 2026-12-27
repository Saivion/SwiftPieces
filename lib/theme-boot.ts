/**
 * The theme boot script, run from <head> (components/layout/theme-script.tsx).
 *
 * next-themes (through Fumadocs' RootProvider) writes the theme class on <html> from a script at the top of
 * <body>. Two blocking scripts sit above it there (public/promo-boot.js and public/advent-boot.js), and while
 * the browser waits for one of them it may paint: <head> and the stylesheets are in, <body> has begun, and
 * <html> has no class yet, so the tokens are the dark ones (`:root` in app/globals.css). A light visitor saw a
 * whole dark #121212 frame first. A script in <head> runs before <body> exists, so the first frame is already
 * in the right theme.
 *
 * It does exactly what next-themes' script does with the options app/layout.tsx gives it (storage key "theme",
 * attribute "class", themes light and dark, default "system", system preference on, color-scheme on), so
 * next-themes' own script then finds nothing to change. lib/theme-boot.test.ts runs both side by side.
 */
export const THEME_BOOT_SCRIPT = `(function(){try{var d=document.documentElement,s=localStorage.getItem("theme")||"system",t=s==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):s;d.classList.remove("light","dark");d.classList.add(t);if(t==="light"||t==="dark")d.style.colorScheme=t}catch(e){}})()`;
