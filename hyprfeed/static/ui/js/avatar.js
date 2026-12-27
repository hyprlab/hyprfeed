/* The profile picture: the picker in Settings > Account (avatar_picker() in
 * ui/avatar.html), and keeping every copy of the signed-in person's avatar on
 * the page in step with it. The picture is cropped to a centered square and
 * sent as a small JPEG, so a photo's size, format and location data never
 * leave the browser. */
import { api, setBusy, upload } from "./api.js";
import { toast, toastError } from "./toast.js";

var SIZE = 256;

function mine() {
  return document.querySelectorAll("#user-avatar, [data-my-avatar]");
}

// The initial under the picture, for an app to call when the name changes.
// Never set an avatar's textContent: that removes the picture.
export function showInitial(name) {
  mine().forEach(function (el) {
    var letter = document.createTextNode(name.charAt(0).toUpperCase());
    if (el.firstChild && el.firstChild.nodeType === Node.TEXT_NODE) el.replaceChild(letter, el.firstChild);
    else el.prepend(letter);
  });
}

// Without a URL, back to the initial.
function showPicture(url) {
  mine().forEach(function (el) {
    var img = el.querySelector("img");
    if (!url) {
      if (img) img.remove();
      return;
    }
    if (!img) {
      img = document.createElement("img");
      img.alt = "";
      el.appendChild(img);
    }
    img.src = url;
  });
}

function squareJpeg(file) {
  return createImageBitmap(file).then(function (bitmap) {
    var side = Math.min(bitmap.width, bitmap.height);
    var canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#FFFFFF";   // behind a transparent picture
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
    bitmap.close();
    return new Promise(function (resolve) { canvas.toBlob(resolve, "image/jpeg", 0.9); });
  }).catch(function () {
    throw new Error("That file can't be opened as a picture.");
  });
}

function setUpPicker(picker) {
  var input = picker.querySelector('input[type="file"]');
  var choose = picker.querySelector("[data-avatar-choose]");
  var clear = picker.querySelector("[data-avatar-clear]");

  choose.addEventListener("click", function () { input.click(); });
  input.addEventListener("change", function () {
    var file = input.files[0];
    if (!file) return;
    setBusy(choose, true);
    squareJpeg(file)
      .then(function (blob) { return upload(picker.getAttribute("data-avatar-save"), blob); })
      .then(function (data) {
        showPicture(data.url);
        clear.hidden = false;
        toast("Picture saved");
      })
      .catch(toastError)
      .finally(function () {
        setBusy(choose, false);
        input.value = "";   // so the same file can be chosen again
      });
  });
  clear.addEventListener("click", function () {
    api(picker.getAttribute("data-avatar-remove")).then(function () {
      showPicture(null);
      clear.hidden = true;
      choose.focus();
      toast("Picture removed");
    }).catch(toastError);
  });
}

document.querySelectorAll("[data-avatar-save]").forEach(setUpPicker);
