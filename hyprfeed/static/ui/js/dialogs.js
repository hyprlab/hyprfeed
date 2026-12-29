/* Every <dialog>: opening by [data-open], closing by [data-close], Escape or
 * a click on the backdrop. A dialog that needs setting up first registers it
 * with onOpen(). One that may have to stay open (unsaved changes) listens for
 * "closing" and cancels it. What is written in goes in the panel (panel.js). */
import { setSidebar } from "./sidebar.js";
import { releaseToast } from "./toast.js";

var openHooks = {};

// fn(dialog, section) runs before the dialog with this id opens.
export function onOpen(id, fn) { openHooks[id] = fn; }

export function openDialog(id, section) {
  var dialog = document.getElementById(id);
  if (!dialog || dialog.open) return;
  if (openHooks[id]) openHooks[id](dialog, section);
  setSidebar(false);
  dialog.showModal();
}

// Delegated, so buttons that arrive later (an empty state re-rendered by
// paging) open their dialog too.
document.addEventListener("click", function (e) {
  var btn = e.target.closest("[data-open]");
  if (btn) openDialog(btn.getAttribute("data-open"), btn.getAttribute("data-settings-section"));
});

// Every way of dismissing one (button, backdrop, Escape) comes through here.
export function closeDialog(dialog) {
  if (!dialog.dispatchEvent(new Event("closing", { cancelable: true }))) return;
  releaseToast(dialog);
  dialog.close();
}

export function markRestoring(d) {
  // Reappear in place: no entrance animation for one that never left.
  d.classList.add("is-restoring");
  setTimeout(function () { d.classList.remove("is-restoring"); }, 60);
}

// A click on a modal's ::backdrop is dispatched to the <dialog> itself, so
// target identity alone can't tell it from a click on the dialog's own
// padding, which is the dialog element too. Compare the pointer with the
// dialog's box (which follows the open/close transform) instead, and require
// the press to have started outside as well, so a text selection dragged out
// of a field doesn't dismiss it.
function hitOutside(dialog, e) {
  var r = dialog.getBoundingClientRect();
  if (!r.width || !r.height) return false;
  return e.clientX < r.left || e.clientX > r.right ||
         e.clientY < r.top || e.clientY > r.bottom;
}
function onBackdropClick(dialog, close) {
  var pressedOutside = false;
  dialog.addEventListener("pointerdown", function (e) {
    pressedOutside = e.target === dialog && hitOutside(dialog, e);
  });
  dialog.addEventListener("click", function (e) {
    var fromBackdrop = pressedOutside;
    pressedOutside = false;   // don't let a stale press arm a later click
    if (fromBackdrop && e.target === dialog && hitOutside(dialog, e)) close();
  });
}

document.querySelectorAll("dialog").forEach(function (dialog) {
  onBackdropClick(dialog, function () { closeDialog(dialog); });
  dialog.querySelectorAll("[data-close]").forEach(function (btn) {
    btn.addEventListener("click", function () { closeDialog(dialog); });
  });
  // Escape goes the same way, so "closing" applies. A handler that took Escape for itself (settings' Back) has prevented it;
  // a file input's own cancel bubbles up from inside and is not Escape.
  dialog.addEventListener("cancel", function (e) {
    if (e.target !== dialog || e.defaultPrevented) return;
    e.preventDefault();
    closeDialog(dialog);
  });
});
