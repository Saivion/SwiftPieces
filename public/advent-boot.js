/*
 * The advent's doors, before the first paint (lib/advent.ts holds the same rule). Today's door goes on
 * <html> as data-advent (0 before Dec 1), and one stylesheet hides what is still behind a door:
 * elements marked [data-door="n"] and every link to a locked page (data-paths, {"n": ["/path"]}, with
 * the card or list row around it), while the "opens on" notices ([data-door-lock="n"]) of doors
 * already open go away. Prerendered pages are right on either side of midnight, with no deploy.
 */
(function () {
  var s = document.currentScript;
  var first = Number(s && s.getAttribute("data-first"));
  if (!first) return;
  var paths = {};
  try { paths = JSON.parse(s.getAttribute("data-paths") || "{}"); } catch (e) {}
  var now = Date.now();
  var day = now < first ? 0 : Math.min(25, Math.floor((now - first) / 864e5) + 1);
  document.documentElement.setAttribute("data-advent", String(day));
  var hide = [];
  var css = "";
  for (var n = 1; n <= 25; n++) {
    if (n <= day) { css += '[data-door-lock="' + n + '"]{display:none!important}'; continue; }
    hide.push('[data-door="' + n + '"]');
    var list = paths[n] || [];
    for (var i = 0; i < list.length; i++) {
      var a = 'a[href="' + list[i] + '"]';
      hide.push(a, "li:has(> " + a + ")", "div:has(> " + a + ")");
    }
  }
  if (hide.length) css += hide.join(",") + "{display:none!important}";
  var style = document.createElement("style");
  style.setAttribute("data-advent-boot", "");
  style.textContent = css;
  document.head.appendChild(style);
})();
