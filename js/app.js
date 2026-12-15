/* Liwa Group Day. Static page, no server.
   A request travels inside the URL hash (#/host/<data>). A host answer travels the same way (#/card/<data>).
   All data from a URL is checked before use, and the page writes it with textContent only. */
(function () {
  "use strict";

  var T = window.GD_TEXT;
  var HOSTS = Array.isArray(window.GD_HOSTS) ? window.GD_HOSTS : [];
  var LOG_KEY = "groupday.log.v1";
  var LANG_KEY = "groupday.lang";
  var MENU = ["farm", "lunch", "coffee", "talk"];
  var TYPES = Object.keys(T.en.types);
  var DAYS = Object.keys(T.en.days);
  var CITIES = Object.keys(T.en.cities);

  var lang = readStore(LANG_KEY) === "ar" ? "ar" : "en";
  var state = { askReq: null, hostReq: null, hostAns: null, card: null };

  /* ---------- small helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function t(key) { var v = T[lang][key]; return v === undefined ? T.en[key] : v; }
  function fmt(s, vars) { return s.replace(/\{(\w+)\}/g, function (_, k) { return vars[k]; }); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function num(n) { return Number(n).toLocaleString("en-US"); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function todayISO() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function readStore(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function writeStore(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function baseUrl() { return location.href.split("#")[0]; }
  function comma(lg) { return lg === "ar" ? "، " : ", "; }
  function hashStr(s) { var h = 5381; for (var i = 0; i < s.length; i++) { h = ((h << 5) + h + s.charCodeAt(i)) | 0; } return (h >>> 0).toString(36); }

  /* ---------- encode data into the URL hash (UTF-8, base64url) ---------- */
  function enc(obj) {
    var bytes = new TextEncoder().encode(JSON.stringify(obj));
    var s = "";
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function dec(str) {
    try {
      if (!/^[A-Za-z0-9_-]{1,4000}$/.test(str)) return null;
      var b = str.replace(/-/g, "+").replace(/_/g, "/");
      while (b.length % 4) b += "=";
      var s = atob(b);
      var bytes = new Uint8Array(s.length);
      for (var i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
      return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    } catch (e) { return null; }
  }

  /* ---------- check data that comes from a URL ---------- */
  function cleanText(s, max) {
    if (typeof s !== "string") return "";
    return s.replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
  }
  function isInt(n, lo, hi) { return typeof n === "number" && Number.isInteger(n) && n >= lo && n <= hi; }
  function isISODate(s) {
    if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var d = new Date(s + "T00:00:00Z");
    return !isNaN(d) && d.toISOString().slice(0, 10) === s;
  }
  function validReq(r) {
    if (!r || typeof r !== "object" || r.v !== 1) return null;
    if (TYPES.indexOf(r.t) < 0 || DAYS.indexOf(r.d) < 0 || CITIES.indexOf(r.c) < 0) return null;
    if (!isInt(r.n, 5, 60) || !isInt(r.m, 0, 12) || !isInt(r.b, 10, 5000)) return null;
    if (!Array.isArray(r.k)) return null;
    var k = MENU.filter(function (x) { return r.k.indexOf(x) >= 0; });
    if (!k.length) return null;
    var co = r.c === "oth" ? cleanText(r.co, 40) : "";
    if (r.c === "oth" && !co) return null;
    return { v: 1, t: r.t, n: r.n, m: r.m, d: r.d, c: r.c, co: co, b: r.b, k: k, x: cleanText(r.x, 200) };
  }
  function validAns(a) {
    if (!a || typeof a !== "object" || typeof a.ok !== "boolean") return null;
    var out = { ok: a.ok, nt: cleanText(a.nt, 200) };
    if (a.ok) {
      if (!isInt(a.p, 10, 5000) || !isInt(a.dep, 0, 100000) || !isISODate(a.dt) || !Array.isArray(a.inc)) return null;
      out.p = a.p; out.dep = a.dep; out.dt = a.dt;
      out.inc = MENU.filter(function (x) { return a.inc.indexOf(x) >= 0; });
      out.io = cleanText(a.io, 120);
      if (!out.inc.length && !out.io) return null;
    }
    return out;
  }

  /* ---------- words for a request, in one language ---------- */
  function words(r, lg) {
    var d = T[lg];
    return {
      type: d.types[r.t],
      when: d.months[r.m] + comma(lg) + d.days[r.d],
      from: r.c === "oth" ? r.co : d.cities[r.c],
      menu: r.k.map(function (k) { return d.menu[k]; }).join(comma(lg))
    };
  }
  function niceDate(iso, lg) {
    try {
      var d = new Date(iso + "T00:00:00Z");
      return new Intl.DateTimeFormat(lg === "ar" ? "ar-AE-u-nu-latn" : "en-GB",
        { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d);
    } catch (e) { return iso; }
  }
  function incText(a, lg) {
    var list = a.inc.map(function (k) { return T[lg].menu[k]; });
    if (a.io) list.push(a.io);
    return list.join(comma(lg));
  }

  /* ---------- messages ---------- */
  function requestMessage(r, link) {
    var a = words(r, "ar"), e = words(r, "en");
    var ar = [
      "السلام عليكم،",
      "أنا أنظم يومًا لمجموعة في ليوا، وأود أن أعرف سعرًا واحدًا للشخص.",
      "نوع المجموعة: " + a.type,
      "عدد الأفراد: " + r.n,
      "الموعد: " + a.when,
      "الانطلاق من: " + a.from,
      "الميزانية للشخص (بالدرهم): نحو " + num(r.b),
      "المطلوب: " + a.menu
    ];
    if (r.x) ar.push("احتياجات خاصة: " + r.x);
    ar.push("هل يمكنكم الرد بسعر واحد للشخص، وما يشمله السعر، والعربون، وأقرب موعد متاح؟", "شكرًا لكم.");
    var en = [
      "Hello,",
      "I am planning a group day in Liwa and I would like one price per person.",
      "Group: " + e.type,
      "Group size: " + r.n,
      "When: " + e.when,
      "Starting from: " + e.from,
      "Budget per person: about " + num(r.b) + " AED",
      "We would like: " + e.menu
    ];
    if (r.x) en.push("Needs: " + r.x);
    en.push("Could you reply with one price per person, what it includes, the deposit and your earliest date?", "Thank you.");
    return ar.join("\n") + "\n\n" + en.join("\n") + "\n\nللرد / To answer:\n" + link;
  }

  function replyMessage(r, a, link) {
    var wa = words(r, "ar"), we = words(r, "en");
    var ar = ["السلام عليكم، شكرًا على طلبكم.",
      "الطلب: " + wa.type + "، العدد " + r.n + "، " + wa.when];
    var en = ["Hello, thank you for your request.",
      "Request: " + we.type + ", " + r.n + " people, " + we.when];
    if (a.ok) {
      ar.splice(1, 0, "نعم، يمكننا استقبال مجموعتكم.");
      en.splice(1, 0, "Yes, we can host your group.");
      ar.push("السعر للشخص (بالدرهم): " + num(a.p),
        "المجموع للمجموعة (بالدرهم): " + num(a.p * r.n),
        "يشمل: " + incText(a, "ar"),
        "العربون (بالدرهم): " + (a.dep ? num(a.dep) : "بدون عربون"),
        "أقرب موعد: " + niceDate(a.dt, "ar"));
      en.push("Price per person: " + num(a.p) + " AED",
        "Total for the group: " + num(a.p * r.n) + " AED",
        "Includes: " + incText(a, "en"),
        "Deposit: " + (a.dep ? num(a.dep) + " AED" : "no deposit"),
        "Earliest date: " + niceDate(a.dt, "en"));
    } else {
      ar.splice(1, 0, "نعتذر، لا يمكننا استقبال مجموعتكم في هذا الطلب.");
      en.splice(1, 0, "Sorry, we cannot host your group for this request.");
    }
    if (a.nt) { ar.push("ملاحظة: " + a.nt); en.push("Note: " + a.nt); }
    return ar.join("\n") + "\n\n" + en.join("\n") + "\n\nبطاقة الرد / Answer card:\n" + link;
  }

  /* ---------- cards and fact lists ---------- */
  function addFact(dl, label, value, cls) {
    var row = el("div", cls || "");
    row.appendChild(el("dt", "", label));
    var dd = el("dd");
    if (typeof value === "string") dd.textContent = value; else dd.appendChild(value);
    row.appendChild(dd);
    dl.appendChild(row);
  }
  /* "School, 25 people" / "مدرسة، العدد 25" (avoids Arabic number agreement) */
  function groupText(type, n, lg) {
    var name = T[lg].types[type] || "";
    return lg === "ar" ? name + comma(lg) + "العدد " + n : name + ", " + n + " people";
  }
  function requestFacts(dl, r, short) {
    var w = words(r, lang);
    addFact(dl, t("cGroup"), groupText(r.t, r.n, lang));
    addFact(dl, t("cWhen"), w.when);
    addFact(dl, t("cFrom"), w.from);
    if (short) return;
    addFact(dl, t("cBudget"), num(r.b) + " " + t("aed"));
    addFact(dl, t("cMenu"), w.menu);
    if (r.x) addFact(dl, t("cNeeds"), r.x);
  }
  function renderCard(box, r, a) {
    box.textContent = "";
    box.appendChild(el("p", "verdict " + (a.ok ? "is-yes" : "is-no"), a.ok ? t("cardYes") : t("cardNo")));
    if (a.ok) {
      var price = el("p", "price");
      price.appendChild(el("span", "price-num", num(a.p)));
      price.appendChild(el("span", "price-unit", " " + t("aed") + " "));
      price.appendChild(el("span", "price-label", t("cPrice")));
      box.appendChild(price);
    }
    var dl = el("dl", "facts");
    if (a.ok) {
      var total = el("span");
      total.appendChild(el("span", "", num(a.p * r.n) + " " + t("aed")));
      total.appendChild(el("span", "small", t("cTotalNote")));
      addFact(dl, t("cTotal"), total);
      addFact(dl, t("cInc"), incText(a, lang));
      addFact(dl, t("cDeposit"), a.dep ? num(a.dep) + " " + t("aed") : t("cNoDeposit"));
      addFact(dl, t("cDate"), niceDate(a.dt, lang));
    }
    if (a.nt) addFact(dl, t("cNote"), a.nt);
    requestFacts(dl, r, true);
    box.appendChild(dl);
  }

  /* ---------- form building and errors ---------- */
  function buildSelects() {
    document.querySelectorAll("select[data-options]").forEach(function (sel) {
      var kind = sel.getAttribute("data-options");
      var keep = sel.value;
      sel.textContent = "";
      var first = el("option", "", t("choose"));
      first.value = "";
      sel.appendChild(first);
      var src = T[lang][kind];
      var keys = kind === "months" ? src.map(function (_, i) { return String(i); }) : Object.keys(src);
      keys.forEach(function (k) {
        var o = el("option", "", src[k]);
        o.value = k;
        sel.appendChild(o);
      });
      sel.value = keep;
    });
  }
  function buildChecks() {
    document.querySelectorAll("[data-checks]").forEach(function (box) {
      var name = box.getAttribute("data-name");
      var checked = {};
      box.querySelectorAll("input").forEach(function (i) { checked[i.value] = i.checked; });
      box.textContent = "";
      MENU.forEach(function (k) {
        var lab = el("label", "check");
        var inp = document.createElement("input");
        inp.type = "checkbox"; inp.name = name; inp.value = k; inp.checked = !!checked[k];
        lab.appendChild(inp);
        lab.appendChild(el("span", "", T[lang].menu[k]));
        box.appendChild(lab);
      });
    });
  }
  function setErr(id, key, input) {
    var p = $(id);
    p.dataset.key = key;
    p.textContent = t(key);
    p.hidden = false;
    if (input) input.setAttribute("aria-invalid", "true");
  }
  function clearErrs(form) {
    form.querySelectorAll(".err").forEach(function (p) { p.hidden = true; p.textContent = ""; delete p.dataset.key; });
    form.querySelectorAll("[aria-invalid]").forEach(function (i) { i.removeAttribute("aria-invalid"); });
  }
  function intOf(input) { var v = input.value.trim(); return /^\d+$/.test(v) ? parseInt(v, 10) : NaN; }
  function checkedIn(form, name) {
    return Array.prototype.map.call(form.querySelectorAll('input[name="' + name + '"]:checked'), function (i) { return i.value; });
  }
  function finish(form, summaryId, firstBad) {
    $(summaryId).hidden = !firstBad;
    if (firstBad) firstBad.focus();
    return !firstBad;
  }

  /* ---------- organizer: request ---------- */
  function onAsk(ev) {
    ev.preventDefault();
    var f = ev.target, bad = null;
    clearErrs(f);
    function fail(errId, key, input) { setErr(errId, key, input); if (!bad) bad = input; }
    var type = $("f-type"), size = $("f-size"), budget = $("f-budget"), month = $("f-month"),
      day = $("f-day"), from = $("f-from"), other = $("f-from-other"), needs = $("f-needs");
    if (TYPES.indexOf(type.value) < 0) fail("e-type", "errType", type);
    var n = intOf(size); if (!(n >= 5 && n <= 60)) fail("e-size", "errSize", size);
    var b = intOf(budget); if (!(b >= 10 && b <= 5000)) fail("e-budget", "errBudget", budget);
    if (month.value === "") fail("e-month", "errMonth", month);
    if (DAYS.indexOf(day.value) < 0) fail("e-day", "errDay", day);
    if (CITIES.indexOf(from.value) < 0) fail("e-from", "errFrom", from);
    if (from.value === "oth" && !cleanText(other.value, 40)) fail("e-from-other", "errFromOther", other);
    var k = checkedIn(f, "menu");
    if (!k.length) fail("e-menu", "errMenu", f.querySelector('input[name="menu"]'));
    if (needs.value.length > 200) fail("e-needs", "errLong200", needs);
    if (!finish(f, "ask-summary", bad)) return;

    var r = validReq({ v: 1, t: type.value, n: n, m: parseInt(month.value, 10), d: day.value, c: from.value,
      co: other.value, b: b, k: k, x: needs.value });
    if (!r) return;
    var payload = enc(r);
    var link = baseUrl() + "#/host/" + payload;
    state.askReq = r;
    $("ask-msg").value = requestMessage(r, link);
    $("ask-empty").hidden = true;
    $("ask-out").hidden = false;
    $("ask-msg").closest(".out").querySelector(".status").textContent = "";
    renderHosts();
    addLog("request", payload, r, null);
    if (window.matchMedia("(max-width: 899px)").matches) $("ask-out").scrollIntoView({ block: "start" });
  }

  function renderHosts() {
    var box = $("host-list");
    box.textContent = "";
    if (!HOSTS.length) { box.appendChild(el("p", "notice", t("noHost"))); return; }
    box.appendChild(el("h3", "", t("hostsTitle")));
    var ul = el("ul", "hosts");
    var msg = $("ask-msg").value;
    HOSTS.forEach(function (h) {
      var digits = String(h.wa || "").replace(/\D/g, "");
      var name = (h.name && (h.name[lang] || h.name.en)) || "";
      var town = (h.town && (h.town[lang] || h.town.en)) || "";
      if (!digits || !name) return;
      var li = el("li");
      li.appendChild(el("span", "", name + (town ? comma(lang) + town : "")));
      var a = el("a", "btn btn-quiet", fmt(t("sendTo"), { name: name }));
      a.href = "https://wa.me/" + digits + "?text=" + encodeURIComponent(msg);
      a.target = "_blank"; a.rel = "noopener noreferrer";
      li.appendChild(a);
      ul.appendChild(li);
    });
    box.appendChild(ul);
  }

  /* ---------- host: answer ---------- */
  function openRequest(r) {
    state.hostReq = r;
    state.hostAns = null;
    $("paste-form").hidden = true;
    var dl = $("req-facts"); dl.textContent = ""; requestFacts(dl, r);
    $("req-box").hidden = false;
    var f = $("host-form");
    f.reset(); clearErrs(f); $("host-summary").hidden = true;
    f.querySelectorAll('input[name="inc"]').forEach(function (i) { i.checked = r.k.indexOf(i.value) >= 0; });
    $("f-date").min = todayISO();
    $("yes-fields").hidden = true;
    f.hidden = false;
    $("host-out").hidden = true;
    $("host-empty").hidden = false;
  }
  function resetHost() {
    state.hostReq = null; state.hostAns = null;
    $("paste-form").hidden = false;
    $("req-box").hidden = true;
    $("host-form").hidden = true;
    $("host-out").hidden = true;
    $("host-empty").hidden = false;
  }
  function onPaste(ev) {
    ev.preventDefault();
    var f = ev.target, input = $("f-paste");
    clearErrs(f);
    var m = input.value.match(/#\/host\/([A-Za-z0-9_-]+)/);
    var r = m && validReq(dec(m[1]));
    if (!r) { setErr("e-paste", "errPaste", input); input.focus(); return; }
    location.hash = "#/host/" + m[1];
  }
  function onHost(ev) {
    ev.preventDefault();
    var f = ev.target, bad = null, r = state.hostReq;
    if (!r) return;
    clearErrs(f);
    function fail(errId, key, input) { setErr(errId, key, input); if (!bad) bad = input; }
    var can = f.querySelector('input[name="can"]:checked');
    var note = $("f-note");
    if (!can) fail("e-can", "errCan", f.querySelector('input[name="can"]'));
    var a = { ok: !!can && can.value === "yes", nt: note.value };
    if (can && a.ok) {
      var price = $("f-price"), dep = $("f-deposit"), date = $("f-date"), io = $("f-inc-other");
      a.p = intOf(price); if (!(a.p >= 10 && a.p <= 5000)) fail("e-price", "errPrice", price);
      a.dep = intOf(dep); if (!(a.dep >= 0 && a.dep <= 100000)) fail("e-deposit", "errDeposit", dep);
      a.inc = checkedIn(f, "inc"); a.io = io.value;
      if (!a.inc.length && !cleanText(a.io, 120)) fail("e-inc", "errInc", f.querySelector('input[name="inc"]'));
      if (io.value.length > 120) fail("e-inc-other", "errLong120", io);
      a.dt = date.value;
      if (!isISODate(a.dt) || a.dt < todayISO()) fail("e-date", "errDate", date);
    }
    if (note.value.length > 200) fail("e-note", "errLong200", note);
    if (!finish(f, "host-summary", bad)) return;

    var ans = validAns(a);
    if (!ans) return;
    state.hostAns = ans;
    var payload = enc({ v: 1, r: r, a: ans });
    var msg = replyMessage(r, ans, baseUrl() + "#/card/" + payload);
    renderCard($("host-card"), r, ans);
    $("reply-msg").value = msg;
    $("reply-wa").href = "https://wa.me/?text=" + encodeURIComponent(msg);
    $("host-empty").hidden = true;
    $("host-out").hidden = false;
    $("host-out").querySelector(".status").textContent = "";
    addLog("reply", payload, r, ans);
    if (window.matchMedia("(max-width: 899px)").matches) $("host-out").scrollIntoView({ block: "start" });
  }

  /* ---------- local log (no names, no phone numbers, no free text) ---------- */
  function getLog() {
    try { var v = JSON.parse(readStore(LOG_KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function addLog(ev, payload, r, a) {
    var log = getLog();
    var id = ev + ":" + hashStr(payload);
    if (log.some(function (x) { return x.id === id; })) return false;
    log.push({
      id: id, at: todayISO(), ev: ev, t: r.t, n: r.n, m: r.m, d: r.d, c: r.c, b: r.b, k: r.k.join(";"),
      ok: a ? (a.ok ? "yes" : "no") : "", p: a && a.ok ? a.p : "", dep: a && a.ok ? a.dep : ""
    });
    writeStore(LOG_KEY, JSON.stringify(log.slice(-500)));
    return true;
  }
  function renderLog() {
    var log = getLog(), ol = $("log-list");
    ol.textContent = "";
    $("log-empty").hidden = log.length > 0;
    $("log-csv").disabled = !log.length;
    $("log-clear").disabled = !log.length;
    var evKey = { request: "evRequest", reply: "evReply", received: "evReceived" };
    log.slice().reverse().forEach(function (x) {
      var li = el("li");
      var top = el("p", "log-top");
      top.appendChild(el("span", "log-ev", t(evKey[x.ev] || "evRequest")));
      top.appendChild(el("span", "log-date", x.at));
      li.appendChild(top);
      var d = T[lang];
      var parts = [groupText(x.t, x.n, lang), (d.months[x.m] || "") + comma(lang) + (d.days[x.d] || "")];
      if (x.p !== "" && x.p !== undefined) parts.push(num(x.p) + " " + t("aed"));
      else if (x.ok === "no") parts.push(t("no"));
      li.appendChild(el("p", "log-sub", parts.join(comma(lang))));
      ol.appendChild(li);
    });
  }
  function downloadCsv() {
    var log = getLog();
    var head = ["date", "event", "group_type", "group_size", "month", "day", "start_city", "budget_aed_per_person",
      "menu", "host_can", "price_aed_per_person", "deposit_aed"];
    var rows = log.map(function (x) {
      return [x.at, x.ev, x.t, x.n, x.m, x.d, x.c, x.b, x.k, x.ok, x.p, x.dep].map(function (v) {
        var s = v === undefined || v === null ? "" : String(v);
        return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(",");
    });
    var blob = new Blob([head.join(",") + "\n" + rows.join("\n") + "\n"], { type: "text/csv" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "groupday-log-" + todayISO() + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  /* ---------- copy ---------- */
  function copyFrom(id) {
    var ta = $(id), status = document.querySelector('[data-status="' + id + '"]');
    function ok() { status.textContent = t("copied"); }
    function manual() {
      ta.focus(); ta.select();
      var done = false;
      try { done = document.execCommand("copy"); } catch (e) { done = false; }
      status.textContent = done ? t("copied") : t("copyFail");
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(ta.value).then(ok, manual);
    else manual();
  }

  /* ---------- language ---------- */
  function applyLang() {
    var root = document.documentElement;
    root.lang = lang;
    root.dir = lang === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach(function (n) { n.textContent = t(n.getAttribute("data-i18n")); });
    document.querySelectorAll(".err[data-key]").forEach(function (p) { p.textContent = t(p.dataset.key); });
    var btn = $("lang-btn");
    btn.textContent = t("langBtn");
    btn.lang = lang === "ar" ? "en" : "ar";
    document.querySelector("nav.tabs").setAttribute("aria-label", t("navLabel"));
    document.title = t("brand") + ": " + t("h1").replace(/\.$/, "");
    buildSelects();
    buildChecks();
    if (!$("ask-out").hidden) renderHosts();
    if (state.hostReq) { var dl = $("req-facts"); dl.textContent = ""; requestFacts(dl, state.hostReq); }
    if (state.hostReq && state.hostAns) renderCard($("host-card"), state.hostReq, state.hostAns);
    if (state.card) renderCard($("org-card"), state.card.r, state.card.a);
    renderLog();
  }

  /* ---------- views ---------- */
  function show(name) {
    ["ask", "host", "card", "bad", "log"].forEach(function (v) { $("view-" + v).hidden = v !== name; });
    document.querySelectorAll("nav.tabs a").forEach(function (a) {
      if (a.getAttribute("data-view") === name) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }
  function route() {
    var h = location.hash || "#/ask", m;
    if ((m = h.match(/^#\/host\/([A-Za-z0-9_-]+)$/))) {
      var r = validReq(dec(m[1]));
      if (!r) return show("bad");
      openRequest(r);
      return show("host");
    }
    if (h === "#/host") { resetHost(); return show("host"); }
    if ((m = h.match(/^#\/card\/([A-Za-z0-9_-]+)$/))) {
      var o = dec(m[1]);
      var cr = o && o.v === 1 ? validReq(o.r) : null, ca = cr ? validAns(o.a) : null;
      if (!cr || !ca) return show("bad");
      state.card = { r: cr, a: ca, payload: m[1] };
      renderCard($("org-card"), cr, ca);
      $("save-status").textContent = "";
      return show("card");
    }
    if (h === "#/log") { renderLog(); return show("log"); }
    show("ask");
  }

  /* ---------- wire up ---------- */
  $("lang-btn").addEventListener("click", function () {
    lang = lang === "ar" ? "en" : "ar";
    writeStore(LANG_KEY, lang);
    applyLang();
  });
  $("ask-form").addEventListener("submit", onAsk);
  $("f-from").addEventListener("change", function () { $("wrap-from-other").hidden = this.value !== "oth"; });
  $("paste-form").addEventListener("submit", onPaste);
  $("host-form").addEventListener("submit", onHost);
  $("host-form").addEventListener("change", function (e) {
    if (e.target.name === "can") $("yes-fields").hidden = e.target.value !== "yes";
  });
  document.querySelectorAll("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () { copyFrom(b.getAttribute("data-copy")); });
  });
  $("save-card").addEventListener("click", function () {
    if (!state.card) return;
    var added = addLog("received", state.card.payload, state.card.r, state.card.a);
    $("save-status").textContent = added ? t("saved") : t("savedAlready");
  });
  $("log-csv").addEventListener("click", downloadCsv);
  $("log-clear").addEventListener("click", function () {
    if (!window.confirm(t("clearConfirm"))) return;
    writeStore(LOG_KEY, "[]");
    renderLog();
    $("log-status").textContent = t("cleared");
  });
  window.addEventListener("hashchange", function () { route(); window.scrollTo(0, 0); });

  applyLang();
  route();
})();
