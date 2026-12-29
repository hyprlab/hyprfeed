/* The panel beside the page (side_panel() in ui/panel.html): where everything
 * is written and edited. [data-open-panel="id"] opens one and
 * [data-close-panel] or Escape closes it. The page moves over to make room and
 * stays in use, so a form may be asked for while it is open: onOpenPanel()
 * registers what fills it, and its "closing" event, which can be canceled, is
 * where unsaved changes are kept or let go. One is open at a time.
 *
 * Its left edge is dragged, or moved with the arrow keys, to make it wider; a
 * double click puts it back. The width is kept in this browser, one for every
 * panel but one that names its own (setPanelWidth()). */
import { setSidebar } from "./sidebar.js";

var STEP = 24;   // px an arrow key moves the edge
var WIDTH_KEY = "sidepanel-w";

var root = document.documentElement;
var hooks = {};
var current = null;   // the open panel
var opener = null;    // what had the focus before it

// fn(panel, what) runs each time the panel with this id is asked for, before
// it opens, or while it is open already (isPanelOpen() tells which).
export function onOpenPanel(id, fn) { hooks[id] = fn; }

export function openPanelElement() { return current; }
export function isPanelOpen(id) { return !!current && current.id === id; }

// On a phone the panel is over the page rather than beside it.
export function pageCovered() { return !!current && getComputedStyle(current).position === "fixed"; }

function move(panel, how) {
  panel.classList.remove("is-opening", "is-closing");
  panel.classList.add(how);
  Promise.allSettled(panel.getAnimations().map(function (a) { return a.finished; }))
    .then(function () { panel.classList.remove(how); });
}

function setCurrent(panel) {
  current = panel;
  draw(kept());
}

export function openPanel(id, what) {
  var panel = document.getElementById(id);
  if (!panel) return;
  var before = current;
  if (before && before !== panel && !closePanel(true)) return;
  if (hooks[id]) hooks[id](panel, what);
  noteOpener(before);
  // One back from a reload was never away: it doesn't slide in, or take the focus.
  var restoring = panel.classList.contains("is-restoring");
  if (current !== panel) reveal(panel, !before && !restoring);
  setSidebar(false);
  if (!restoring) focusIn(panel);
}

// What the focus goes back to: nothing inside the panel it is leaving.
function noteOpener(before) {
  var active = document.activeElement;
  if (!before || !before.contains(active)) opener = active;
}

function reveal(panel, slides) {
  panel.inert = false;
  if (slides) move(panel, "is-opening");
  setCurrent(panel);
}

function focusIn(panel) {
  (panel.querySelector("[data-autofocus]") || panel.querySelector(".sidepanel-title")).focus({ preventScroll: true });
}

// False when its "closing" event was canceled. at once: another takes its place.
export function closePanel(atOnce) {
  var panel = current;
  if (!panel) return true;
  if (!panel.dispatchEvent(new Event("closing", { cancelable: true }))) return false;
  var hadFocus = panel.contains(document.activeElement);
  panel.inert = true;
  if (!atOnce) move(panel, "is-closing");
  setCurrent(null);
  // Only from inside: someone at work in the page is left there.
  if (!atOnce && hadFocus && opener && opener.isConnected) opener.focus({ preventScroll: true });
  return true;
}

document.addEventListener("click", function (e) {
  var btn = e.target.closest("[data-open-panel]");
  if (btn) openPanel(btn.getAttribute("data-open-panel"));
  else if (current && e.target.closest("[data-close-panel]")) closePanel();
});

// Escape is first for whatever is open over the page, which may have closed by
// the time the key reaches the panel, so that is looked at on the way down.
var escapeTaken = false;
document.addEventListener("keydown", function () {
  escapeTaken = !!document.querySelector("dialog[open], :popover-open, .menu.is-open, .sidebar.is-open");
}, true);
document.addEventListener("keydown", function (e) {
  if (e.key !== "Escape" || !current || escapeTaken || e.defaultPrevented || e.isComposing) return;
  e.preventDefault();   // so the page leaves this Escape alone
  closePanel();
});

/* ————— Its width ————— */
var widths = {};   // as they were dragged, by key; 0 is the kit's own

function widthKey() {
  var name = current && current.getAttribute("data-width");
  return name ? WIDTH_KEY + "-" + name : WIDTH_KEY;
}

function kept() {
  var key = widthKey();
  if (!(key in widths)) {
    try { widths[key] = parseInt(localStorage.getItem(key), 10) || 0; } catch (_) { return 0; }
  }
  return widths[key];
}

function keep(px) {
  var key = widthKey();
  widths[key] = px;
  try {
    if (px) localStorage.setItem(key, px); else localStorage.removeItem(key);
  } catch (_) { /* private browsing: kept until the page goes */ }
  draw(px);
}

function draw(px) {
  if (current && px) current.style.setProperty("--sidepanel-w", Math.round(px) + "px");
  else if (current) current.style.removeProperty("--sidepanel-w");
  sync();
}

// For what wants more room than a form, such as a document: a width of its own,
// kept apart. An app sets what it starts at, in its styles:
// .sidepanel[data-width="document"] { --sidepanel-start: 42vw; }. "" is the shared one.
export function setPanelWidth(panel, name) {
  if (name) panel.setAttribute("data-width", name); else panel.removeAttribute("data-width");
  if (panel === current) draw(kept());
}

// The stylesheet holds it to what the window has room for, so what is kept is
// what was drawn. An edge that didn't move keeps the width from a wider window.
function settle(was) {
  if (current && current.offsetWidth !== was) keep(current.offsetWidth);
  else draw(kept());
}

// The edge's value for a screen reader, and the page out of reach under a
// panel that covers it.
function sync() {
  var content = document.querySelector(".content");
  if (!content) return;
  content.inert = pageCovered();
  if (!current) return;
  var style = getComputedStyle(current), grip = current.querySelector(".sidepanel-grip");
  var low = parseFloat(style.getPropertyValue("--narrowest"));
  var high = window.innerWidth - content.offsetLeft - parseFloat(style.getPropertyValue("--page-keeps"));
  grip.setAttribute("aria-valuemin", low);
  grip.setAttribute("aria-valuemax", Math.max(low, high));
  grip.setAttribute("aria-valuenow", current.offsetWidth);
}

function gripOf(e) {
  var grip = current && e.target.closest(".sidepanel-grip");
  return grip && current.contains(grip) ? grip : null;
}

document.addEventListener("pointerdown", function (e) {
  var grip = gripOf(e);
  if (!grip || e.button) return;
  e.preventDefault();
  grip.setPointerCapture(e.pointerId);
  var was = current.offsetWidth, from = e.clientX;
  function drag(ev) { draw(was + from - ev.clientX); }
  root.classList.add("is-widening");
  grip.addEventListener("pointermove", drag);
  grip.addEventListener("lostpointercapture", function () {
    grip.removeEventListener("pointermove", drag);
    root.classList.remove("is-widening");
    settle(was);
  }, { once: true });
});
document.addEventListener("keydown", function (e) {
  var step = { ArrowLeft: STEP, ArrowRight: -STEP }[e.key];
  if (!step || !gripOf(e)) return;
  e.preventDefault();
  var was = current.offsetWidth;
  draw(was + step);
  settle(was);
});
document.addEventListener("dblclick", function (e) { if (gripOf(e)) keep(0); });
window.addEventListener("resize", sync);
