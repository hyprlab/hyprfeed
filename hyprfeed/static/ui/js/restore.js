/* Dialogs survive a reload.
 *
 * Refreshing the page brings back the dialog that was open, as it was: the
 * settings section and its scroll, a half-typed record. (What the content
 * pane shows, a search or an open record, is in the URL, so it comes back
 * with the page.)
 * It is the default for every <dialog>, including ones added later: one with
 * nothing to remember simply reopens. Add data-restore="off" to a dialog that
 * must not come back. Only a reload restores; arriving at the page any other
 * way starts clean. sessionStorage keeps it to this tab.
 *
 * A dialog with state registers remember(id, {save, restore}).
 */
import { markRestoring } from "./dialogs.js";
import { openDialogElement } from "./dom.js";

var RESTORE_KEY = "app-dialog";
var memory = {};
var topDialog = null;

export function remember(id, pair) { memory[id] = pair; }

function rememberDialog() {
  try {
    // A dialog in its exit animation is already closed as far as a person knows.
    if (!topDialog || !topDialog.open || topDialog.classList.contains("is-closing") ||
        topDialog.getAttribute("data-restore") === "off") {
      sessionStorage.removeItem(RESTORE_KEY);
      return;
    }
    var pair = memory[topDialog.id];
    sessionStorage.setItem(RESTORE_KEY, JSON.stringify({
      id: topDialog.id,
      path: location.pathname,
      state: pair && pair.save ? pair.save(topDialog) : null
    }));
  } catch (_) {}
}

function takeRemembered() {
  var navEntry = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || {};
  var remembered = null;
  try { remembered = JSON.parse(sessionStorage.getItem(RESTORE_KEY) || "null"); } catch (_) {}
  try { sessionStorage.removeItem(RESTORE_KEY); } catch (_) {}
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
  window.addEventListener("pagehide", rememberDialog);
}

function reopen(remembered) {
  var dialog = document.getElementById(remembered.id);
  var pair = memory[remembered.id] || {};
  if (!dialog || dialog.tagName !== "DIALOG" || dialog.getAttribute("data-restore") === "off") return;
  markRestoring(dialog);
  if (pair.restore) pair.restore(dialog, remembered.state || {});
  else dialog.showModal();
}

// Called once, after every module has registered.
export function restoreDialogs() {
  var remembered = takeRemembered();
  watchDialogs();
  if (remembered) reopen(remembered);
}
