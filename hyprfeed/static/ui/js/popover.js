/* Popovers: a panel that opens from a button and points at it. The markup
 * is the browser's own, from popover() in ui/popover.html:
 * <button popovertarget="id"> opens <div class="popover" id="id" popover>,
 * and the browser closes it on Escape, a click outside, or another opening.
 * This only places it, 8px from its button on the side data-side asks
 * for: below (the default), above, left or right. Without room there it
 * goes to the opposite side, then below or above. Below or above, it is
 * centered on the button; left or right, level with it; either way kept
 * 8px inside the window, its pointer (--pointer-x or --pointer-y) at the
 * button's center, and .is-above, .is-left or .is-right on it. With
 * data-anchor, a selector for a card around the button, it is placed from
 * that card and made as wide as it, its pointer still at the button. An
 * open one follows its button on scroll and resize. One opened from a script
 * (showPopover()) with no button in the page stays where the browser puts
 * it, in the middle of the window.
 *
 * The kit is synced from Hyprapp (hyprlab/hyprapp); change it there, never
 * in an app. */
const GAP = 8; // from the button, and from the window's edges
const CORNER = 23; // the pointer's center from the popover's corners: past their curve
const open = new Map(); // an open popover and its button
let pressed = null; // the last button that opens a popover

const OPPOSITE = { below: "above", above: "below", left: "right", right: "left" };

const clamp = (value, low, high) => Math.max(low, Math.min(value, high));

// The box of the card it opens from, if it has one, whose width it takes.
function anchorBox(pop, btn) {
  const card = pop.dataset.anchor && btn.closest(pop.dataset.anchor);
  if (!card) return null;
  const box = card.getBoundingClientRect();
  pop.style.width = `${box.width}px`;
  return box;
}

function place(pop, btn) {
  const button = btn.getBoundingClientRect();
  const b = anchorBox(pop, btn) ?? button; // first: it can change the height
  const width = pop.offsetWidth;
  const height = pop.offsetHeight;
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const room = {
    below: b.bottom + GAP + height <= vh - GAP,
    above: b.top - GAP - height >= GAP,
    right: b.right + GAP + width <= vw - GAP,
    left: b.left - GAP - width >= GAP,
  };
  // The side asked for, else its opposite, else below or above it.
  const want = OPPOSITE[pop.dataset.side] ? pop.dataset.side : "below";
  const side = [want, OPPOSITE[want], "below", "above"].find((s) => room[s]) ?? want;
  let left, top;
  if (side === "below" || side === "above") {
    const center = button.left + button.width / 2;
    left = clamp(b.left + b.width / 2 - width / 2, GAP, vw - width - GAP);
    top = side === "below" ? b.bottom + GAP : b.top - GAP - height;
    pop.style.setProperty("--pointer-x", `${clamp(center - left, CORNER, width - CORNER)}px`);
  } else {
    const middle = button.top + button.height / 2;
    top = clamp(b.top + b.height / 2 - height / 2, GAP, vh - height - GAP);
    left = side === "right" ? b.right + GAP : b.left - GAP - width;
    pop.style.setProperty("--pointer-y", `${clamp(middle - top, CORNER, height - CORNER)}px`);
  }
  for (const s of ["above", "left", "right"]) pop.classList.toggle(`is-${s}`, side === s);
  Object.assign(pop.style, { inset: "auto", left: `${left}px`, top: `${top}px` });
}

function buttonFor(pop) {
  if (pressed?.getAttribute("popovertarget") === pop.id) return pressed;
  return document.querySelector(`[popovertarget="${CSS.escape(pop.id)}"]:not([popovertargetaction="hide"])`);
}

document.addEventListener(
  "click",
  (e) => {
    const btn = e.target.closest?.("[popovertarget]");
    if (btn) pressed = btn;
  },
  true,
);

// Before it shows, so it is placed by the first frame it is drawn in.
document.addEventListener(
  "beforetoggle",
  (e) => {
    const pop = e.target;
    if (!pop.classList?.contains("popover")) return;
    if (e.newState !== "open") {
      open.delete(pop);
      return;
    }
    const btn = buttonFor(pop);
    if (!btn) return;
    open.set(pop, btn);
    requestAnimationFrame(() => open.has(pop) && place(pop, btn));
  },
  true,
);

// Escape closes the popover and nothing else. Left to the browser, the page's
// own Escape (the drawer, an open record) would act on the same press.
document.addEventListener(
  "keydown",
  (e) => {
    const last = [...open.keys()].at(-1);
    if (e.key !== "Escape" || !last) return;
    e.preventDefault();
    e.stopPropagation();
    last.hidePopover();
  },
  true,
);

function follow() {
  for (const [pop, btn] of open) place(pop, btn);
}
window.addEventListener("resize", follow);
document.addEventListener("scroll", follow, { capture: true, passive: true });
