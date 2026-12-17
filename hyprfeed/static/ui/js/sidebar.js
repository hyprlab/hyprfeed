/* The sidebar as a drawer under 900px, its sections folding, and the fade
   at the top of its scrolling middle. */
var sidebar = document.getElementById("sidebar");
var scrim = document.querySelector(".scrim");

export function setSidebar(open) {
  if (!sidebar) return;
  sidebar.classList.toggle("is-open", open);
  if (scrim) scrim.hidden = !open;
}

document.querySelectorAll("[data-open-sidebar]").forEach(function (el) {
  el.addEventListener("click", function () { setSidebar(true); });
});
document.querySelectorAll("[data-close-sidebar]").forEach(function (el) {
  el.addEventListener("click", function () { setSidebar(false); });
});

// Escape shuts the drawer, and so does widening the window past it, or its
// scrim would stay over the two-column layout.
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && sidebar && sidebar.classList.contains("is-open") && !document.querySelector("dialog[open]")) {
    setSidebar(false);
  }
});
window.matchMedia("(min-width: 901px)").addEventListener("change", function (e) {
  if (e.matches) setSidebar(false);
});

/* The top fade (sidebar.css) follows the scroll offset, up to 40px, so it
   grows as the rows scroll under the dock and is gone the moment the list
   is back at the top. */
var scroller = sidebar && sidebar.querySelector(".sidebar-scroll");
function syncFade() {
  scroller.style.setProperty("--fade-top", Math.min(Math.max(scroller.scrollTop, 0), 40) + "px");
}
if (scroller) {
  scroller.addEventListener("scroll", syncFade, { passive: true });
  syncFade();
}

/* A section's heading folds its rows, sliding them open or shut; a click
   mid-slide reverses from where they are. Only the height clips
   (overflow-y: clip), so the chosen row's bar beside it stays visible as it
   moves. Which sections are folded is kept in this browser; the script after
   the sidebar's markup folds them again before first paint. */
var SHUT_KEY = "sidebar-collapsed";
var slides = new WeakMap();

function slide(rows, shut) {
  var from = rows.getBoundingClientRect().height;
  if (slides.has(rows)) slides.get(rows).cancel();
  slides.delete(rows);
  if (!rows.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    rows.hidden = shut;
    return;
  }
  rows.hidden = false;
  rows.style.overflowY = "clip";
  var anim = rows.animate(
    [{ height: from + "px", opacity: shut ? 1 : 0 }, { height: (shut ? 0 : rows.scrollHeight) + "px", opacity: shut ? 0 : 1 }],
    { duration: 220, easing: "cubic-bezier(.2, .7, .3, 1)", fill: "forwards" }
  );
  slides.set(rows, anim);
  anim.onfinish = function () {
    if (slides.get(rows) !== anim) return;
    slides.delete(rows);
    rows.hidden = shut;
    rows.style.overflowY = "";
    anim.cancel();
  };
}

function saveShut(key, shut) {
  try {
    var all = JSON.parse(localStorage.getItem(SHUT_KEY)) || {};
    if (shut) all[key] = true; else delete all[key];
    localStorage.setItem(SHUT_KEY, JSON.stringify(all));
  } catch (e) { /* private browsing: the fold just isn't remembered */ }
}

document.querySelectorAll("[data-sidebar-section]").forEach(function (btn) {
  btn.addEventListener("click", function () {
    var shut = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", shut ? "false" : "true");
    saveShut(btn.getAttribute("data-sidebar-section"), shut);
    slide(document.getElementById(btn.getAttribute("aria-controls")), shut);
  });
});
