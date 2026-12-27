/* Settings > Account: the profile picture, which the UI kit's avatar.js runs,
 * and the name. A module, unlike hyprfeed.js, so it can use the kit's own. */
import { api } from "../ui/js/api.js";
import { showInitial } from "../ui/js/avatar.js";
import { toast, toastError } from "../ui/js/toast.js";

var acctName = document.getElementById("acct-name");
var nameEl = document.getElementById("user-name");
var emailEl = document.getElementById("user-email");

// The sidebar's account card follows the name: the email stands in for it.
acctName.addEventListener("change", function () {
  var value = acctName.value.trim();
  api("/settings", { name: value }).then(function () {
    toast("Name saved");
    nameEl.textContent = value || emailEl.textContent;
    emailEl.hidden = !value;
    showInitial(nameEl.textContent);
  }).catch(toastError);
});
