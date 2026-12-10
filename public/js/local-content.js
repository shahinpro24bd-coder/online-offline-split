/* Site helpers for admin panel data.
   Page text and images edited in /admin are rendered on the server. This file
   applies the saved contact links and sends appointment requests to the
   admin inbox. */
(function () {
  "use strict";

  function applyContact() {
    var c = window.__SITE_CONTACT__;
    if (!c) return;
    var digits = function (v) { return String(v || "").replace(/[^0-9]/g, ""); };
    if (c.phone) {
      document.querySelectorAll('a[href^="tel:"]').forEach(function (a) {
        a.setAttribute("href", "tel:+" + digits(c.phone));
      });
    }
    if (c.email) {
      document.querySelectorAll('a[href^="mailto:"]').forEach(function (a) {
        a.setAttribute("href", "mailto:" + c.email);
      });
    }
    if (c.whatsapp) {
      document.querySelectorAll('a[href*="wa.me/"]').forEach(function (a) {
        var rest = (a.getAttribute("href") || "").split("wa.me/")[1] || "";
        var q = rest.indexOf("?") >= 0 ? rest.slice(rest.indexOf("?")) : "";
        a.setAttribute("href", "https://wa.me/" + digits(c.whatsapp) + q);
      });
    }
    if (c.facebook) {
      document.querySelectorAll('a[href*="facebook.com"]').forEach(function (a) {
        a.setAttribute("href", c.facebook);
      });
    }
  }

  var lastSent = { phone: "", at: 0 };
  function onRequestClick(e) {
    if (window.__SITE_EDIT__) return;
    var btn = e.target && e.target.closest && e.target.closest("#appo13 .appo8, #appo13 button[type=submit]");
    if (!btn) return;
    var val = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ""; };
    var name = val("appo14");
    var phone = val("appo15");
    if (!name || !phone) return;
    var now = Date.now();
    if (lastSent.phone === phone && now - lastSent.at < 5000) return;
    lastSent = { phone: phone, at: now };
    try {
      fetch("/api/public/appointment-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          name: name.slice(0, 120),
          phone: phone.slice(0, 40),
          date: val("appo16").slice(0, 40),
          message: val("appo17").slice(0, 2000),
          page: location.pathname.slice(0, 200),
        }),
      }).catch(function () {});
    } catch (err) {}
  }
  document.addEventListener("click", onRequestClick, true);

  window.__applyLocalContent__ = applyContact;
  applyContact();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", applyContact);
})();
