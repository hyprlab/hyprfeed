/* What was open comes back.
 *
 * Refreshing the page brings back the dialog that was open, as it was: the
 * settings section and its scroll. (What the content pane shows, a search or
 * an open record, is in the URL, so it comes back with the page.)
 * It is the default for every <dialog>, including ones added later: one with
 * nothing to remember simply reopens. Only a reload restores a dialog;
 * arriving at the page any other way starts clean.
 *
 * The panel beside the page (panel.js) stays open from page to page too, since
 * the page is in use next to it: following a link must not lose what is
 * half-typed. It goes when it is closed, or with the shell, at sign-in.
 *
 * data-restore="off" on either keeps it from coming back. sessionStorage keeps
 * both to this tab. One with state registers remember(id, {save, restore});
 * restore opens it and puts the state back.
 */
import { markRestoring } from "./dialogs.js";
import { openDialogElement } from "./dom.js";
import { openPanel, openPanelElement } from "./panel.js";

var DIALOG_KEY = "app-dialog", PANEL_KEY = "app-panel";
var memory = {};
var topDialog = null;
var panelElsewhere = false;   // the one remembered isn't on this page

export function remember(id, pair) { memory[id] = pair; }

function read(key) {
  try { return JSON.parse(sessionStorage.getItem(key) || "null"); } catch (_) { return null; }
}
function write(key, value) {
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(value)); else sessionStorage.removeItem(key);
  } catch (_) {}
}

function comesBack(el) { return el.getAttribute("data-restore") !== "off"; }

function describe(el) {
  var pair = memory[el.id];
  return { id: el.id, path: location.pathname, state: pair && pair.save ? pair.save(el) : null };
}

function rememberDialog() {
  write(DIALOG_KEY, topDialog && topDialog.open && comesBack(topDialog) ? describe(topDialog) : null);
}

function rememberPanel() {
  var panel = openPanelElement();
  if (panel) panelElsewhere = false;
  if (!panelElsewhere) write(PANEL_KEY, panel && comesBack(panel) ? describe(panel) : null);
}

function takeDialog() {
  var navEntry = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || {};
  var remembered = read(DIALOG_KEY);
  write(DIALOG_KEY, null);
  if (navEntry.type !== "reload" || !remembered || remembered.path !== location.pathname) return null;
  return remembered;
}

function watchDialogs() {
  var watcher = new MutationObserver(function (records) {
    records.forEach(function (r) {
      if (r.target.open) topDialog = r.target;
      else if (topDialog === r.target) topDialog = openDialogElement();
    });
    rememberDialog();
  });
  document.querySelectorAll("dialog[id]").forEach(function (d) {
    watcher.observe(d, { attributes: true, attributeFilter: ["open"] });
  });
  // The latest draft, section and scroll are read as the page goes away.
  window.addEventListener("pagehide", function () { rememberDialog(); rememberPanel(); });
}

function reopen(el, remembered, open) {
  if (!comesBack(el)) return;
  var pair = memory[el.id] || {};
  markRestoring(el);
  if (pair.restore) pair.restore(el, remembered.state || {});
  else open(el);
}

function reopenPanel() {
  var remembered = read(PANEL_KEY);
  if (!remembered) return;
  if (!document.querySelector(".shell")) { write(PANEL_KEY, null); return; }
  var panel = document.getElementById(remembered.id);
  panelElsewhere = !panel;
  if (panel) reopen(panel, remembered, function () { openPanel(panel.id); });
}

// Called once, after every module has registered.
export function restoreDialogs() {
  var remembered = takeDialog();
  var dialog = remembered && document.getElementById(remembered.id);
  watchDialogs();
  reopenPanel();
  if (dialog && dialog.tagName === "DIALOG") reopen(dialog, remembered, function () { dialog.showModal(); });
}
