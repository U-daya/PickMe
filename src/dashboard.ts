// Restaurant dashboard: Control Center tiles with a live ticker tape. One HTML page, no build step.
// Owners (Sign in with Whop) see their own place. Admins (dashboard key or admin Whop email) also see the whole market.
// Note: this page lives inside a template string, so the browser script below avoids backticks and backslashes.
import { fontCss, fontPreload, dockCss, dockHtml, dockScript } from "./ui.js";

export const dashboardHtml = /* html */ `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PickMe for restaurants</title>
${fontPreload}
<style>
${fontCss}
  :root { --ink: #0B0B0C; --tile: #161618; --tile2: #222225; --line: #2A2A2D; --paper: #F5F1E8; --muted: #9A958C; --red: #D93B24; --red2: #BF2F1A; --gold: #FFC21A; }
  * { box-sizing: border-box; }
  html { scrollbar-color: #3A3A3E var(--ink); }
  body { margin: 0; background: var(--ink); color: var(--paper); font-family: "Inter Tight", system-ui, sans-serif; font-size: 16px; line-height: 1.4; -webkit-font-smoothing: antialiased; padding-bottom: 110px; }
  ::selection { background: var(--gold); color: var(--ink); }
  a { color: inherit; text-underline-offset: 4px; }
  :focus-visible { outline: 3px solid var(--gold); outline-offset: 2px; }
  button { font: inherit; color: inherit; }
  [hidden] { display: none !important; }

  /* Header */
  .top { display: flex; align-items: center; gap: 22px; padding: 18px 28px 14px; flex-wrap: wrap; }
  .brand { font-family: "Anton", sans-serif; font-size: 26px; letter-spacing: .02em; text-transform: uppercase; display: flex; align-items: center; gap: 12px; margin: 0; font-weight: 400; }
  .live { display: inline-flex; align-items: center; gap: 7px; font: 700 13px "Inter Tight", sans-serif; letter-spacing: .02em; color: var(--muted); text-transform: none; }
  .live i { width: 9px; height: 9px; border-radius: 50%; background: #3A3A3E; }
  .live.on { color: var(--paper); }
  .live.on i { background: var(--red); }
  .tabs { display: flex; gap: 4px; background: var(--tile); border-radius: 999px; padding: 4px; }
  .tab { appearance: none; border: 0; background: transparent; padding: 8px 18px; border-radius: 999px; font-weight: 700; font-size: 15px; color: var(--muted); cursor: pointer; }
  .tab[aria-selected="true"] { background: var(--paper); color: var(--ink); }
  .top .right { margin-left: auto; display: flex; gap: 16px; align-items: center; flex-wrap: wrap; font-size: 14px; color: var(--muted); }
  .top .right a { color: var(--paper); }
  .pill { border: 1px solid var(--line); border-radius: 999px; padding: 5px 12px; white-space: nowrap; }
  .pill b { color: var(--gold); font-weight: 700; }
  .linkish { appearance: none; border: 0; background: none; font-size: 14px; color: var(--muted); text-decoration: underline; cursor: pointer; padding: 0; }

  /* Ticker tape */
  .tape { position: relative; overflow: hidden; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); background: #0F0F10; height: 44px; }
  .tape-in { display: flex; width: max-content; height: 100%; align-items: center; }
  .tape-run { display: flex; align-items: center; gap: 36px; padding-right: 36px; white-space: nowrap; font: 500 15px "DM Mono", monospace; color: var(--muted); }
  .tk b { font-family: "Inter Tight", sans-serif; font-weight: 800; color: var(--paper); margin-right: 8px; letter-spacing: .01em; }
  .tk .up { color: var(--gold); margin-left: 8px; }
  .tk .dn { color: var(--red); margin-left: 8px; }
  .tk.win b, .tk.win { color: var(--gold); }
  .tk.me b { color: var(--gold); }
  .tape-empty { padding: 0 28px; font-size: 14px; color: var(--muted); line-height: 44px; }
  @media (prefers-reduced-motion: no-preference) {
    .tape-in.run { animation: tape var(--dur, 40s) linear infinite; }
    .tape:hover .tape-in { animation-play-state: paused; }
    .live.on i { animation: beat 1.4s ease-in-out infinite; }
  }
  @keyframes tape { from { transform: translateX(0); } to { transform: translateX(-50%); } }
  @keyframes beat { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: .35; transform: scale(.8); } }

  /* Place header */
  main { padding: 20px 28px 32px; max-width: 1500px; margin: 0 auto; }
  .place-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; flex-wrap: wrap; margin-bottom: 18px; }
  .place-head h1 { font-family: "Anton", sans-serif; font-weight: 400; text-transform: uppercase; font-size: clamp(36px, 4.4vw, 60px); line-height: .95; margin: 0; letter-spacing: .005em; }
  .place-head p { margin: 6px 0 0; color: var(--muted); font-size: 16px; }
  .picker { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
  .picker input { width: 280px; }

  /* Tile grid */
  .grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); grid-auto-rows: minmax(150px, auto); gap: 14px; }
  .t { background: var(--tile); border-radius: 24px; padding: 18px 20px; display: flex; flex-direction: column; justify-content: space-between; gap: 10px; position: relative; overflow: hidden; min-width: 0; }
  .t .k { font-size: 15px; color: var(--muted); font-weight: 700; margin: 0; }
  .t .v { font-family: "Anton", sans-serif; font-weight: 400; font-size: 48px; line-height: 1; font-variant-numeric: tabular-nums; }
  .t .v.m { font-size: 30px; line-height: 1.05; }
  .t .s { font-size: 14px; color: var(--muted); margin: 0; }
  .t.paper { background: var(--paper); color: var(--ink); } .t.paper .k, .t.paper .s { color: rgba(11,11,12,.6); }
  .t.red { background: var(--red2); color: var(--paper); } .t.red .k, .t.red .s { color: var(--paper); }
  .t.gold { background: var(--gold); color: var(--ink); } .t.gold .k, .t.gold .s { color: rgba(11,11,12,.65); }
  .w2 { grid-column: span 2; } .w3 { grid-column: span 3; } .w4 { grid-column: span 4; } .w6 { grid-column: span 6; }
  .h2 { grid-row: span 2; }
  @media (max-width: 1100px) { .grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } .w6 { grid-column: span 4; } }
  @media (max-width: 700px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .w3, .w4, .w6 { grid-column: span 2; } .top, main { padding-left: 16px; padding-right: 16px; } }

  /* Tile reactions: gold when something good happened, red when a rival beats you */
  @media (prefers-reduced-motion: no-preference) {
    .t.flash { animation: flash 1.3s ease-out; }
    .t.outbid { animation: alarm 1.6s ease-in-out infinite; }
    .bid { transition: transform .4s ease, background .3s; }
  }
  @keyframes flash { 0% { box-shadow: 0 0 0 0 var(--gold); background: var(--gold); color: var(--ink); } 100% { box-shadow: 0 0 0 0 transparent; } }
  @keyframes alarm { 0%, 100% { box-shadow: inset 0 0 0 3px var(--red); } 50% { box-shadow: inset 0 0 0 3px transparent; } }
  .t.outbid { box-shadow: inset 0 0 0 3px var(--red); }

  /* Switch tile */
  .tile-btn { appearance: none; border: 0; text-align: left; cursor: pointer; }
  .tile-btn:hover { filter: brightness(1.06); }
  .knob { width: 54px; height: 32px; border-radius: 999px; background: #3A3A3E; position: relative; flex-shrink: 0; }
  .knob::after { content: ""; position: absolute; top: 4px; left: 4px; width: 24px; height: 24px; border-radius: 50%; background: var(--paper); transition: transform .2s; }
  .paper .knob { background: var(--ink); }
  .paper .knob::after { transform: translateX(22px); background: var(--gold); }
  .btn { appearance: none; border: 0; border-radius: 14px; padding: 12px 16px; font-weight: 800; font-size: 16px; cursor: pointer; background: var(--paper); color: var(--ink); }
  .btn.dark { background: var(--ink); color: var(--paper); }
  .btn.gold { background: var(--gold); color: var(--ink); }
  .btn.ghost { background: transparent; color: var(--paper); border: 1px solid var(--line); }
  .btn.small { padding: 8px 12px; font-size: 14px; border-radius: 10px; }
  .btn[disabled] { opacity: .6; cursor: wait; }

  /* Live auction tile */
  .bids { display: flex; flex-direction: column; gap: 8px; }
  .bid { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 11px 14px; border-radius: 16px; background: var(--tile2); font-weight: 700; }
  .bid .nm { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .bid .nm small { display: block; font-weight: 500; font-size: 13px; color: var(--muted); }
  .bid b { font-family: "Anton", sans-serif; font-weight: 400; font-size: 26px; white-space: nowrap; }
  .bid b small { font-family: "Inter Tight", sans-serif; font-size: 14px; font-weight: 700; margin-left: 6px; color: var(--muted); }
  .bid.me, .bid.lead.admin { background: var(--gold); color: var(--ink); }
  .bid.me .nm small, .bid.me b small, .bid.lead.admin .nm small, .bid.lead.admin b small { color: rgba(11,11,12,.65); }
  .bid.out { opacity: .45; }
  .verdict { font-weight: 800; font-size: 20px; margin: 0; }
  .verdict.win { color: var(--gold); } .verdict.lose { color: var(--red); }
  .ask { font-size: 15px; color: var(--paper); margin: 0; }

  /* Vertical sliders */
  .slider { align-items: center; text-align: center; }
  .track { position: relative; width: 84px; flex: 1; min-height: 180px; border-radius: 24px; background: var(--tile2); overflow: hidden; cursor: ns-resize; }
  .track:has(input:focus-visible) { outline: 3px solid var(--gold); outline-offset: 3px; }
  .fill { position: absolute; left: 0; right: 0; bottom: 0; background: var(--paper); border-radius: 0 0 24px 24px; }
  .start { position: absolute; left: 10px; right: 10px; height: 3px; background: var(--red); border-radius: 2px; }
  .track output { position: absolute; left: 0; right: 0; top: 12px; font-family: "Anton", sans-serif; font-size: 30px; color: var(--paper); mix-blend-mode: difference; pointer-events: none; }
  .track input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: ns-resize; writing-mode: vertical-lr; direction: rtl; }

  /* Day chips */
  .days { display: flex; gap: 6px; }
  .day { appearance: none; border: 0; flex: 1; height: 40px; border-radius: 12px; display: grid; place-items: center; font-weight: 800; font-size: 14px; cursor: pointer; background: rgba(245,241,232,.08); color: var(--muted); }
  .day[aria-pressed="true"] { background: var(--paper); color: var(--ink); }
  .gold .day { background: rgba(11,11,12,.12); color: rgba(11,11,12,.6); }
  .gold .day[aria-pressed="true"] { background: var(--ink); color: var(--gold); }
  .day[disabled] { opacity: .35; cursor: not-allowed; }

  /* Steppers and segmented control */
  .steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px 16px; }
  .step { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
  .step span { font-size: 14px; color: var(--muted); font-weight: 700; }
  .step .ctl { display: flex; align-items: center; gap: 6px; }
  .step .ctl b { font-family: "Anton", sans-serif; font-weight: 400; font-size: 26px; min-width: 42px; text-align: center; }
  .pm { appearance: none; border: 0; width: 32px; height: 32px; border-radius: 10px; background: var(--tile2); font-weight: 800; font-size: 18px; cursor: pointer; line-height: 1; }
  .seg { display: flex; gap: 4px; background: var(--tile2); border-radius: 14px; padding: 4px; }
  .seg button { appearance: none; border: 0; flex: 1; background: transparent; border-radius: 10px; padding: 10px 8px; font-weight: 700; color: var(--muted); cursor: pointer; }
  .seg button[aria-pressed="true"] { background: var(--paper); color: var(--ink); }

  input[type=text], input[type=search], input[type=url] { font: inherit; font-size: 15px; color: var(--paper); padding: 10px 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--tile2); width: 100%; min-width: 0; }
  input::placeholder { color: #8C877E; }
  .row { display: flex; gap: 8px; align-items: center; }
  input.perk-in { font-family: "Anton", sans-serif; font-size: 28px; background: transparent; border: 0; border-bottom: 2px solid var(--line); border-radius: 0; padding: 4px 0; text-transform: none; }
  .perk-in:focus { border-bottom-color: var(--gold); outline: none; }
  .dishes { font-size: 14px; color: var(--paper); margin: 0; }

  /* Bars, lists, tables */
  .bars { display: flex; align-items: flex-end; gap: 8px; height: 100%; min-height: 110px; }
  .bars i { flex: 1; background: #333336; border-radius: 6px 6px 3px 3px; min-height: 4px; transition: height .5s ease; }
  .bars i.hi { background: var(--gold); }
  .bars-x { display: flex; justify-content: space-between; font-size: 13px; color: var(--muted); }
  table { border-collapse: collapse; width: 100%; font-size: 15px; }
  th, td { text-align: left; padding: 9px 6px; border-bottom: 1px solid var(--line); white-space: nowrap; }
  th { font-size: 13px; color: var(--muted); font-weight: 700; }
  td.n, th.n { text-align: right; font-variant-numeric: tabular-nums; }
  tr.top1 td { color: var(--gold); }
  .list { display: flex; flex-direction: column; gap: 8px; overflow-y: auto; }
  .item { display: flex; justify-content: space-between; align-items: center; gap: 12px; background: var(--tile2); border-radius: 14px; padding: 11px 14px; flex-wrap: wrap; }
  .item small { display: block; color: var(--muted); font-size: 13px; }
  .item .acts { display: flex; gap: 6px; }
  .feed .item { font-size: 14px; }
  .feed .item.win { background: var(--gold); color: var(--ink); }
  .feed .item.win small { color: rgba(11,11,12,.6); }
  .empty { color: var(--muted); font-size: 15px; margin: 0; }
  .pick { display: flex; flex-direction: column; gap: 6px; overflow-y: auto; max-height: 360px; }
  .pick button { appearance: none; border: 0; background: var(--tile2); border-radius: 12px; padding: 10px 12px; text-align: left; cursor: pointer; display: flex; justify-content: space-between; gap: 10px; font-weight: 700; }
  .pick button small { color: var(--muted); font-weight: 500; }
  .pick button.on { background: var(--paper); color: var(--ink); }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: #3A3A3E; display: inline-block; margin-right: 8px; }
  .dot.on { background: var(--red); }

  /* Toast and overlays */
  .toast { position: fixed; bottom: 96px; left: 50%; transform: translateX(-50%); background: var(--paper); color: var(--ink); padding: 10px 18px; border-radius: 999px; font-weight: 700; opacity: 0; transition: opacity .2s; pointer-events: none; z-index: 95; }
  .toast.show { opacity: 1; }
  .signin, .pay { position: fixed; inset: 0; z-index: 120; display: none; place-items: center; background: rgba(11,11,12,.86); padding: 20px; }
  .signin.show, .pay.show { display: grid; }
  .signin-card { background: var(--tile); border-radius: 24px; padding: 32px; max-width: 380px; text-align: center; }
  .signin-card h2 { font-family: "Anton", sans-serif; font-weight: 400; text-transform: uppercase; font-size: 40px; line-height: .95; margin: 0 0 18px; }
  .signin-card .btn { width: 100%; display: inline-flex; justify-content: center; text-decoration: none; background: var(--red2); color: var(--paper); }
  .signin-card .linkish { margin-top: 14px; }
  .pay-card { background: #fff; color: var(--ink); border-radius: 20px; width: min(520px, 100%); max-height: 92vh; overflow: auto; padding: 20px; position: relative; }
  .pay-card h2 { font-family: "Anton", sans-serif; font-weight: 400; text-transform: uppercase; font-size: 30px; margin: 0 0 12px; }
  .pay-x { position: absolute; top: 12px; right: 14px; background: none; border: 0; font-size: 26px; cursor: pointer; color: var(--ink); }
  #whop-checkout { min-height: 420px; }
${dockCss}
</style>
</head>
<body>
<header class="top">
  <h1 class="brand">PickMe <span class="live" id="liveDot"><i></i><span id="liveTxt">Quiet</span></span></h1>
  <div class="tabs" role="tablist" id="tabs" hidden>
    <button class="tab" role="tab" data-tab="market" aria-selected="true">Market</button>
    <button class="tab" role="tab" data-tab="place" aria-selected="false">Places</button>
  </div>
  <div class="right">
    <span class="pill" id="mode">Loading</span>
    <a class="admin-only" href="/live" target="_blank" rel="noopener" hidden>Big screen</a>
    <a href="/">Home</a>
    <span id="me"></span>
    <button class="linkish admin-only" type="button" id="resetBtn" hidden>Reset demo</button>
  </div>
</header>
<div class="tape" aria-label="Live offers" id="tape"><div class="tape-in" id="tapeIn"></div></div>

<main>
  <section id="market" hidden></section>
  <section id="place"></section>
</main>

<div class="toast" id="toast" role="status"></div>
<div class="signin" id="signin" role="dialog" aria-modal="true" aria-labelledby="signin-h">
  <div class="signin-card">
    <h2 id="signin-h">Your restaurant dashboard</h2>
    <a class="btn" href="/auth/whop">Sign in with Whop</a>
    <button class="linkish" type="button" id="useKey">I have a dashboard key</button>
  </div>
</div>
<div class="pay" id="pay" role="dialog" aria-modal="true" aria-labelledby="pay-h">
  <div class="pay-card">
    <button class="pay-x" type="button" id="payX" aria-label="Close">&times;</button>
    <h2 id="pay-h">Turn on your agent</h2>
    <div id="whop-checkout"></div>
  </div>
</div>
${dockHtml}

<script>
const DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const CALM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let state = { merchants: [], events: [], me: null, bookingMode: "dry" };
let admin = false, tab = "market", selectedId = null, query = "";
let market = null, live = null, mine = null;
let builtFor = "", lastWins = {}, lastTape = "";
let key = "";
try { key = new URLSearchParams(location.search).get("key") || localStorage.getItem("pickme_key") || ""; if (key) localStorage.setItem("pickme_key", key); } catch (e) {}

async function api(path, opts = {}) {
  const res = await fetch(path, { ...opts, headers: { "Content-Type": "application/json", "x-dashboard-key": key, ...(opts.headers || {}) } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || ("Request failed (" + res.status + ")"));
  return body;
}
const $ = (id) => document.getElementById(id);
function toast(text) { const t = $("toast"); t.textContent = text; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 2200); }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }
const money = (n) => "$" + Math.round(n || 0).toLocaleString("en-US");
const plural = (n, a, b) => n === 1 ? a : b;

// Numbers count up to their new value instead of jumping
function countTo(el, to, fmt) {
  if (!el) return;
  fmt = fmt || ((x) => Math.round(x).toLocaleString("en-US"));
  const from = +(el.dataset.v || 0);
  el.dataset.v = to;
  if (CALM || from === to) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), dur = 700;
  const step = (now) => { const p = Math.min(1, (now - t0) / dur); const e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(from + (to - from) * e); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function flash(el) { if (!el || CALM) return; el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash"); }

/* ---------- Ticker tape ---------- */
function renderTape() {
  const items = [];
  const L = admin ? live : (mine && mine.live);
  if (L && L.bids && L.bids.length) {
    const lead = leader(L);
    L.bids.forEach(b => {
      const d = b.discount - b.startDiscount, p = b.points - b.startPoints;
      const move = b.last === "raised" ? '<span class="up">&#9650; ' + (d > 0 ? "+" + d + "%" : "+" + p + "x") + '</span>' : b.last === "passed" ? '<span class="dn">&#9660; out</span>' : "";
      items.push('<span class="tk' + (b.me ? " me" : "") + (lead && lead.n === b.n && L.status === "booked" ? " win" : "") + '"><b>' + esc(b.name) + '</b>' + b.discount + '% &middot; ' + b.points + 'x' + move + '</span>');
    });
  }
  [...state.events].reverse().slice(-14).reverse().forEach(e => {
    if (e.type === "agent") return;
    const t = e.text.length > 70 ? e.text.slice(0, 68).replace(/[ ,.:;]+[^ ]*$/, "") + "..." : e.text;
    items.push('<span class="tk' + (e.type === "win" ? " win" : "") + '">' + esc(t) + '</span>');
  });
  const html = items.join("");
  if (html === lastTape) return;
  lastTape = html;
  const box = $("tapeIn");
  if (!items.length) { box.className = "tape-in"; box.innerHTML = '<span class="tape-empty">Offers show up here the moment a group asks.</span>'; return; }
  box.innerHTML = '<div class="tape-run">' + html + '</div><div class="tape-run" aria-hidden="true">' + html + '</div>';
  box.style.setProperty("--dur", Math.max(25, items.length * 6) + "s");
  box.className = "tape-in run";
}

/* ---------- Live auction helpers ---------- */
function leader(L) {
  if (!L || !L.bids || !L.bids.length) return null;
  if (L.winner) return L.bids.find(b => b.n === L.winner) || null;
  return [...L.bids].filter(b => b.last !== "passed").sort((a, b) => b.value - a.value)[0] || null;
}
const STATUS = { collecting: "Collecting offers", bidding: "Bidding", voting: "Group is voting", booked: "Booked", idle: "No offers" };
function liveTile(L, opts) {
  // opts: { mine: true } shows the owner's row in gold and a plain verdict
  if (!L || !L.bids || !L.bids.length) {
    const why = L && opts.mine && !L.in ? "A group is asking, but your place wasn't a fit this time." : "Waiting for the next group to ask.";
    return '<p class="k">Live auction</p><p class="v m">Nothing live</p><p class="s">' + why + '</p>';
  }
  const lead = leader(L);
  const rows = [...L.bids].sort((a, b) => b.value - a.value).slice(0, 4).map(b => {
    const cls = "bid" + (b.me ? " me" : "") + (!opts.mine && lead && b.n === lead.n ? " lead admin" : "") + (b.last === "passed" ? " out" : "");
    return '<div class="' + cls + '"><span class="nm">' + esc(opts.mine && b.me ? "You" : b.name) + '<small>' + esc(b.short || "") + (b.time ? " &middot; " + esc(b.time) : "") + '</small></span><b>' + b.discount + '%<small>' + b.points + 'x</small></b></div>';
  }).join("");
  let verdict = "";
  if (opts.mine) {
    const me = L.bids.find(b => b.me);
    const winning = me && lead && me.n === lead.n;
    verdict = L.status === "booked" ? (winning ? '<p class="verdict win">You won this group</p>' : '<p class="verdict lose">Another place won</p>')
      : winning ? '<p class="verdict win">You\\u2019re winning</p>' : '<p class="verdict lose">You\\u2019re behind</p>';
  } else if (lead) {
    verdict = '<p class="verdict win">' + esc(lead.name) + (L.status === "booked" ? " won" : " leads") + '</p>';
  }
  const head = esc(STATUS[L.status] || L.status) + " &middot; group of " + L.party + (L.dayName ? " &middot; " + esc(L.dayName) : "") + (L.raises ? " &middot; " + L.raises + plural(L.raises, " raise", " raises") : "");
  return '<p class="k">' + head + '</p>' + (!opts.mine && L.ask ? '<p class="ask">"' + esc(L.ask) + '"</p>' : "") + '<div class="bids">' + rows + '</div>' + verdict;
}
function amBehind(L) {
  if (!L || !L.bids || L.status !== "bidding") return false;
  const me = L.bids.find(b => b.me), lead = leader(L);
  return !!(me && lead && me.n !== lead.n);
}

/* ---------- Place view (what an owner sees) ---------- */
function sig(m) { return m.id + "|" + m.active + "|" + JSON.stringify(m.rules) + "|" + (m.whop && m.whop.status) + "|" + (m.profile ? m.profile.source + m.profile.dishes.length : ""); }
const busy = () => { const a = document.activeElement; return a && $("place").contains(a) && (a.tagName === "INPUT"); };

function placeList() {
  const q = query.trim().toLowerCase();
  return state.merchants.filter(m => !q || (m.name + " " + (m.area || "") + " " + m.short + " " + (m.tags || []).join(" ")).toLowerCase().includes(q));
}
function pickerHtml() {
  if (!admin && state.merchants.length < 2) return "";
  const list = placeList().sort((a, b) => (b.active - a.active) || ((b.stats && b.stats.offers || 0) - (a.stats && a.stats.offers || 0))).slice(0, 60);
  return '<div class="t w6" style="min-height:0"><div class="row"><input type="search" id="placeSearch" placeholder="Search ' + state.merchants.length + ' places by name, area or food" value="' + esc(query) + '" aria-label="Search places">' +
    (admin ? '<button class="btn small gold" type="button" id="importBtn">Add Bilt places</button>' : '') + '</div>' +
    '<p class="s" id="importNote"></p><div class="pick" id="pick">' + list.map(m => '<button type="button" data-pick="' + m.id + '" class="' + (m.id === selectedId ? "on" : "") + '"><span><i class="dot' + (m.active ? " on" : "") + '"></i>' + esc(m.name) + '</span><small>' + esc(m.area || m.short) + '</small></button>').join("") + '</div></div>';
}
function slider(name, label, val, min, max, start, unit) {
  const pct = (v) => ((v - min) / (max - min)) * 100;
  return '<div class="t slider h2"><p class="k">' + label + '</p><div class="track"><div class="fill" style="height:' + pct(val) + '%"></div><div class="start" style="bottom:' + pct(start) + '%" title="Starting offer"></div>' +
    '<output>' + val + unit + '</output><input type="range" name="' + name + '" min="' + min + '" max="' + max + '" value="' + val + '" data-min="' + min + '" data-max="' + max + '" data-unit="' + unit + '" aria-label="' + label + '"></div>' +
    '<p class="s">Starts at ' + start + unit + '</p></div>';
}
function stepper(name, label, val) {
  return '<div class="step"><span>' + label + '</span><div class="ctl"><button class="pm" type="button" data-step="' + name + '" data-d="-1" aria-label="Less ' + label + '">&minus;</button><b>' + val + '</b><button class="pm" type="button" data-step="' + name + '" data-d="1" aria-label="More ' + label + '">+</button></div></div>';
}
function dayChips(group, on, enabled) {
  return '<div class="days" data-group="' + group + '">' + DAYS.map(d => '<button type="button" class="day" data-day="' + d + '" aria-pressed="' + on.includes(d) + '"' + (enabled && !enabled.includes(d) ? " disabled" : "") + ' aria-label="' + d + '">' + d.charAt(0) + '</button>').join("") + '</div>';
}

function buildPlace(m) {
  const r = m.rules, paid = m.whop && m.whop.status === "active", studio = m.kind === "studio";
  const maxD = r.maxDiscountPct ?? r.discountPct, maxP = r.maxPointsMultiplier ?? r.pointsMultiplier;
  const agent = '<button type="button" class="t tile-btn ' + (m.active ? "paper" : "") + '" data-act="toggle" aria-pressed="' + m.active + '"><span class="knob"></span><span><span class="v" style="display:block">' + (m.active ? "On" : "Off") + '</span><span class="s">' + (m.active ? "Your agent is bidding" : "Your agent is paused") + '</span></span></button>';
  const whop = paid ? '<div class="t red"><p class="k">Whop</p><div><div class="v m">Paid</div><p class="s">Pro, $29.99 a month</p></div></div>'
    : '<div class="t"><p class="k">Whop</p><div><div class="v m">Not paid</div><p class="s">Pay to turn bidding on</p></div><button class="btn" type="button" data-act="join" style="background:var(--red2);color:var(--paper)">Turn on with Whop</button></div>';
  const tiles = [
    agent, whop,
    '<div class="t w2 h2" id="liveTile"></div>',
    studio ? "" : slider("maxDiscountPct", "Max discount", maxD, 0, 60, r.discountPct, "%"),
    slider("maxPointsMultiplier", "Max points", maxP, 1, 10, r.pointsMultiplier, "x"),
    '<div class="t" id="tOffers"><p class="k">Offers sent</p><div class="v" data-n="offers">0</div></div>',
    '<div class="t" id="tWins"><p class="k">Groups won</p><div class="v" data-n="wins" style="color:var(--gold)">0</div></div>',
    studio ? '<div class="t"><p class="k">Bids with</p><div class="v m">Points</div><p class="s">Studios raise points</p></div>' : "",
    '<div class="t gold w2"><p class="k">Slow nights. Your agent bids hardest here</p>' + dayChips("slowNights", r.slowNights || [], r.days) + '</div>',
    '<div class="t w2"><p class="k">Open to groups</p>' + dayChips("days", r.days) + '</div>',
    '<div class="t w2"><p class="k">Perk on every deal</p><input class="perk-in" type="text" name="perk" value="' + esc(r.perk) + '" aria-label="Perk" maxlength="80"><p class="s">Press Enter to save</p></div>',
    '<div class="t w2"><p class="k">Starting offer and limits</p><div class="steps">' + (studio ? "" : stepper("discountPct", "Start %", r.discountPct)) + stepper("pointsMultiplier", "Start points", r.pointsMultiplier) + stepper("minParty", "Min group", r.minParty) + stepper("capPerNight", "Groups per night", r.capPerNight) + '</div></div>',
    studio ? "" : '<div class="t w2"><p class="k">To beat a rival, raise</p><div class="seg" data-group="bidWith">' + [["discount","Discount"],["points","Bilt points"],["both","Both"]].map(o => '<button type="button" data-val="' + o[0] + '" aria-pressed="' + ((r.bidWith || "discount") === o[0]) + '">' + o[1] + '</button>').join("") + '</div><p class="s">Never past your max</p></div>',
    '<div class="t w2"><p class="k">Menu</p>' + (m.profile ? '<p class="dishes">' + esc(m.profile.dishes.slice(0, 4).join(", ") || "No dishes found") + (m.profile.entreePrice ? ". Mains about $" + m.profile.entreePrice : "") + '</p>' : '<p class="s">Your agent reads your website so offers mention real dishes.</p>') +
      '<form class="row" data-act="onboard"><input type="text" name="url" placeholder="your-restaurant.com/menu" value="' + esc(m.profile ? m.profile.source : "") + '" aria-label="Website"><button class="btn small" type="submit">' + (m.profile ? "Read again" : "Teach agent") + '</button></form></div>',
    '<div class="t" id="tSeats"><p class="k">Seats filled</p><div class="v" data-n="seats">0</div><p class="s" data-n="slow">0 on slow nights</p></div>',
    '<div class="t" id="tRate"><p class="k">Win rate</p><div class="v" data-n="rate">0%</div></div>',
    '<div class="t w2" id="tMoney"><p class="k">Money from groups</p><div class="v" data-n="money">$0</div><p class="s" data-n="fee"></p></div>',
    '<div class="t w2" id="tRating"><p class="k">Group rating</p><div class="v" data-n="rating">No ratings</div><p class="s" data-n="ratingCount"></p></div>',
    '<div class="t w6" id="tGroups" style="min-height:0"></div>',
  ].join("");
  return '<div class="place-head" data-id="' + m.id + '"><div><h1>' + esc(m.name) + '</h1><p>' + esc([studio ? "Studio" : "", m.short, m.area].filter(Boolean).join(", ")) + '</p></div></div>' +
    '<div class="grid resto" data-id="' + m.id + '">' + tiles + '</div>';
}

function renderPlace() {
  const box = $("place");
  if (!state.merchants.length) {
    box.innerHTML = '<div class="place-head"><div><h1>Add your restaurant</h1><p>Type the name exactly as it shows on Bilt.</p></div></div>' + addForm();
    builtFor = ""; return;
  }
  if (!selectedId || !state.merchants.some(m => m.id === selectedId)) selectedId = (state.merchants.find(m => m.stats && m.stats.offers) || state.merchants[0]).id;
  const m = state.merchants.find(x => x.id === selectedId);
  const s = sig(m) + "|" + query + "|" + state.merchants.length;
  if (s !== builtFor && !busy()) {
    box.innerHTML = buildPlace(m) + '<div class="grid" style="margin-top:14px">' + pickerHtml() + '</div>' + (admin || state.merchants.length ? addForm() : "");
    builtFor = s;
    box.querySelectorAll("[data-n]").forEach(el => delete el.dataset.v);
  }
  updatePlaceNumbers(m);
}
function addForm() {
  return '<form class="row" id="addForm" style="margin-top:14px;max-width:560px"><input type="text" id="addName" placeholder="Add a restaurant by its Bilt name" aria-label="Restaurant name" required><button class="btn small" type="submit">Add</button></form><p class="s" id="addErr" role="alert" style="color:var(--red)"></p>';
}
function updatePlaceNumbers(m) {
  const box = $("place"); if (!box.querySelector(".resto")) return;
  const rows = admin ? (market ? market.rows : []) : (mine ? mine.rows : []);
  const row = rows.find(x => x.id === m.id) || { offers: m.stats ? m.stats.offers : 0, wins: m.stats ? m.stats.wins : 0, seats: 0, slowSeats: 0, revenue: 0, fee: 0, winRate: 0, rating: null, ratingCount: 0 };
  const n = (k) => box.querySelector('[data-n="' + k + '"]');
  countTo(n("offers"), row.offers); countTo(n("wins"), row.wins); countTo(n("seats"), row.seats);
  countTo(n("rate"), row.winRate, (x) => Math.round(x) + "%"); countTo(n("money"), row.revenue, money);
  n("slow").textContent = row.slowSeats + " on slow nights";
  n("fee").textContent = row.seats ? "PickMe fee " + money(row.fee) : "You only pay when a group books";
  n("rating").textContent = row.rating == null ? "No ratings" : row.rating + " / 5";
  n("ratingCount").textContent = row.ratingCount ? row.ratingCount + plural(row.ratingCount, " group rated you", " groups rated you") : "Groups rate you after dinner";
  if (lastWins[m.id] != null && row.wins > lastWins[m.id]) { flash($("tWins")); flash($("tMoney")); toast("You won a group"); }
  lastWins[m.id] = row.wins;

  // Live tile: an admin sees real names with this place in gold; an owner sees rivals unnamed
  let L = admin ? live : (mine && mine.live);
  if (admin && L && L.bids) L = { ...L, in: L.bids.some(b => b.name === m.name), bids: L.bids.map(b => ({ ...b, me: b.name === m.name })) };
  const lt = $("liveTile");
  const html = liveTile(L, { mine: true });
  if (lt.dataset.h !== html) { lt.innerHTML = html; lt.dataset.h = html; }
  lt.classList.toggle("outbid", amBehind(L));

  // Upcoming groups
  const bks = (admin ? (market ? market.bookings : []) : (mine ? mine.bookings : [])).filter(b => b.merchantId === m.id);
  const g = $("tGroups");
  const gh = '<p class="k">Upcoming groups</p>' + (bks.length ? '<div class="list">' + bks.map(bookingRow).join("") + '</div>' : '<p class="empty">No groups yet. When a group picks you, they show up here.</p>');
  if (g.dataset.h !== gh) { g.innerHTML = gh; g.dataset.h = gh; }
}
function bookingRow(b) {
  const how = b.how === "bilt" ? "Booked through Bilt" : b.how === "resy" ? "Resy link sent" : "Demo booking";
  const extra = [b.reminderAt ? "reminder sent" : "", b.rating ? "rated " + b.rating + "/5" : b.ratingAskedAt ? "rating asked" : ""].concat(b.notes || []).filter(Boolean).join(", ");
  return '<div class="item" data-bk="' + b.id + '"><div><strong>' + (admin && tab === "market" ? esc(b.merchantName) + ", " : "") + esc(b.dayName) + ' ' + esc(b.time) + ', ' + b.party + ' people</strong><small>' + b.discountPct + '% off, ' + b.pointsMultiplier + 'x points. ' + how + (extra ? ". " + esc(extra) : "") + '</small></div>' +
    (admin ? '<div class="acts"><button class="btn small ghost" data-act="remind">Send reminder</button><button class="btn small ghost" data-act="rate">Ask for rating</button></div>' : '') + '</div>';
}

/* ---------- Market view (admin only) ---------- */
let marketBuilt = false, lastGroups = null;
function buildMarket() {
  $("market").innerHTML = '<div class="place-head"><div><h1>The market</h1><p>Every place, every bid, right now.</p></div></div><div class="grid">' +
    '<div class="t" id="mGroups"><p class="k">Groups booked</p><div class="v" data-m="groups">0</div></div>' +
    '<div class="t"><p class="k">Seats filled</p><div class="v" data-m="seats">0</div></div>' +
    '<div class="t gold"><p class="k">On slow nights</p><div class="v" data-m="slow">0</div></div>' +
    '<div class="t red w2" id="mRev"><p class="k">Money sent to restaurants</p><div class="v" data-m="revenue">$0</div></div>' +
    '<div class="t"><p class="k">Our fees</p><div class="v m" data-m="fees">$0</div></div>' +
    '<div class="t w3 h2" id="mLive"></div>' +
    '<div class="t w3 h2"><p class="k">Top places</p><div style="overflow:auto"><table><thead><tr><th>Place</th><th class="n">Offers</th><th class="n">Won</th><th class="n">Seats</th><th class="n">Money</th></tr></thead><tbody id="mBoard"></tbody></table></div></div>' +
    '<div class="t w2" id="mMovers"></div>' +
    '<div class="t"><p class="k">Agents on</p><div class="v" data-m="on">0</div><p class="s" data-m="total"></p></div>' +
    '<div class="t w3 h2 feed" id="mFeed"></div>' +
    '<div class="t w3"><p class="k">Offers by hour</p><div class="bars" id="mBars"></div><div class="bars-x" id="mBarsX"></div></div>' +
    '<div class="t w6" id="mGroupsList" style="min-height:0"></div>' +
    '</div>';
  marketBuilt = true;
}
function renderMarket() {
  if (!marketBuilt) buildMarket();
  const box = $("market"), q = (k) => box.querySelector('[data-m="' + k + '"]');
  if (market) {
    const t = market.total;
    countTo(q("groups"), t.groups); countTo(q("seats"), t.seats); countTo(q("slow"), t.slowSeats);
    countTo(q("revenue"), t.revenue, money); countTo(q("fees"), t.fees, money);
    if (lastGroups != null && t.groups > lastGroups) { flash($("mGroups")); flash($("mRev")); }
    lastGroups = t.groups;
    const top = market.rows.filter(x => x.offers > 0).sort((a, b) => b.wins - a.wins || b.offers - a.offers).slice(0, 7);
    const bh = top.length ? top.map((x, i) => '<tr class="' + (i === 0 && x.wins ? "top1" : "") + '"><td><strong>' + esc(x.name) + '</strong></td><td class="n">' + x.offers + '</td><td class="n">' + x.wins + '</td><td class="n">' + x.seats + '</td><td class="n">' + money(x.revenue) + '</td></tr>').join("") : '<tr><td colspan="5" class="empty">No offers yet.</td></tr>';
    if ($("mBoard").innerHTML !== bh) $("mBoard").innerHTML = bh;
    const gl = '<p class="k">Groups</p>' + (market.bookings.length ? '<div class="list">' + market.bookings.map(bookingRow).join("") + '</div>' : '<p class="empty">No groups booked yet.</p>');
    const g = $("mGroupsList"); if (g.dataset.h !== gl) { g.innerHTML = gl; g.dataset.h = gl; }
  }
  const on = state.merchants.filter(m => m.active).length;
  countTo(q("on"), on); q("total").textContent = "of " + state.merchants.length + " places";
  const lh = liveTile(live, { mine: false });
  if ($("mLive").dataset.h !== lh) { $("mLive").innerHTML = lh; $("mLive").dataset.h = lh; }
  // Biggest raises in the current auction
  const movers = live && live.bids ? [...live.bids].map(b => ({ b, up: (b.discount - b.startDiscount) + (b.points - b.startPoints) })).filter(x => x.up > 0).sort((a, b) => b.up - a.up).slice(0, 3) : [];
  const mh = '<p class="k">Biggest raises</p>' + (movers.length ? '<div class="list">' + movers.map(x => '<div class="item"><strong>' + esc(x.b.name) + '</strong><span>' + x.b.startDiscount + '% to <b style="color:var(--gold)">' + x.b.discount + '%</b>, ' + x.b.startPoints + 'x to ' + x.b.points + 'x</span></div>').join("") + '</div>' : '<p class="empty">No raises yet in this auction.</p>');
  if ($("mMovers").dataset.h !== mh) { $("mMovers").innerHTML = mh; $("mMovers").dataset.h = mh; }
  // Activity
  const ev = state.events.filter(e => e.type !== "agent").slice(0, 8);
  const fh = '<p class="k">Activity</p>' + (ev.length ? '<div class="list">' + ev.map(e => '<div class="item ' + (e.type === "win" ? "win" : "") + '"><span>' + esc(e.text.length > 110 ? e.text.slice(0, 108) + "..." : e.text) + '</span><small>' + new Date(e.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + '</small></div>').join("") + '</div>' : '<p class="empty">Nothing yet. Tag @PickMe in a group chat to start.</p>');
  if ($("mFeed").dataset.h !== fh) { $("mFeed").innerHTML = fh; $("mFeed").dataset.h = fh; }
  // Offers by hour, from the recent events
  const hours = {};
  state.events.filter(e => e.type === "offer").forEach(e => { const h = new Date(e.at).getHours(); hours[h] = (hours[h] || 0) + 1; });
  const now = new Date().getHours(), span = [];
  for (let i = 7; i >= 0; i--) span.push((now - i + 24) % 24);
  const max = Math.max(1, ...span.map(h => hours[h] || 0));
  const bars = span.map(h => '<i class="' + (h === now ? "hi" : "") + '" style="height:' + Math.round(((hours[h] || 0) / max) * 100) + '%" title="' + (hours[h] || 0) + ' offers"></i>').join("");
  if ($("mBars").innerHTML !== bars) { $("mBars").innerHTML = bars; $("mBarsX").innerHTML = span.map(h => '<span>' + ((h % 12) || 12) + (h < 12 ? "a" : "p") + '</span>').join(""); }
}

/* ---------- Load loop ---------- */
function setTab(t) {
  tab = t;
  document.querySelectorAll(".tab").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === t));
  $("market").hidden = t !== "market"; $("place").hidden = t !== "place";
  render();
}
function render() {
  const L = admin ? live : (mine && mine.live);
  const on = !!(L && L.bids && L.bids.length && L.status !== "booked" && L.status !== "idle");
  $("liveDot").classList.toggle("on", on); $("liveTxt").textContent = on ? "Live auction" : "Quiet";
  renderTape();
  if (admin && tab === "market") renderMarket(); else renderPlace();
}
async function load() {
  try {
    state = await api("/api/state");
    $("signin").classList.remove("show");
    admin = !!(state.me && state.me.admin);
    document.querySelectorAll(".admin-only").forEach(el => el.hidden = !admin);
    $("tabs").hidden = !admin;
    if (!admin) tab = "place";
    $("market").hidden = tab !== "market"; $("place").hidden = tab !== "place";
    $("mode").innerHTML = state.bookingMode === "live" ? "Bookings <b>live on Bilt</b>" : "Bookings <b>demo mode</b>";
    $("me").innerHTML = state.me && state.me.email ? esc(state.me.name || state.me.email) + ' &middot; <a href="/auth/logout">Sign out</a>' : "";
    if (admin) { [market, live] = await Promise.all([api("/api/results").catch(() => null), api("/api/live").catch(() => null)]); }
    else { mine = await api("/api/mine").catch(() => null); }
    render();
  } catch (e) {
    if (/sign in|key/i.test(e.message)) { $("signin").classList.add("show"); return; }
    $("mode").textContent = e.message;
  }
}

/* ---------- Saving changes ---------- */
const cur = () => state.merchants.find(m => m.id === selectedId);
async function saveRules(patch, msg) {
  const m = cur(); if (!m) return;
  try {
    const out = await api("/api/merchants/" + m.id, { method: "PATCH", body: JSON.stringify({ rules: patch }) });
    Object.assign(m, out); toast(msg || "Saved"); builtFor = ""; renderPlace();
  } catch (e) { toast(e.message); }
}

document.addEventListener("input", (ev) => {
  const r = ev.target;
  if (r.type === "range") {
    const min = +r.dataset.min, max = +r.dataset.max, v = +r.value;
    r.parentElement.querySelector(".fill").style.height = ((v - min) / (max - min)) * 100 + "%";
    r.parentElement.querySelector("output").textContent = v + r.dataset.unit;
  }
  if (r.id === "placeSearch") {
    query = r.value;
    const list = placeList().slice(0, 60);
    $("pick").innerHTML = list.map(m => '<button type="button" data-pick="' + m.id + '" class="' + (m.id === selectedId ? "on" : "") + '"><span><i class="dot' + (m.active ? " on" : "") + '"></i>' + esc(m.name) + '</span><small>' + esc(m.area || m.short) + '</small></button>').join("") || '<p class="empty">No match.</p>';
  }
});
document.addEventListener("change", (ev) => {
  const r = ev.target;
  if (r.type === "range") { r.blur(); saveRules({ [r.name]: +r.value }, r.name === "maxDiscountPct" ? "Max discount is " + r.value + "%" : "Max points is " + r.value + "x"); }
});
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") closeCheckout();
  if (ev.key === "Enter" && ev.target.name === "perk") { ev.preventDefault(); ev.target.blur(); saveRules({ perk: ev.target.value }, "Perk saved"); }
});

document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("[data-tab]"); if (t) return setTab(t.dataset.tab);
  const p = ev.target.closest("[data-pick]"); if (p) { selectedId = p.dataset.pick; builtFor = ""; if (admin) setTab("place"); else renderPlace(); window.scrollTo({ top: 0, behavior: CALM ? "auto" : "smooth" }); return; }
  const m = cur();
  const day = ev.target.closest(".day");
  if (day && m) {
    const group = day.parentElement.dataset.group;
    const list = new Set(m.rules[group] || []);
    list.has(day.dataset.day) ? list.delete(day.dataset.day) : list.add(day.dataset.day);
    const patch = { [group]: DAYS.filter(d => list.has(d)) };
    if (group === "days") patch.slowNights = (m.rules.slowNights || []).filter(d => list.has(d));
    return saveRules(patch, group === "days" ? "Open nights saved" : "Slow nights saved");
  }
  const st = ev.target.closest("[data-step]");
  if (st && m) { const k = st.dataset.step; return saveRules({ [k]: (m.rules[k] || 0) + +st.dataset.d }); }
  const seg = ev.target.closest(".seg button");
  if (seg && m) return saveRules({ bidWith: seg.dataset.val }, "Your agent raises " + seg.textContent.toLowerCase());
  const btn = ev.target.closest("[data-act]");
  if (!btn || btn.tagName === "FORM") return;
  const bk = btn.closest("[data-bk]");
  if (bk) {
    try { await api("/api/bookings/" + bk.dataset.bk + "/" + btn.dataset.act, { method: "POST" }); toast(btn.dataset.act === "remind" ? "Reminder sent to the group" : "Rating question sent"); load(); }
    catch (e) { toast(e.message); }
    return;
  }
  if (!m) return;
  try {
    if (btn.dataset.act === "toggle") {
      const on = !m.active;
      await api("/api/merchants/" + m.id, { method: "PATCH", body: JSON.stringify({ active: on }) });
      toast(on ? "Your agent is on" : "Your agent is off"); await load();
    }
    if (btn.dataset.act === "join") {
      const res = await api("/api/merchants/" + m.id + "/join", { method: "POST", body: "{}" });
      if (res.plan) openCheckout(res.plan, m.id);
      else if (res.checkoutUrl) window.open(res.checkoutUrl, "_blank", "noopener");
      else toast("Add WHOP_PLAN_ID to turn on Whop checkout");
    }
  } catch (e) { toast(e.message); }
});

document.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const form = ev.target;
  if (form.id === "addForm") {
    $("addErr").textContent = "";
    try { const out = await api("/api/merchants", { method: "POST", body: JSON.stringify({ name: $("addName").value.trim() }) }); selectedId = out.id; toast("Restaurant added"); builtFor = ""; await load(); }
    catch (e) { $("addErr").textContent = e.message; }
    return;
  }
  if (form.dataset.act === "onboard") {
    const m = cur(), b = form.querySelector("button");
    b.disabled = true; b.textContent = "Reading your site...";
    try { await api("/api/merchants/" + m.id + "/onboard", { method: "POST", body: JSON.stringify({ url: form.querySelector("input").value.trim() }) }); toast("Your agent learned the menu"); builtFor = ""; await load(); }
    catch (e) { toast(e.message); b.disabled = false; b.textContent = "Teach agent"; }
  }
});

document.addEventListener("click", async (ev) => {
  if (ev.target.id !== "importBtn") return;
  const b = ev.target, n = $("importNote");
  b.disabled = true; n.textContent = "Searching Bilt...";
  try { const r = await api("/api/import", { method: "POST", body: "{}" }); n.textContent = "Added " + r.added + ". " + r.restaurants + " restaurants and bars, " + r.studios + " studios. " + (r.done ? "All areas searched." : r.progress + "% of areas searched."); builtFor = ""; await load(); }
  catch (e) { n.textContent = e.message; }
  b.disabled = false;
});
$("resetBtn").addEventListener("click", async () => {
  if (!confirm("Clear the feed, stats and group sessions? Restaurants and deals stay.")) return;
  try { await api("/api/reset", { method: "POST" }); lastTape = ""; toast("Demo data cleared"); await load(); } catch (e) { toast(e.message); }
});
$("useKey").addEventListener("click", () => { const k = prompt("Dashboard key"); if (k) { key = k; try { localStorage.setItem("pickme_key", k); } catch (_) {} load(); } });
$("payX").addEventListener("click", closeCheckout);
if (new URLSearchParams(location.search).get("login") === "failed") setTimeout(() => toast("Whop sign-in didn't work. Try again."), 300);

// Whop embedded checkout: the owner pays without leaving the dashboard. The payment webhook turns the agent on.
function whopElements() {
  if (window.WhopElements) return Promise.resolve(window.WhopElements);
  return new Promise((ok, fail) => {
    const sc = document.createElement("script"); sc.src = "https://cdn.whop.com/elements/amber/elements.js"; sc.setAttribute("data-whop-elements", "");
    sc.onload = () => window.WhopElements ? ok(window.WhopElements) : fail(new Error("Whop checkout didn't load")); sc.onerror = () => fail(new Error("Whop checkout didn't load"));
    document.head.appendChild(sc);
  });
}
async function openCheckout(plan, merchantId) {
  const box = $("whop-checkout"); box.innerHTML = "";
  $("pay").classList.add("show");
  try {
    const Whop = await whopElements();
    const handle = Whop().checkout.create({
      plan, metadata: { merchant_id: merchantId },
      returnUrl: location.origin + "/whop/return?merchant=" + encodeURIComponent(merchantId),
      onComplete: (done) => { if (done && done.result === "payment") { closeCheckout(); toast("Paid. Turning your agent on..."); setTimeout(load, 2500); } },
    });
    if (handle && typeof handle.mount === "function") handle.mount("#whop-checkout"); else handle.create("checkout").mount("#whop-checkout");
  } catch (e) {
    closeCheckout();
    if (state.whopCheckout) window.open(state.whopCheckout, "_blank", "noopener"); else toast(e.message);
  }
}
function closeCheckout() { $("pay").classList.remove("show"); $("whop-checkout").innerHTML = ""; }

load();
setInterval(load, 3000);
</script>
<script>${dockScript}</script>
</body>
</html>`;
