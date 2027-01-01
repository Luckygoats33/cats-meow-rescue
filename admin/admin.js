/* Cat's Meow admin. Token stays in sessionStorage only. */
(() => {
  "use strict";
  const API = "https://cats-meow-api.calluncgta-ask.workers.dev";
  const KEY = "cmcr_admin_token";
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const FORM_LABELS = {
    "contact-form": "Contact subject",
    "adopt-form": "Adoption inquiry",
    "page-nl-form": "Newsletter",
    "nl-form": "Newsletter popup",
  };
  let token = null;
  let messages = [];
  let mockMode = false;
  const filters = { form: "all", status: "all", q: "" };

  function keep(value) {
    token = value || null;
    try {
      if (token) sessionStorage.setItem(KEY, token);
      else sessionStorage.removeItem(KEY);
    } catch (e) { /* private mode */ }
  }

  function when(value) {
    const raw = String(value || "");
    const d = new Date(/T|Z$/.test(raw) ? raw : raw.replace(" ", "T") + "Z");
    if (isNaN(d)) return raw;
    return d.toLocaleString("en-US", {
      timeZone: "America/Los_Angeles",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }) + " PT";
  }

  function parsePayload(row) {
    if (!row) return {};
    if (row.payload && typeof row.payload === "object") return row.payload;
    if (typeof row.payload_json === "string" && row.payload_json) {
      try { return JSON.parse(row.payload_json); } catch (e) { return {}; }
    }
    return {};
  }

  function formType(row) {
    const name = row.form_name || parsePayload(row).form_name || "";
    return FORM_LABELS[name] || name || "Unknown form";
  }

  function subjectOf(row) {
    const payload = parsePayload(row);
    return row.subject || payload.subject || "";
  }

  function normalize(row) {
    const payload = parsePayload(row);
    return {
      id: row.id,
      form_name: row.form_name || payload.form_name || "",
      form_label: formType(row),
      subject: subjectOf(row),
      name: row.name || payload.name || "",
      email: row.email || payload.email || "",
      phone: row.phone || payload.phone || "",
      message: row.message || payload.message || payload.why || "",
      status: String(row.status || "new").toLowerCase(),
      created_at: row.created_at || row.createdAt || "",
      payload: payload,
    };
  }

  function extractMessages(data) {
    if (Array.isArray(data)) return data;
    if (!data || typeof data !== "object") return [];
    if (Array.isArray(data.messages)) return data.messages;
    if (Array.isArray(data.results)) return data.results;
    if (Array.isArray(data.data)) return data.data;
    return [];
  }

  async function api(path) {
    let response;
    try {
      response = await fetch(API + path, {
        method: "GET",
        cache: "no-store",
        headers: {
          Accept: "application/json",
          Authorization: "Bearer " + token,
        },
      });
    } catch (e) {
      throw new Error("Could not reach the server. Check your connection and try again.");
    }
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) {
      const err = new Error(data.message || "Unauthorized.");
      err.status = 401;
      throw err;
    }
    if (!response.ok || data.success === false) {
      throw new Error(data.message || ("Request failed (" + response.status + ")."));
    }
    return data;
  }

  function signedOut(note, bad) {
    keep(null);
    messages = [];
    mockMode = false;
    $("#app").classList.add("hidden");
    $("#login").classList.remove("hidden");
    const msg = $("#loginMsg");
    msg.textContent = note || "";
    msg.classList.toggle("err", !!bad);
  }

  function toast(text) {
    const el = $("#toast");
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2800);
  }

  function visibleRows() {
    return messages.filter((row) => {
      if (filters.form !== "all" && row.form_name !== filters.form) return false;
      if (filters.status !== "all" && row.status !== filters.status) return false;
      if (filters.q) {
        const hay = [row.name, row.email, row.phone, row.message, row.subject, row.form_label, row.status].join(" ").toLowerCase();
        if (!hay.includes(filters.q.toLowerCase())) return false;
      }
      return true;
    });
  }

  function csvCell(value) {
    const text = String(value ?? "");
    return /[",\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  }

  function exportCsv() {
    const rows = visibleRows();
    if (!rows.length) return toast("Nothing to export");
    const heads = ["Date (PT)", "Form type", "Subject", "Name", "Email", "Phone", "Message", "Status"];
    const body = rows.map((row) => [when(row.created_at), row.form_label, row.subject, row.name, row.email, row.phone, row.message, row.status]);
    const blob = new Blob(["\ufeff" + [heads, ...body].map((line) => line.map(csvCell).join(",")).join("\r\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "cats-meow-messages-" + new Date().toLocaleDateString("en-CA") + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function statsHtml() {
    const counts = { all: messages.length, neu: 0, contact: 0, adopt: 0, news: 0 };
    messages.forEach((row) => {
      if (row.status === "new") counts.neu += 1;
      if (row.form_name === "contact-form") counts.contact += 1;
      if (row.form_name === "adopt-form") counts.adopt += 1;
      if (row.form_name === "page-nl-form" || row.form_name === "nl-form") counts.news += 1;
    });
    return `<div class="grid g4">
      <div class="card stat"><div class="l">All messages</div><div class="v">${counts.all}</div></div>
      <div class="card stat"><div class="l">New</div><div class="v">${counts.neu}</div></div>
      <div class="card stat"><div class="l">Contact / adopt</div><div class="v">${counts.contact + counts.adopt}</div></div>
      <div class="card stat"><div class="l">Newsletter</div><div class="v">${counts.news}</div></div>
    </div>`;
  }

  function tableHtml(rows) {
    if (!rows.length) return `<div class="card"><p class="muted">No submissions match these filters.</p></div>`;
    const body = rows.map((row) => {
      const who = row.name || row.email || "No name";
      return `<tr class="click" data-id="${esc(row.id)}">
        <td data-label="Date">${esc(when(row.created_at))}</td>
        <td data-label="Form">${esc(row.form_label)}${row.subject ? `<div class="muted">${esc(row.subject)}</div>` : ""}</td>
        <td data-label="Name"><b>${esc(who)}</b></td>
        <td data-label="Email">${esc(row.email)}</td>
        <td data-label="Phone">${esc(row.phone)}</td>
        <td data-label="Message">${esc(row.message).slice(0, 140)}</td>
        <td data-label="Status"><span class="badge b-${esc(row.status)}">${esc(row.status)}</span></td>
      </tr>`;
    }).join("");
    return `<div class="card"><table class="t"><thead><tr>
      <th>Date</th><th>Form type</th><th>Name</th><th>Email</th><th>Phone</th><th>Message</th><th>Status</th>
    </tr></thead><tbody>${body}</tbody></table></div>`;
  }

  function detailHtml(row) {
    if (!row) return "";
    return `<div class="card">
      <p><a href="#/messages">← Back to messages</a></p>
      <h2>${esc(row.name || row.email || "Submission")}</h2>
      <div class="kv">
        <div>Form type</div><div>${esc(row.form_label)}</div>
        <div>Subject</div><div>${esc(row.subject || "—")}</div>
        <div>Name</div><div>${esc(row.name || "—")}</div>
        <div>Email</div><div>${row.email ? `<a href="mailto:${esc(row.email)}">${esc(row.email)}</a>` : "—"}</div>
        <div>Phone</div><div>${row.phone ? `<a href="tel:${esc(row.phone)}">${esc(row.phone)}</a>` : "—"}</div>
        <div>Date</div><div>${esc(when(row.created_at))}</div>
        <div>Status</div><div><span class="badge b-${esc(row.status)}">${esc(row.status)}</span></div>
      </div>
      <div class="pre" style="margin-top:12px">${esc(row.message || "No message was written.")}</div>
    </div>`;
  }

  function render() {
    const hash = location.hash || "#/messages";
    const parts = hash.split("/");
    const id = parts[2];
    $("#pageTitle").textContent = id ? "Message" : "Messages";
    const mock = mockMode ? `<div class="mock-banner">Mock data for screenshots. These rows are not live submissions.</div>` : "";
    if (id) {
      const row = messages.find((item) => String(item.id) === decodeURIComponent(id));
      $("#view").innerHTML = mock + detailHtml(row);
      return;
    }
    const rows = visibleRows();
    $("#view").innerHTML = mock + statsHtml() + `
      <div class="banner warn">The live Worker currently lists messages only. Status changes are unavailable until a status-update endpoint is added.</div>
      <div class="filters">
        <input type="search" id="fQ" placeholder="Search name, email, or message" value="${esc(filters.q)}" aria-label="Search submissions">
        <select id="fForm" aria-label="Filter by form type">
          <option value="all"${filters.form === "all" ? " selected" : ""}>All form types</option>
          <option value="contact-form"${filters.form === "contact-form" ? " selected" : ""}>Contact subject</option>
          <option value="adopt-form"${filters.form === "adopt-form" ? " selected" : ""}>Adoption inquiry</option>
          <option value="page-nl-form"${filters.form === "page-nl-form" ? " selected" : ""}>Newsletter</option>
          <option value="nl-form"${filters.form === "nl-form" ? " selected" : ""}>Newsletter popup</option>
        </select>
        <select id="fStatus" aria-label="Filter by status">
          <option value="all"${filters.status === "all" ? " selected" : ""}>All statuses</option>
          <option value="new"${filters.status === "new" ? " selected" : ""}>New</option>
          <option value="read"${filters.status === "read" ? " selected" : ""}>Read</option>
          <option value="handled"${filters.status === "handled" ? " selected" : ""}>Handled</option>
          <option value="spam"${filters.status === "spam" ? " selected" : ""}>Spam</option>
        </select>
        <button class="btn" type="button" id="fCsv">Export CSV</button>
      </div>
      <p class="muted">${rows.length} shown</p>
      ${tableHtml(rows)}`;
    $("#fQ").oninput = (e) => { filters.q = e.target.value; render(); $("#fQ").focus(); $("#fQ").setSelectionRange(filters.q.length, filters.q.length); };
    $("#fForm").onchange = (e) => { filters.form = e.target.value; render(); };
    $("#fStatus").onchange = (e) => { filters.status = e.target.value; render(); };
    $("#fCsv").onclick = exportCsv;
    $("#view").querySelectorAll("tr.click").forEach((tr) => {
      tr.onclick = () => { location.hash = "#/messages/" + encodeURIComponent(tr.dataset.id); };
    });
  }

  async function loadMessages() {
    const data = await api("/api/admin/messages");
    messages = extractMessages(data).map(normalize).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    mockMode = false;
  }

  async function enterApp() {
    $("#login").classList.add("hidden");
    $("#app").classList.remove("hidden");
    $("#whoami").textContent = "Signed in with admin token";
    render();
  }

  async function tryLogin(value) {
    keep(value);
    try {
      await loadMessages();
      await enterApp();
    } catch (err) {
      if (err.status === 401) signedOut("That admin token was not accepted.", true);
      else signedOut(err.message, true);
    }
  }

  function setNav(open) {
    $("#sidebar").classList.toggle("open", open);
    $("#navBackdrop").classList.toggle("show", open);
    document.body.classList.toggle("nav-open", open);
    $("#menuBtn").setAttribute("aria-expanded", String(open));
  }

  document.body.innerHTML = `
    <div id="login" class="login"><form id="loginForm" class="login-card">
      <div class="logo-band"><img src="/catsm-logo.webp" alt="Cat's Meow Cat Rescue"></div>
      <p class="brand-sub">Admin</p>
      <label>Admin token<input type="password" id="loginToken" required autocomplete="current-password"></label>
      <button class="btn primary" type="submit" id="loginBtn">Sign in</button>
      <p class="muted" style="margin:10px 0 0">The token stays in this browser tab only. It is never stored in the website files.</p>
      <p id="loginMsg" class="msg" role="status"></p>
    </form></div>
    <div id="app" class="hidden">
      <aside id="sidebar" aria-label="Admin navigation">
        <div class="brand"><button type="button" id="navClose" class="nav-close" aria-label="Close menu">✕</button><img src="/catsm-logo.webp" alt="Cat's Meow Cat Rescue"><small>Admin</small></div>
        <nav><a href="#/messages" data-r="messages" class="active"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>Messages<span class="n hidden" id="newCount"></span></a></nav>
        <div class="side-foot"><span id="whoami"></span><a class="btn ghost sm" href="/" target="_blank" rel="noopener">View website</a><button class="btn ghost sm" id="logoutBtn" type="button">Sign out</button></div>
      </aside>
      <div id="navBackdrop" class="nav-backdrop" aria-hidden="true"></div>
      <div id="main"><header id="topbar"><button id="menuBtn" class="btn ghost sm" type="button" aria-label="Open menu" aria-controls="sidebar" aria-expanded="false"><span class="burger" aria-hidden="true"></span></button><h1 id="pageTitle" tabindex="-1">Messages</h1><button class="btn sm" id="refreshBtn" type="button">Refresh</button></header><main id="view"></main></div>
    </div>
    <div id="toast" role="status" aria-live="polite"></div>`;

  $("#loginForm").onsubmit = (e) => {
    e.preventDefault();
    const btn = $("#loginBtn");
    const msg = $("#loginMsg");
    btn.disabled = true;
    msg.classList.remove("err");
    msg.textContent = "Checking token…";
    tryLogin($("#loginToken").value.trim()).finally(() => { btn.disabled = false; });
  };
  $("#logoutBtn").onclick = () => signedOut("Signed out.");
  $("#refreshBtn").onclick = async () => {
    try { await loadMessages(); render(); toast("Up to date"); }
    catch (err) {
      if (err.status === 401) signedOut("Your session ended. Sign in again.", true);
      else toast(err.message);
    }
  };
  $("#menuBtn").onclick = () => setNav(!$("#sidebar").classList.contains("open"));
  $("#navClose").onclick = $("#navBackdrop").onclick = () => setNav(false);
  addEventListener("hashchange", () => { if (!$("#app").classList.contains("hidden")) render(); });

  window.CMCR_ADMIN_MOCK = function (rows) {
    mockMode = true;
    messages = (rows || []).map(normalize).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    enterApp();
  };

  try { token = sessionStorage.getItem(KEY); } catch (e) { token = null; }
  if (token) tryLogin(token);
})();
