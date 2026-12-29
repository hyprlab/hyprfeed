/* The UI kit gallery (ui/gallery.html): its live examples, the values it
 * reads from the page (type metrics, tokens, breakpoints, stylesheets), the
 * theme preview in the dock, and the sidebar row for the section in view.
 * Nothing here runs on a page without the gallery. */
import { setBusy } from "./api.js";
import { ask } from "./ask.js";
import { drawPalette } from "./palette.js";
import { setSidebar } from "./sidebar.js";
import { toast } from "./toast.js";

var root = document.documentElement;
var sections = document.querySelectorAll("[data-gallery-section]");

function px(value) { return parseFloat(value) || 0; }

// "15px / 1.55 · 400 · -0.02em", from the element the caption names.
function measure() {
  document.querySelectorAll("[data-gallery-measure]").forEach(function (out) {
    var stage = out.closest("figure").querySelector(".gal-stage");
    var sel = out.getAttribute("data-gallery-measure");
    var el = sel ? stage.querySelector(sel) : stage.firstElementChild;
    var cs = getComputedStyle(el), size = px(cs.fontSize);
    var line = cs.lineHeight === "normal" ? "normal" : (px(cs.lineHeight) / size).toFixed(2);
    var track = cs.letterSpacing === "normal" ? "0" : (px(cs.letterSpacing) / size).toFixed(3) + "em";
    out.textContent = size + "px / " + line + " · " + cs.fontWeight + " · " + track +
      (cs.textTransform === "uppercase" ? " · capitals" : "");
  });
}

function readTokens() {
  var style = getComputedStyle(root);
  document.querySelectorAll("[data-gallery-token]").forEach(function (el) {
    el.textContent = style.getPropertyValue(el.getAttribute("data-gallery-token")).trim();
  });
}

// The dock's pair shows the page in either theme, without saving a choice.
function syncPreview() {
  document.querySelectorAll("[data-gallery-theme]").forEach(function (btn) {
    var on = btn.getAttribute("data-gallery-theme") === root.getAttribute("data-theme");
    btn.classList.toggle("is-active", on);
    btn.setAttribute("aria-pressed", String(on));
  });
}

function watchMedia() {
  document.querySelectorAll("[data-gallery-media]").forEach(function (li) {
    var mq = window.matchMedia(li.getAttribute("data-gallery-media"));
    var set = function () { li.classList.toggle("is-active", mq.matches); };
    mq.addEventListener("change", set);
    set();
  });
  var size = document.querySelector("[data-gallery-viewport]");
  var show = function () { size.textContent = window.innerWidth + " × " + window.innerHeight + "px"; };
  window.addEventListener("resize", show);
  show();
}

function listSheets() {
  var list = document.querySelector("[data-gallery-sheets]");
  Array.prototype.forEach.call(document.styleSheets, function (sheet) {
    if (!sheet.href) return;
    var rules = Array.prototype.slice.call(sheet.cssRules);
    var layered = rules.some(function (r) { return r.constructor.name === "CSSLayerBlockRule"; });
    var plain = rules.some(function (r) { return r.constructor.name === "CSSStyleRule"; });
    var li = document.createElement("li");
    li.textContent = new URL(sheet.href).pathname.replace(/^.*\/static\//, "") + ": " +
      (layered ? (plain ? "@layer kit, and unlayered" : "@layer kit") : "unlayered");
    list.appendChild(li);
  });
}

// The sidebar row for the last section whose top has passed under the topbar.
function spy() {
  var line = px(getComputedStyle(root).getPropertyValue("--topbar-h")) + 40, current = sections[0];
  sections.forEach(function (s) { if (s.getBoundingClientRect().top <= line) current = s; });
  document.querySelectorAll("[data-gallery-nav]").forEach(function (row) {
    row.classList.toggle("is-active", row.getAttribute("data-gallery-nav") === current.getAttribute("data-gallery-section"));
  });
}

var TOASTS = {
  plain: function () { toast("Default view saved"); },
  undo: function () { toast("Record deleted", "Undo", function () { toast("Record restored"); }); },
  error: function () { toast("Can't reach the server.", null, null, true); }
};

function askDemo(danger) {
  ask(danger
    ? { title: "Delete this user?", text: "Their records go too. This can't be undone.", action: "Delete", danger: true }
    : { title: "Send the invitation?", text: "It goes to ada@example.com.", action: "Send" }
  ).then(function (yes) { toast(yes ? "Answered yes" : "Answered no"); });
}

function busyDemo(btn) {
  setBusy(btn, true);
  setTimeout(function () { setBusy(btn, false); }, 2000);
}

function onClick(e) {
  var el = e.target.closest("[data-gallery-toast], [data-gallery-ask], [data-gallery-busy], [data-gallery-play], [data-gallery-theme], [data-gallery-nav]");
  if (!el) return;
  if (el.hasAttribute("data-gallery-toast")) TOASTS[el.getAttribute("data-gallery-toast")]();
  else if (el.hasAttribute("data-gallery-ask")) askDemo(el.getAttribute("data-gallery-ask") === "danger");
  else if (el.hasAttribute("data-gallery-busy")) busyDemo(el);
  else if (el.hasAttribute("data-gallery-play")) el.parentNode.querySelector("[data-gallery-track]").classList.toggle("is-moved");
  else if (el.hasAttribute("data-gallery-theme")) root.setAttribute("data-theme", el.getAttribute("data-gallery-theme"));
  else setSidebar(false);
}

// The demo panel is written with the other examples, and belongs in the shell.
function placePanel() {
  var panel = document.getElementById("gal-panel"), shell = document.querySelector(".shell");
  if (panel && shell) shell.appendChild(panel);
}

if (sections.length) {
  placePanel();
  drawPalette();
  measure();
  readTokens();
  syncPreview();
  watchMedia();
  listSheets();
  spy();
  document.addEventListener("click", onClick);
  // The examples' forms go nowhere.
  document.addEventListener("submit", function (e) {
    if (e.target.closest("[data-gallery-section]")) e.preventDefault();
  });
  window.addEventListener("scroll", spy, { passive: true });
  new MutationObserver(function () { syncPreview(); readTokens(); })
    .observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  // Inter may arrive after the first measure.
  document.fonts.ready.then(measure);
}
