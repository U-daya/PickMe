// Restaurant owner dashboard (single HTML page, no build step).
export const dashboardHtml = /* html */ `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PickMe for restaurants</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,700;12..96,800&display=swap" rel="stylesheet">
<style>
  :root {
    --ink: #22172F; --ink-2: #5B5068; --mist: #F5F3FA; --card: #FFFFFF; --line: #E4DFEE;
    --blue: #0A84FF; --gold: #F4B400; --sage: #2E8B6A; --grey-bubble: #E9E6F0;
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--mist); color: var(--ink); font-family: "Bricolage Grotesque", system-ui, sans-serif; font-size: 16px; line-height: 1.5; }
  a { color: var(--blue); }
  header { padding: 40px 32px 24px; max-width: 1200px; margin: 0 auto; display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; flex-wrap: wrap; }
  .brand { font-weight: 800; font-size: 20px; letter-spacing: -0.02em; display: flex; align-items: center; gap: 10px; }
  .hand { font-size: 26px; display: inline-block; transform-origin: 70% 90%; }
  @media (prefers-reduced-motion: no-preference) { .hand { animation: wave 2.4s ease-in-out 1; } }
  @keyframes wave { 0%,100% { transform: rotate(0) } 20% { transform: rotate(-14deg) } 40% { transform: rotate(12deg) } 60% { transform: rotate(-8deg) } }
  h1 { font-size: clamp(34px, 5vw, 56px); line-height: 1.02; letter-spacing: -0.035em; font-weight: 800; margin: 18px 0 8px; max-width: 14ch; }
  .lede { color: var(--ink-2); max-width: 52ch; margin: 0; }
  .mode { font-size: 14px; color: var(--ink-2); background: var(--card); border: 1px solid var(--line); border-radius: 999px; padding: 6px 14px; white-space: nowrap; }
  .mode b { color: var(--ink); }
  main { max-width: 1200px; margin: 0 auto; padding: 0 32px 64px; display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 32px; align-items: start; }
  @media (max-width: 900px) { main { grid-template-columns: 1fr; } header, main { padding-left: 18px; padding-right: 18px; } }
  h2 { font-size: 22px; letter-spacing: -0.02em; margin: 0 0 14px; font-weight: 700; }

  .resto { background: var(--card); border: 1px solid var(--line); border-radius: 20px; padding: 22px; margin-bottom: 16px; }
  .resto.off { background: transparent; }
  .row { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
  .name { font-size: 22px; font-weight: 700; letter-spacing: -0.02em; margin: 0; }
  .meta { color: var(--ink-2); font-size: 14px; margin: 2px 0 0; }
  .deal { font-size: 18px; margin: 16px 0 4px; max-width: 46ch; }
  .deal strong { font-weight: 700; }
  .stats { color: var(--ink-2); font-size: 14px; margin: 0; }

  .switch { appearance: none; border: 0; cursor: pointer; display: inline-flex; align-items: center; gap: 10px; font: inherit; font-weight: 700; font-size: 15px; padding: 8px 14px 8px 8px; border-radius: 999px; background: var(--grey-bubble); color: var(--ink-2); flex-shrink: 0; }
  .switch .knob { width: 40px; height: 24px; border-radius: 999px; background: #CFC8DB; position: relative; transition: background .2s; }
  .switch .knob::after { content: ""; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: white; transition: transform .2s; }
  .switch[aria-pressed="true"] { background: #E3F4EC; color: var(--sage); }
  .switch[aria-pressed="true"] .knob { background: var(--sage); }
  .switch[aria-pressed="true"] .knob::after { transform: translateX(16px); }
  :focus-visible { outline: 3px solid var(--blue); outline-offset: 2px; }

  details { margin-top: 14px; }
  summary { cursor: pointer; color: var(--blue); font-weight: 500; width: fit-content; }
  form.edit { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px 14px; margin-top: 14px; }
  label { font-size: 14px; color: var(--ink-2); display: grid; gap: 4px; }
  input[type=text], input[type=number], input[type=email] { font: inherit; color: var(--ink); padding: 9px 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--mist); width: 100%; }
  .wide { grid-column: 1 / -1; }
  .days { display: flex; flex-wrap: wrap; gap: 6px; }
  .day { appearance: none; font: inherit; font-size: 14px; border: 1px solid var(--line); background: var(--card); color: var(--ink-2); border-radius: 999px; padding: 4px 11px; cursor: pointer; }
  .day[aria-pressed="true"] { background: var(--ink); border-color: var(--ink); color: white; }
  .btn { appearance: none; font: inherit; font-weight: 700; border: 0; border-radius: 12px; padding: 10px 16px; cursor: pointer; background: var(--ink); color: white; }
  .btn.quiet { background: transparent; color: var(--ink); border: 1px solid var(--line); }
  .btn.whop { background: #FA4616; }
  .join { margin-top: 14px; display: flex; gap: 10px; flex-wrap: wrap; align-items: flex-end; }
  .join label { flex: 1 1 220px; }

  .add { display: flex; gap: 10px; margin-top: 8px; }
  .knows { font-size: 14px; margin: 10px 0 0; padding: 8px 12px; background: var(--mist); border-radius: 12px; max-width: 60ch; }
  .onboard { display: flex; gap: 10px; align-items: flex-end; flex-wrap: wrap; margin-top: 12px; }
  .onboard label { flex: 1 1 240px; }
  .btn[disabled] { opacity: .6; cursor: wait; }
  .add input { flex: 1; }

  .feed-wrap { position: sticky; top: 20px; }
  .feed { background: var(--card); border: 1px solid var(--line); border-radius: 24px; padding: 18px; height: min(70vh, 640px); overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
  .bubble { max-width: 85%; padding: 10px 14px; border-radius: 20px; font-size: 15px; line-height: 1.4; }
  .bubble time { display: block; font-size: 12px; opacity: .7; margin-top: 2px; }
  .b-request { align-self: flex-start; background: var(--grey-bubble); border-bottom-left-radius: 6px; }
  .b-offer { align-self: flex-end; background: var(--blue); color: white; border-bottom-right-radius: 6px; }
  .b-win { align-self: center; background: var(--gold); color: var(--ink); font-weight: 700; text-align: center; }
  .b-whop, .b-info { align-self: center; background: transparent; color: var(--ink-2); font-size: 14px; text-align: center; }
  .empty { color: var(--ink-2); margin: auto; text-align: center; max-width: 30ch; }
  @media (prefers-reduced-motion: no-preference) { .bubble.new { animation: pop .35s ease-out; } }
  @keyframes pop { from { transform: scale(.92); opacity: 0 } to { transform: scale(1); opacity: 1 } }

  .foot { max-width: 1200px; margin: 0 auto; padding: 0 32px 40px; }
  .linkish { appearance: none; border: 0; background: none; font: inherit; font-size: 14px; color: var(--ink-2); text-decoration: underline; cursor: pointer; padding: 0; }
  .toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background: var(--ink); color: white; padding: 10px 18px; border-radius: 999px; font-weight: 500; opacity: 0; transition: opacity .2s; pointer-events: none; }
  .toast.show { opacity: 1; }
  .err { color: #B3261E; font-size: 14px; }
</style>
</head>
<body>
<header>
  <div>
    <div class="brand"><span class="hand" aria-hidden="true">🙋</span> PickMe for restaurants</div>
    <h1>Win the group chat on your slow nights.</h1>
    <p class="lede">When friends ask for plans, your agent checks your real open tables on Bilt and sends your deal straight into their iMessage group. You only bid on tables that would be empty anyway.</p>
  </div>
  <span class="mode" id="mode">Loading</span>
</header>

<main>
  <section aria-labelledby="restos-h">
    <h2 id="restos-h">Restaurants</h2>
    <div id="restos"></div>
    <div class="resto off">
      <p class="name" style="font-size:18px">Add a restaurant</p>
      <p class="meta">Type its name as it appears on Bilt. We find it in Meatpacking and add it switched off.</p>
      <form class="add" id="addForm">
        <input type="text" id="addName" placeholder="e.g. STK Meatpacking" aria-label="Restaurant name" required>
        <button class="btn" type="submit">Add restaurant</button>
      </form>
      <p class="err" id="addErr" role="alert"></p>
    </div>
  </section>

  <section class="feed-wrap" aria-labelledby="feed-h">
    <h2 id="feed-h">Live from group chats</h2>
    <div class="feed" id="feed" aria-live="polite"></div>
  </section>
</main>
<footer class="foot"><button class="linkish" type="button" id="resetBtn">Reset demo data</button></footer>
<div class="toast" id="toast" role="status"></div>

<script>
const DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
let state = { merchants: [], events: [], whopCheckout: null, bookingMode: "dry" };
let seen = new Set();
let lastIds = "";
let key = "";
try { key = new URLSearchParams(location.search).get("key") || localStorage.getItem("pickme_key") || ""; if (key) localStorage.setItem("pickme_key", key); } catch (e) {}

async function api(path, opts = {}) {
  const res = await fetch(path, { ...opts, headers: { "Content-Type": "application/json", "x-dashboard-key": key, ...(opts.headers || {}) } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || ("Request failed (" + res.status + ")"));
  return body;
}
function toast(text) { const t = document.getElementById("toast"); t.textContent = text; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 2200); }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }
function dayList(days) { return days.length === 7 ? "every night" : days.join(", "); }

function dealSentence(m) {
  const r = m.rules;
  return "Groups of <strong>" + r.minParty + "+</strong> on <strong>" + esc(dayList(r.days)) + "</strong> get <strong>" + r.discountPct + "% off</strong> plus " + esc(r.perk) + ", and earn <strong>" + r.pointsMultiplier + "x Bilt points</strong>.";
}

function statsLine(m) {
  const s = m.stats || { offers: 0, wins: 0 };
  const whopLine = m.whop && m.whop.status ? (m.whop.status === "active" ? "Paid through Whop" : "Whop membership ended") : "Not on a Whop membership yet";
  return s.offers + " offers sent, " + s.wins + " groups won. " + whopLine + ".";
}

// Live numbers without redrawing the cards (so a deal being edited isn't wiped)
function refreshStats() {
  state.merchants.forEach(m => {
    const card = document.querySelector('.resto[data-id="' + m.id + '"]');
    if (!card) return;
    const el = card.querySelector(".stats");
    const text = statsLine(m);
    if (el && el.textContent !== text) el.textContent = text;
  });
}

function renderRestos() {
  const el = document.getElementById("restos");
  el.innerHTML = state.merchants.map(m => {
    const r = m.rules;
    return '<article class="resto ' + (m.active ? "" : "off") + '" data-id="' + m.id + '">' +
      '<div class="row"><div><p class="name">' + esc(m.name) + '</p><p class="meta">' + esc(m.short) + ", " + esc(m.address) + '</p></div>' +
      '<button class="switch" aria-pressed="' + m.active + '" data-act="toggle" aria-label="' + (m.active ? "Turn off " : "Turn on ") + esc(m.name) + ' agent"><span class="knob"></span>' + (m.active ? "Live" : "Off") + '</button></div>' +
      '<p class="deal">' + dealSentence(m) + '</p>' +
      '<p class="stats">' + esc(statsLine(m)) + '</p>' +
      (m.profile ? '<p class="knows">Agent knows: ' + esc(m.profile.dishes.join(", ") || "no dishes found") + (m.profile.entreePrice ? '. Mains about $' + m.profile.entreePrice : '') + (m.profile.vibe ? '. ' + esc(m.profile.vibe.charAt(0).toUpperCase() + m.profile.vibe.slice(1)) : '') + '.</p>' : '') +
      '<form class="onboard" data-act="onboard"><label>Restaurant website or menu<input type="text" name="url" placeholder="catchrestaurants.com/menu" value="' + esc(m.profile ? m.profile.source : "") + '"></label>' +
      '<button class="btn quiet" type="submit">' + (m.profile ? "Read again" : "Teach agent from website") + '</button></form>' +
      '<details><summary>Edit deal</summary><form class="edit" data-act="save">' +
        '<label>Discount (%)<input type="number" name="discountPct" min="0" max="50" value="' + r.discountPct + '"></label>' +
        '<label>Minimum group size<input type="number" name="minParty" min="2" max="20" value="' + r.minParty + '"></label>' +
        '<label>Bilt points multiplier<input type="number" name="pointsMultiplier" min="1" max="10" value="' + r.pointsMultiplier + '"></label>' +
        '<label>Groups per night<input type="number" name="capPerNight" min="1" max="10" value="' + r.capPerNight + '"></label>' +
        '<label class="wide">Perk<input type="text" name="perk" value="' + esc(r.perk) + '"></label>' +
        '<div class="wide"><label>Nights you want groups</label><div class="days">' + DAYS.map(d => '<button type="button" class="day" data-day="' + d + '" aria-pressed="' + r.days.includes(d) + '">' + d + '</button>').join("") + '</div></div>' +
        '<div class="wide"><button class="btn" type="submit">Save deal</button></div>' +
      '</form></details>' +
      (m.active ? "" : '<div class="join"><label>Owner email<input type="email" name="email" placeholder="owner@restaurant.com" value="' + esc(m.whop && m.whop.email || "") + '"></label>' +
        '<button class="btn whop" type="button" data-act="join">Join with Whop</button></div>') +
    '</article>';
  }).join("");
}

function renderFeed() {
  const feed = document.getElementById("feed");
  const events = [...state.events].reverse();
  if (!events.length) { feed.innerHTML = '<p class="empty">Nothing yet. When a group texts PickMe, their request and every offer show up here.</p>'; return; }
  const atBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 40;
  feed.innerHTML = events.map(e => {
    const id = e.at + e.text; const isNew = seen.size && !seen.has(id); seen.add(id);
    const t = new Date(e.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    return '<div class="bubble b-' + e.type + (isNew ? " new" : "") + '">' + esc(e.text) + '<time>' + t + '</time></div>';
  }).join("");
  events.forEach(e => seen.add(e.at + e.text));
  if (atBottom || !feed.dataset.ready) { feed.scrollTop = feed.scrollHeight; feed.dataset.ready = "1"; }
}

function renderMode() {
  document.getElementById("mode").innerHTML = state.bookingMode === "live" ? "Bookings: <b>live on Bilt</b>" : "Bookings: <b>demo mode</b>";
}

async function load(full) {
  try {
    state = await api("/api/state");
    const ids = state.merchants.map(m => m.id + m.active).join();
    if (full || ids !== lastIds) renderRestos(); else refreshStats(); // redraw only if a restaurant was added or switched
    lastIds = ids;
    renderFeed(); renderMode();
  } catch (e) {
    if (/key/i.test(e.message)) {
      const k = prompt("Dashboard key"); if (k) { key = k; try { localStorage.setItem("pickme_key", k); } catch (_) {} return load(true); }
    }
    document.getElementById("mode").textContent = e.message;
  }
}

document.addEventListener("click", async (ev) => {
  const day = ev.target.closest(".day");
  if (day) { day.setAttribute("aria-pressed", day.getAttribute("aria-pressed") !== "true"); return; }
  const btn = ev.target.closest("[data-act]");
  if (!btn || btn.tagName === "FORM") return;
  const card = btn.closest(".resto"); const id = card && card.dataset.id;
  try {
    if (btn.dataset.act === "toggle") {
      const on = btn.getAttribute("aria-pressed") !== "true";
      await api("/api/merchants/" + id, { method: "PATCH", body: JSON.stringify({ active: on }) });
      toast(on ? "Agent is live" : "Agent turned off"); await load(true);
    }
    if (btn.dataset.act === "join") {
      const email = card.querySelector("input[name=email]").value.trim();
      const res = await api("/api/merchants/" + id + "/join", { method: "POST", body: JSON.stringify({ email }) });
      if (res.checkoutUrl) window.open(res.checkoutUrl, "_blank", "noopener"); else toast("Add WHOP_CHECKOUT_URL to turn on Whop checkout");
    }
  } catch (e) { toast(e.message); }
});

document.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const form = ev.target;
  try {
    if (form.id === "addForm") {
      document.getElementById("addErr").textContent = "";
      const name = document.getElementById("addName").value.trim();
      await api("/api/merchants", { method: "POST", body: JSON.stringify({ name }) });
      form.reset(); toast("Restaurant added"); await load(true); return;
    }
    if (form.dataset.act === "onboard") {
      const id = form.closest(".resto").dataset.id; const btn = form.querySelector("button");
      btn.disabled = true; btn.textContent = "Reading website...";
      try {
        await api("/api/merchants/" + id + "/onboard", { method: "POST", body: JSON.stringify({ url: form.querySelector("input").value.trim() }) });
        toast("Agent learned the menu"); await load(true);
      } finally { btn.disabled = false; }
      return;
    }
    if (form.dataset.act === "save") {
      const id = form.closest(".resto").dataset.id; const f = new FormData(form);
      const rules = {
        discountPct: +f.get("discountPct"), minParty: +f.get("minParty"), pointsMultiplier: +f.get("pointsMultiplier"),
        capPerNight: +f.get("capPerNight"), perk: String(f.get("perk")).trim(),
        days: [...form.querySelectorAll(".day[aria-pressed=true]")].map(b => b.dataset.day),
      };
      await api("/api/merchants/" + id, { method: "PATCH", body: JSON.stringify({ rules }) });
      toast("Deal saved"); await load(true);
    }
  } catch (e) {
    if (form.id === "addForm") document.getElementById("addErr").textContent = e.message; else toast(e.message);
  }
});

document.getElementById("resetBtn").addEventListener("click", async () => {
  if (!confirm("Clear the feed, stats and group sessions? Restaurants and deals stay.")) return;
  try { await api("/api/reset", { method: "POST" }); seen = new Set(); toast("Demo data cleared"); await load(true); } catch (e) { toast(e.message); }
});

load(true);
setInterval(() => load(false), 4000);
</script>
</body>
</html>`;
