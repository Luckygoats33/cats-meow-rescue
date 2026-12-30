/* CapraFlo spam shield, browser side.
   Adds Cloudflare Turnstile and the time the form was open to every contact and sign-up request.
   Loads Cloudflare only when someone starts a form. If it is blocked or slow the form still sends. */
(function (w, d) {
  "use strict";
  if (w.CFGuard || !w.fetch) return;
  var KEY = "0x4AAAAAAHIvogx1UJYggxZf", API = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit", began = Date.now(), forms = [], last = null, loading = null;
  function load() {
    if (!loading) loading = new Promise(function (ok, no) {
      if (w.turnstile) return ok(w.turnstile);
      var s = d.createElement("script"); s.src = API; s.async = true;
      s.onload = function () { w.turnstile ? ok(w.turnstile) : no(); }; s.onerror = no; d.head.appendChild(s);
    });
    return loading;
  }
  function start(form) {
    if (!KEY || !form) return null;
    for (var i = 0; i < forms.length; i++) if (forms[i].form === form) return forms[i];
    var g = { form: form, token: "", failed: false, id: null, wait: [] }; forms.push(g);
    function settle() { g.wait.splice(0).forEach(function (f) { f(); }); }
    load().then(function (t) {
      var box = d.createElement("div"), btn = form === d.body ? null : form.querySelector('[type="submit"]'); box.className = "cf-guard";
      if (form === d.body) { box.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:2147483000"; form.appendChild(box); }
      else {
        var row = (btn && btn.parentNode) || form;
        if (/flex|grid/.test(getComputedStyle(row).display)) row.insertAdjacentElement("afterend", box); else if (btn) row.insertBefore(box, btn); else row.appendChild(box);
      }
      g.id = t.render(box, { sitekey: KEY, appearance: "interaction-only", "response-field": false,
        callback: function (v) { g.token = v; settle(); }, "expired-callback": function () { g.token = ""; },
        "error-callback": function () { g.failed = true; settle(); return true; } });
    }).catch(function () { g.failed = true; settle(); });
    return g;
  }
  function token() {
    var g = start(last); if (!g) return Promise.resolve("");
    return new Promise(function (ok) {
      var over = false, t = setTimeout(done, 8000);
      function done() { if (over) return; over = true; clearTimeout(t); var v = g.token; g.token = ""; ok(v);
        if (v && g.id != null) setTimeout(function () { try { w.turnstile.reset(g.id); } catch (e) {} }, 0); }
      if (g.token || g.failed) done(); else g.wait.push(done);
    });
  }
  function seen(e) { var t = e.target, f = t && t.closest && (t.closest("form") || (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) ? d.body : null)); if (f) { last = f; start(f); } }
  d.addEventListener("focusin", seen, true); d.addEventListener("submit", seen, true);
  var send = w.fetch;
  w.fetch = function (url, o) {
    var body;
    try { if (o && /^post$/i.test(o.method || "") && typeof o.body === "string" && /\/(contact|subscribe)$/.test(new URL(url, location.href).pathname)) body = JSON.parse(o.body); } catch (e) {}
    if (!body || typeof body !== "object" || /^(enrich|status)$/.test(body.action || "")) return send.apply(w, arguments);
    body._elapsed = Date.now() - began;
    return token().then(function (v) {
      if (v) body.cf_turnstile_token = v;
      var next = {}; for (var k in o) next[k] = o[k]; next.body = JSON.stringify(body);
      return send.call(w, url, next);
    });
  };
  w.CFGuard = { version: 1 };
})(window, document);

/* Cat's Meow form transport: POSTs JSON to the Cloudflare Worker (POST /api/contact).
   Default API: https://cats-meow-api.calluncgta-ask.workers.dev
   Override for testing: add ?api=http://127.0.0.1:PORT to any page URL (kept for the browser session). */
(function () {
  var DEFAULT_API = "https://cats-meow-api.calluncgta-ask.workers.dev";
  function okOverride(u) {
    try {
      var x = new URL(u);
      if (x.protocol === "https:" && /\.workers\.dev$/.test(x.hostname)) return true;
      return x.hostname === "localhost" || x.hostname === "127.0.0.1";
    } catch (e) { return false; }
  }
  function apiBase() {
    try {
      var q = new URLSearchParams(location.search).get("api");
      if (q && okOverride(q)) { sessionStorage.setItem("cmcr_api", q); return q.replace(/\/+$/, ""); }
      var s = sessionStorage.getItem("cmcr_api");
      if (s && okOverride(s)) return s.replace(/\/+$/, "");
    } catch (e) {}
    return DEFAULT_API;
  }
  window.cmcrSubmit = function (payload, form) {
    var o = {};
    for (var k in payload) if (Object.prototype.hasOwnProperty.call(payload, k) && typeof payload[k] === "string") o[k] = payload[k];
    o.form_name = (form && form.id) || "contact-form";
    o.page = location.pathname;
    if (typeof o._honey !== "string") o._honey = "";
    return fetch(apiBase() + "/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(o)
    });
  };
})();
