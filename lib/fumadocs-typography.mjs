// Fumadocs' typography plugin (the one fumadocs-ui/css/preset.css loads), with one selector rewritten.
//
// Fumadocs draws the row borders with `th:not(tr:last-child *), td:not(tr:last-child *)`. A structural
// pseudo-class followed by `*` has no feature Blink can narrow on, so once that selector is in the page
// every element whose :last-child state flips (any sibling appended or removed, on any page) restyles its
// WHOLE subtree. On /library one hidden "Show more" div being removed restyled 12,000+ elements (0.5-1 s at
// 4x CPU). `tr:last-child > :where(th, td)` matches the same cells (th/td are always children of a tr),
// keeps the specificity of `tr:last-child *` (0,1,1), and lets Blink restyle only th/td on a flip.
import plugin from "tailwindcss/plugin";
import typography from "@fumadocs/tailwind/typography";

export const FROM = ":not(tr:last-child *)";
export const TO = ":not(tr:last-child > :where(th, td))";

export function rewriteSelectors(styles) {
  if (!styles || typeof styles !== "object" || Array.isArray(styles)) return styles;
  return Object.fromEntries(
    Object.entries(styles).map(([key, value]) => [key.replaceAll(FROM, TO), rewriteSelectors(value)]),
  );
}

export default plugin.withOptions((options) => {
  const { handler } = typography(options);
  return (api) =>
    handler({
      ...api,
      addComponents: (components, opts) => api.addComponents(rewriteSelectors(components), opts),
    });
});
