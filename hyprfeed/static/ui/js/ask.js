/* A question before an action that can't be undone, in the kit's own
 * window rather than the browser's confirm(). Where the action can be undone,
 * do it and offer Undo instead.
 *
 *   ask({ title: "Delete this user?", text: "Their records go too.",
 *         action: "Delete", danger: true }).then(function (yes) { ... });
 *
 * The window is made on first use and never comes back after a reload. */
import { closeDialog } from "./dialogs.js";

var dialog, answer;

function make() {
  dialog = document.createElement("dialog");
  dialog.className = "modal";
  dialog.id = "ask-modal";
  dialog.setAttribute("data-restore", "off");
  dialog.setAttribute("aria-labelledby", "ask-title");
  dialog.innerHTML =
    '<div class="modal-head"><h3 id="ask-title"></h3></div>' +
    '<div class="modal-body"><p class="hint" id="ask-text"></p></div>' +
    '<div class="modal-foot"><span class="spacer"></span>' +
    '<button type="button" class="btn btn--quiet" data-answer="no">Cancel</button>' +
    '<button type="button" class="btn" data-answer="yes"></button></div>';
  dialog.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-answer]");
    if (btn) settle(btn.getAttribute("data-answer") === "yes");
  });
  // Escape, or anything else that closes it, is a no.
  dialog.addEventListener("close", function () { settle(false); });
  document.body.appendChild(dialog);
}

function settle(yes) {
  var done = answer;
  answer = null;
  if (dialog.open) closeDialog(dialog);
  if (done) done(yes);
}

export function ask(opts) {
  if (!dialog) make();
  if (answer) settle(false);
  dialog.querySelector("#ask-title").textContent = opts.title;
  var text = dialog.querySelector("#ask-text");
  text.textContent = opts.text || "";
  text.hidden = !opts.text;
  var yes = dialog.querySelector('[data-answer="yes"]');
  yes.textContent = opts.action || "OK";
  yes.className = "btn " + (opts.danger ? "btn--danger" : "btn--primary");
  return new Promise(function (resolve) {
    answer = resolve;
    dialog.showModal();
    yes.focus();
  });
}
