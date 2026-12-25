// Marks <html> with what the page holds (components/layout/root-flag.tsx), before the page paints:
// `data-promo` while the announcement bar is there, `data-docs` on the docs, `data-landing` on a page
// with the landing frame. app/globals.css keys its page-level rules off these attributes. It loads as a
// blocking script where the flagged part starts and reads the flag's name from its own data attribute.
(function () {
  try {
    var flag = document.currentScript.dataset.flag;
    if (/^[a-z-]+$/.test(flag)) document.documentElement.setAttribute("data-" + flag, "");
  } catch (e) {}
})();
