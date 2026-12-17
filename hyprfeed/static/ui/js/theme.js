/* Light, dark or the system's choice. The inline script from ui/head.html
 * sets the theme before first paint; this keeps it in step afterwards, on
 * every page. A choice is saved to the account at data-theme-save on <html>,
 * when there is one, and kept in this browser for the signed-out pages. */
import { api } from "./api.js";

var root = document.documentElement;
var media = window.matchMedia("(prefers-color-scheme: dark)");

function applyTheme(pref) {
  root.setAttribute("data-theme-pref", pref);
  try { localStorage.setItem("theme-pref", pref); } catch (e) { /* private browsing */ }
  root.setAttribute("data-theme", pref === "system" ? (media.matches ? "dark" : "light") : pref);
}

function save(pref) {
  var url = root.getAttribute("data-theme-save");
  if (url) api(url, { theme: pref }).catch(function () {});
}

media.addEventListener("change", function () {
  if (root.getAttribute("data-theme-pref") === "system") applyTheme("system");
});

// The same switch in the topbar and the sidebar foot.
document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
  btn.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    var radio = document.querySelector('input[name="theme"][value="' + next + '"]');
    if (radio) radio.checked = true;
    save(next);
  });
});

document.querySelectorAll('input[name="theme"]').forEach(function (radio) {
  radio.addEventListener("change", function () {
    applyTheme(radio.value);
    save(radio.value);
  });
});
