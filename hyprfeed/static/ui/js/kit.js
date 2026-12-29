/* The UI kit's behavior, in the order it sets up: the theme, the sidebar
 * drawer, every <dialog>, the panel beside the page, the settings window,
 * dropdown menus, popovers and the profile picture. An app's entry module
 * imports this first, then its own modules, and calls restoreDialogs()
 * (restore.js) last, once every dialog and panel has registered what it
 * remembers across a reload.
 *
 * The kit is synced from Hyprapp (hyprlab/hyprapp); change it there, never
 * in an app. */
import "./theme.js";
import "./sidebar.js";
import "./dialogs.js";
import "./panel.js";
import "./settings.js";
import "./menus.js";
import "./popover.js";
import "./avatar.js";
