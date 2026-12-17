/* The gallery's palette (ui/gallery/colors.html): each theme's tokens read
 * from the page, so an app's overrides show; the swatches, values and
 * contrast ratios drawn from them; and rows for any color token the list
 * leaves out. */
var root = document.documentElement;
var THEMES = ["light", "dark"];
var probe = document.createElement("span");

// Every custom property set on the root or a theme, in every stylesheet.
function rootTokens() {
  var names = new Set();
  function walk(rules) {
    Array.prototype.forEach.call(rules, function (rule) {
      if (rule.selectorText === undefined && rule.cssRules) walk(rule.cssRules);   // @layer, @media
      if (!/^(:root|html)\b/.test(rule.selectorText || "")) return;
      for (var i = 0; i < rule.style.length; i++) {
        if (rule.style[i].startsWith("--")) names.add(rule.style[i]);
      }
    });
  }
  Array.prototype.forEach.call(document.styleSheets, function (sheet) {
    try { walk(sheet.cssRules); } catch (_) { /* another origin's sheet */ }
  });
  return Array.from(names);
}

// Each token's value in each theme, by switching the page's theme and back
// before it can paint.
function readThemes(names) {
  var shown = root.getAttribute("data-theme"), values = {};
  THEMES.forEach(function (theme) {
    root.setAttribute("data-theme", theme);
    var style = getComputedStyle(root);
    values[theme] = {};
    names.forEach(function (name) { values[theme][name] = style.getPropertyValue(name).trim(); });
  });
  root.setAttribute("data-theme", shown);
  return values;
}

// [r, g, b, a] with r, g and b in 0 to 255, whatever form the color is in.
function rgba(value) {
  probe.style.color = "";
  probe.style.color = value;
  var parts = (getComputedStyle(probe).color.match(/[\d.]+/g) || []).map(Number);
  if (/^color\(/.test(getComputedStyle(probe).color)) {
    parts = [parts[0] * 255, parts[1] * 255, parts[2] * 255, parts[3]];
  }
  return [parts[0], parts[1], parts[2], parts[3] === undefined ? 1 : parts[3]];
}

function over(top, under) {
  var a = top[3];
  return [0, 1, 2].map(function (i) { return top[i] * a + under[i] * (1 - a); }).concat(1);
}

function luminance(c) {
  var lin = c.slice(0, 3).map(function (v) {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export function contrast(fg, bg, page) {
  var under = over(bg, page), a = luminance(over(fg, under)) + 0.05, b = luminance(under) + 0.05;
  return Math.max(a, b) / Math.min(a, b);
}

function hex(c) {
  var out = "#" + c.slice(0, 3).map(function (v) { return Math.round(v).toString(16).padStart(2, "0"); }).join("");
  return c[3] < 1 ? out + " at " + Math.round(c[3] * 100) + "%" : out;
}

function isColor(value) { return !!value && CSS.supports("color", value); }

// A row for a token the template doesn't list: its name, then a cell per theme.
function addRow(table, name) {
  var label = document.createElement("div");
  label.innerHTML = '<code class="gal-tok-name"></code>';
  label.firstChild.textContent = name;
  table.appendChild(label);
  THEMES.forEach(function (theme) {
    var cell = document.createElement("div");
    cell.className = "gal-cell";
    cell.setAttribute("data-gallery-theme-cell", theme);
    cell.innerHTML = '<span class="gal-sw"></span><span class="gal-val"></span>';
    cell.firstChild.style.background = "var(" + name + ")";
    cell.lastChild.setAttribute("data-token-value", name);
    table.appendChild(cell);
  });
}

function addUnlisted(names, values) {
  var box = document.querySelector("[data-gallery-extra]");
  if (!box) return;
  var listed = new Set(Array.prototype.map.call(document.querySelectorAll("[data-token]"), function (el) {
    return el.getAttribute("data-token");
  }));
  var extra = names.filter(function (n) { return !listed.has(n) && THEMES.some(function (t) { return isColor(values[t][n]); }); });
  extra.forEach(function (name) { addRow(box.querySelector("[data-gallery-extra-rows]"), name); });
  box.hidden = !extra.length;
}

// Each theme's cell takes that theme's tokens, so var() inside it reads them.
function fillCell(cell, values) {
  Object.keys(values).forEach(function (name) { cell.style.setProperty(name, values[name]); });
  cell.querySelectorAll("[data-token-value]").forEach(function (el) {
    var value = values[el.getAttribute("data-token-value")] || "";
    el.textContent = /^#[\da-f]+$/i.test(value) || !isColor(value) ? value : value + " = " + hex(rgba(value));
  });
  cell.querySelectorAll("td[data-fg]").forEach(function (td) {
    var ratio = contrast(rgba(values[td.getAttribute("data-fg")]), rgba(values[td.getAttribute("data-bg")]), rgba(values["--bg"]));
    td.lastChild.textContent = ratio.toFixed(1) + ":1";
    td.classList.toggle("is-low", ratio < parseFloat(td.getAttribute("data-min")));
  });
}

export function drawPalette() {
  if (!document.querySelector("[data-gallery-palette]")) return;
  probe.hidden = true;
  document.body.appendChild(probe);
  var names = rootTokens(), values = readThemes(names);
  addUnlisted(names, values);
  document.querySelectorAll("[data-gallery-theme-cell]").forEach(function (cell) {
    fillCell(cell, values[cell.getAttribute("data-gallery-theme-cell")]);
  });
}
