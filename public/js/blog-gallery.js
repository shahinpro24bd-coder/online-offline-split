(function () {
  "use strict";
  document.querySelectorAll("[data-bl-gallery]").forEach(function (gallery) {
    var main = gallery.querySelector("[data-gallery-main]");
    var thumbs = Array.from(gallery.querySelectorAll("[data-gallery-thumb]"));
    var dialog = gallery.querySelector("dialog");
    var full = gallery.querySelector("[data-gallery-full]");
    var index = 0;
    if (!main || !dialog || !full || !thumbs.length) return;
    function select(next, scroll) {
      index = (next + thumbs.length) % thumbs.length;
      var thumb = thumbs[index];
      var image = thumb.querySelector("img");
      if (!image) return;
      main.src = image.src;
      main.alt = image.alt;
      full.src = image.src;
      full.alt = image.alt;
      gallery.querySelectorAll("[data-gallery-count]").forEach(function (counter) {
        counter.textContent = thumb.getAttribute("data-count") || "";
      });
      thumbs.forEach(function (button, n) { button.setAttribute("aria-pressed", String(n === index)); });
      if (scroll) {
        var rail = thumb.parentElement;
        if (rail) rail.scrollLeft = thumb.offsetLeft - rail.offsetLeft - rail.clientWidth / 2 + thumb.clientWidth / 2;
      }
    }
    thumbs.forEach(function (thumb, n) { thumb.addEventListener("click", function () { select(n, false); }); });
    gallery.querySelectorAll("[data-gallery-prev]").forEach(function (button) {
      button.addEventListener("click", function () { select(index - 1, true); });
    });
    gallery.querySelectorAll("[data-gallery-next]").forEach(function (button) {
      button.addEventListener("click", function () { select(index + 1, true); });
    });
    gallery.querySelector("[data-gallery-open]").addEventListener("click", function () {
      select(index, false);
      dialog.showModal();
      document.documentElement.classList.add("bl-lightbox-open");
    });
    gallery.querySelector("[data-gallery-close]").addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("close", function () { document.documentElement.classList.remove("bl-lightbox-open"); });
    dialog.addEventListener("click", function (event) { if (event.target === dialog) dialog.close(); });
    gallery.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        select(index + (event.key === "ArrowLeft" ? -1 : 1), true);
      }
    });
  });
})();