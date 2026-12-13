// Restaurant control center. One HTML page, no build step.
// Owners (Sign in with Whop) see their own place: status and money up top, rules on the left,
// the live auction, why they lost and who's coming in the middle, and their agent's reasoning on the right.
// Admins (dashboard key or admin Whop email) also get a Market view of every place.
// This page lives inside a template string, so the browser script avoids backticks and backslashes.
import { fontCss, fontPreload, dockCss, dockHtml, dockScript } from "./ui.js";

export const dashboardHtml = /* html */ `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PickMe control center</title>
${fontPreload}
<style>
${fontCss}
  :root { --ink: #0B0B0C; --line: #2A2A2D; --soft: #1A1A1C; --paper: #F5F1E8; --muted: #9A958C; --dim: #55524C; --red: #D93B24; --red2: #BF2F1A; --gold: #FFC21A; }
  * { box-sizing: border-box; }
  html { scrollbar-color: #3A3A3E var(--ink); }
  body { margin: 0; background: var(--ink); color: var(--paper); font-family: "Inter Tight", system-ui, sans-serif; font-size: 15px; line-height: 1.4; -webkit-font-smoothing: antialiased; }
  ::selection { background: var(--gold); color: var(--ink); }
  a { color: inherit; text-underline-offset: 3px; }
  :focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }
  button, input, select { font: inherit; color: inherit; }
  [hidden] { display: none !important; }
  .mono { font-family: "DM Mono", monospace; font-variant-numeric: tabular-nums; }

  /* Header */
  .bar { display: flex; align-items: center; gap: 18px; padding: 10px 20px; border-bottom: 1px solid var(--line); flex-wrap: wrap; }
  .brand { font-family: "Anton", sans-serif; font-size: 21px; letter-spacing: .02em; margin: 0; font-weight: 400; }
  .where { display: flex; align-items: baseline; gap: 10px; min-width: 0; }
  .where b { font-family: "Anton", sans-serif; font-weight: 400; font-size: 21px; text-transform: uppercase; letter-spacing: .01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 40vw; }
  .where span { color: var(--muted); font-size: 14px; white-space: nowrap; }
  .back { appearance: none; border: 1px solid var(--line); background: none; border-radius: 8px; padding: 5px 10px; cursor: pointer; font-weight: 700; font-size: 13px; }
  .live { display: inline-flex; align-items: center; gap: 7px; font-weight: 700; font-size: 13px; color: var(--muted); }
  .live i { width: 8px; height: 8px; border-radius: 50%; background: #3A3A3E; }
  .live.on { color: var(--paper); } .live.on i { background: var(--red); }
  .bar .right { margin-left: auto; display: flex; gap: 14px; align-items: center; font-size: 13px; color: var(--muted); flex-wrap: wrap; }
  .pill { border: 1px solid var(--line); border-radius: 999px; padding: 3px 10px; white-space: nowrap; }
  .pill b { color: var(--gold); font-weight: 700; }
  .linkish { appearance: none; border: 0; background: none; font-size: 13px; color: var(--muted); text-decoration: underline; cursor: pointer; padding: 0; }

  /* Ticker */
  .tape { overflow: hidden; border-bottom: 1px solid var(--line); height: 34px; }
  .tape-in { display: flex; width: max-content; height: 100%; align-items: center; }
  .tape-run { display: flex; gap: 34px; padding-right: 34px; white-space: nowrap; font: 500 13px "DM Mono", monospace; color: var(--muted); }
  .tk b { font-family: "Inter Tight", sans-serif; font-weight: 800; color: var(--paper); margin-right: 7px; }
  .tk .up { color: var(--gold); margin-left: 7px; } .tk .dn { color: var(--red); margin-left: 7px; }
  .tk.me b, .tk.win { color: var(--gold); }
  .tape-empty { padding: 0 20px; font-size: 13px; color: var(--muted); line-height: 34px; }
  @media (prefers-reduced-motion: no-preference) {
    .tape-in.run { animation: tape var(--dur, 40s) linear infinite; }
    .tape:hover .tape-in { animation-play-state: paused; }
    .live.on i { animation: beat 1.4s ease-in-out infinite; }
    .chg { animation: chg 1.6s ease-out; }
    .feed li.new { animation: slide .5s ease-out; }
    .verdict.behind { animation: warn 1.8s ease-in-out infinite; }
  }
  @keyframes tape { to { transform: translateX(-50%); } }
  @keyframes beat { 50% { opacity: .3; } }
  @keyframes chg { 0% { background: var(--gold); color: var(--ink); } 100% { background: transparent; } }
  @keyframes slide { from { opacity: 0; transform: translateY(-8px); background: rgba(255,194,26,.18); } to { opacity: 1; transform: none; } }
  @keyframes warn { 50% { opacity: .55; } }

  /* Status strip: what matters, one line */
  .strip { display: flex; border-bottom: 1px solid var(--line); overflow-x: auto; }
  .cell { padding: 10px 18px; border-right: 1px solid var(--line); min-width: 0; flex-shrink: 0; display: flex; flex-direction: column; justify-content: center; gap: 2px; }
  .cell:last-child { border-right: 0; }
  .cell .n { font: 500 22px "DM Mono", monospace; font-variant-numeric: tabular-nums; line-height: 1.1; }
  .cell .n.g { color: var(--gold); }
  .cell small { color: var(--muted); font-size: 12px; white-space: nowrap; }
  .cell.act { flex-direction: row; align-items: center; gap: 12px; }
  .switch { appearance: none; border: 0; background: none; cursor: pointer; display: inline-flex; align-items: center; gap: 10px; padding: 0; font-weight: 800; font-size: 15px; }
  .knob { width: 44px; height: 26px; border-radius: 999px; background: #3A3A3E; position: relative; transition: background .2s; }
  .knob::after { content: ""; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: var(--paper); transition: transform .2s; }
  .switch[aria-pressed="true"] .knob { background: var(--gold); }
  .switch[aria-pressed="true"] .knob::after { transform: translateX(18px); background: var(--ink); }
  .btn { appearance: none; border: 0; border-radius: 8px; padding: 7px 12px; font-weight: 800; font-size: 13px; cursor: pointer; background: var(--paper); color: var(--ink); white-space: nowrap; }
  .btn.red { background: var(--red2); color: var(--paper); }
  .btn.ghost { background: transparent; color: var(--paper); border: 1px solid var(--line); }
  .btn.gold { background: var(--gold); color: var(--ink); }
  .btn[disabled] { opacity: .6; cursor: wait; }

  /* Columns */
  .cols { display: grid; grid-template-columns: 360px minmax(0, 1fr) 330px; }
  .col { border-right: 1px solid var(--line); padding: 16px 20px 28px; min-width: 0; }
  .col:last-child { border-right: 0; }
  h2 { font-size: 13px; font-weight: 700; color: var(--muted); margin: 0 0 8px; display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  h2 + .hint { margin-top: -4px; }
  .sec + .sec { margin-top: 26px; }
  .hint { color: var(--muted); font-size: 13px; margin: 0 0 8px; }
  @media (min-width: 1100px) {
    body.app { height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
    .cols { flex: 1; min-height: 0; } .col { overflow-y: auto; }
  }
  @media (max-width: 1099px) { .cols { grid-template-columns: 1fr; } .col { border-right: 0; border-bottom: 1px solid var(--line); } body { padding-bottom: 100px; } }

  /* Rules list */
  .rule { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 9px 0; border-bottom: 1px solid var(--line); min-height: 48px; }
  .rule > span { font-size: 14px; }
  .rule > span small { display: block; color: var(--muted); font-size: 12px; }
  .rule.stack { flex-direction: column; align-items: stretch; gap: 8px; }
  .ctl { display: flex; align-items: center; gap: 4px; }
  .ctl b { font: 500 17px "DM Mono", monospace; min-width: 48px; text-align: center; }
  .ctl b.g { color: var(--gold); }
  .pm { appearance: none; border: 1px solid var(--line); background: none; width: 28px; height: 28px; border-radius: 7px; font-weight: 800; cursor: pointer; line-height: 1; }
  .pm:hover { background: var(--soft); }
  .seg { display: flex; border: 1px solid var(--line); border-radius: 8px; overflow: hidden; }
  .seg button { appearance: none; border: 0; background: none; padding: 5px 9px; font-size: 13px; font-weight: 700; color: var(--muted); cursor: pointer; }
  .seg button + button { border-left: 1px solid var(--line); }
  .seg button[aria-pressed="true"] { background: var(--paper); color: var(--ink); }
  .days { display: flex; gap: 4px; }
  .day { appearance: none; border: 1px solid var(--line); background: none; flex: 1; height: 30px; border-radius: 7px; font-weight: 800; font-size: 12px; cursor: pointer; color: var(--muted); }
  .day[aria-pressed="true"] { background: var(--paper); color: var(--ink); border-color: var(--paper); }
  .slow .day[aria-pressed="true"] { background: var(--gold); border-color: var(--gold); }
  .day[disabled] { opacity: .3; cursor: not-allowed; }
  input[type=text], input[type=search] { font-size: 14px; padding: 7px 10px; border: 1px solid var(--line); border-radius: 8px; background: var(--soft); width: 100%; min-width: 0; }
  input::placeholder { color: #8C877E; }
  .row { display: flex; gap: 6px; align-items: center; }
  .knows { font-size: 13px; color: #D8D3C9; margin: 0; }

  /* Tables */
  table { border-collapse: collapse; width: 100%; }
  th { font-size: 12px; color: var(--muted); font-weight: 700; text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--line); white-space: nowrap; }
  td { padding: 9px 8px; border-bottom: 1px solid var(--line); white-space: nowrap; font-size: 14px; }
  td.n, th.n { text-align: right; font-family: "DM Mono", monospace; font-variant-numeric: tabular-nums; }
  .book td { padding: 12px 8px; }
  .book td.n { font-size: 20px; }
  .book td:first-child { font-weight: 800; font-size: 15px; }
  .book tr.me td { color: var(--gold); }
  .book tr.lead td:first-child::after { content: "best"; margin-left: 8px; font: 700 11px "Inter Tight"; color: var(--ink); background: var(--gold); padding: 1px 6px; border-radius: 99px; vertical-align: middle; }
  .book tr.out td { color: var(--dim); }
  .mv { font: 500 13px "DM Mono", monospace; text-align: right; }
  .mv.up { color: var(--gold); } .mv.dn { color: var(--red); } .mv.eq { color: var(--muted); }
  .verdict { font-weight: 800; font-size: 17px; margin: 12px 0 0; }
  .verdict.ahead { color: var(--gold); } .verdict.behind { color: var(--red); }
  .verdict small { display: block; font-weight: 500; font-size: 14px; color: var(--muted); margin-top: 2px; }
  .ask { font-size: 14px; color: #D8D3C9; margin: 0 0 6px; }
  .empty { color: var(--muted); font-size: 14px; margin: 6px 0 0; }
  tr.click { cursor: pointer; } tr.click:hover td { background: var(--soft); }
  .acts { display: flex; gap: 6px; justify-content: flex-end; }

  /* Why you lost */
  .advice { border-left: 3px solid var(--gold); padding: 4px 0 4px 12px; margin: 4px 0 10px; font-size: 15px; }
  .advice b { color: var(--gold); }
  .advice .btn { margin-top: 8px; }

  /* Reasoning feed */
  .feed { list-style: none; margin: 0; padding: 0; }
  .feed li { padding: 9px 0; border-bottom: 1px solid var(--line); font-size: 14px; display: grid; grid-template-columns: 46px 1fr; gap: 8px; }
  .feed time { font: 400 12px "DM Mono", monospace; color: var(--dim); padding-top: 2px; }
  .feed .up { color: var(--gold); }
  .feed .win { color: var(--ink); background: var(--gold); padding: 2px 6px; border-radius: 4px; font-weight: 700; }
  .feed .why { color: #D8D3C9; }
  .feed .why em { font-style: normal; color: var(--muted); }

  /* Places list (admin) */
  .plist { margin-top: 8px; }
  .prow { appearance: none; border: 0; border-bottom: 1px solid var(--line); background: none; width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 8px 2px; text-align: left; cursor: pointer; font-size: 14px; }
  .prow:hover { background: var(--soft); }
  .prow small { color: var(--muted); font-size: 12px; display: block; }
  .prow .d { font: 500 13px "DM Mono", monospace; color: var(--muted); }
  .dot { width: 7px; height: 7px; border-radius: 50%; background: #3A3A3E; display: inline-block; margin-right: 8px; vertical-align: middle; }
  .dot.on { background: var(--red); }

  /* Judge-facing place view */
  .headact { display: flex; align-items: center; gap: 14px; }
  .paid { font-weight: 800; font-size: 13px; color: var(--gold); }
  h2.big { font-family: "Anton", sans-serif; font-weight: 400; font-size: 26px; color: var(--paper); text-transform: uppercase; letter-spacing: .01em; margin: 0 0 12px; display: block; }
  .deal { font-size: 19px; line-height: 1.5; margin: 0; color: #D8D3C9; }
  .deal b { color: var(--paper); } .deal b.g { color: var(--gold); }
  .ctl2 { display: flex; align-items: center; gap: 4px; } .ctl2 .to { color: var(--muted); font-size: 12px; }
  .ctl2 .ctl b { min-width: 40px; font-size: 16px; }
  details.more { margin-top: 18px; } details.more summary { cursor: pointer; font-weight: 700; font-size: 14px; color: var(--muted); padding: 6px 0; }
  .money { padding: 14px 0; border-bottom: 1px solid var(--line); }
  .money .n { display: block; font-family: "Anton", sans-serif; font-weight: 400; font-size: 52px; line-height: 1; font-variant-numeric: tabular-nums; }
  .money .n.g { color: var(--gold); }
  .money small { color: var(--muted); font-size: 13px; display: block; margin-top: 4px; }
  .bk { padding: 10px 0; border-bottom: 1px solid var(--line); font-size: 14px; }
  .bk small { display: block; color: var(--muted); font-size: 12px; }
  /* Toast and overlays */
  .toast { position: fixed; bottom: 96px; left: 50%; transform: translateX(-50%); background: var(--paper); color: var(--ink); padding: 9px 16px; border-radius: 999px; font-weight: 700; opacity: 0; transition: opacity .2s; pointer-events: none; z-index: 95; }
  .toast.show { opacity: 1; }
  .signin, .pay { position: fixed; inset: 0; z-index: 120; display: none; place-items: center; background: rgba(11,11,12,.88); padding: 20px; }
  .signin.show, .pay.show { display: grid; }
  .signin-card { border: 1px solid var(--line); background: var(--ink); border-radius: 16px; padding: 30px; max-width: 360px; text-align: center; }
  .signin-card h2 { font-family: "Anton", sans-serif; font-weight: 400; font-size: 34px; line-height: 1; margin: 0 0 18px; color: var(--paper); display: block; text-transform: uppercase; }
  .signin-card .btn { width: 100%; display: inline-flex; justify-content: center; text-decoration: none; padding: 12px; font-size: 15px; }
  .signin-card .linkish { margin-top: 14px; }
  .pay-card { background: #fff; color: var(--ink); border-radius: 16px; width: min(520px, 100%); max-height: 92vh; overflow: auto; padding: 20px; position: relative; }
  .pay-card h2 { font-family: "Anton", sans-serif; font-weight: 400; font-size: 28px; margin: 0 0 12px; color: var(--ink); display: block; text-transform: uppercase; }
  .pay-x { position: absolute; top: 12px; right: 14px; background: none; border: 0; font-size: 26px; cursor: pointer; color: var(--ink); }
  #whop-checkout { min-height: 420px; }
${dockCss}
  .col { padding-bottom: 96px; }
</style>
</head>
<body class="app">
<header class="bar">
  <h1 class="brand">PICKME</h1>
  <button class="back" type="button" id="backBtn" hidden>Market</button>
  <div class="where" id="where"></div>
  <div class="headact" id="headAct"></div>
  <span class="live" id="liveDot"><i></i><span id="liveTxt">Quiet</span></span>
  <div class="right">
    <span class="pill" id="mode">Loading</span>
    <a class="admin-only" href="/live" target="_blank" rel="noopener" hidden>Big screen</a>
    <a href="/">Home</a>
    <span id="me"></span>
    <button class="linkish admin-only" type="button" id="resetBtn" hidden>Reset demo</button>
  </div>
</header>
<div class="tape" aria-label="Live offers"><div class="tape-in" id="tapeIn"></div></div>
<div class="strip" id="strip"></div>
<div class="cols">
  <section class="col" id="colL"></section>
  <section class="col" id="colM"></section>
  <section class="col" id="colR"></section>
</div>

<div class="toast" id="toast" role="status"></div>
<div class="signin" id="signin" role="dialog" aria-modal="true" aria-labelledby="signin-h">
  <div class="signin-card">
    <h2 id="signin-h">Your restaurant</h2>
    <a class="btn red" href="/auth/whop">Sign in with Whop</a>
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
let admin = false, view = "place", selectedId = null, query = "";
let market = null, live = null, mine = null;
let lastTape = "", prevBids = {}, seenFeed = null, lastWins = null, rulesSig = "";
let key = "";
try { key = new URLSearchParams(location.search).get("key") || localStorage.getItem("pickme_key") || ""; if (key) localStorage.setItem("pickme_key", key); } catch (e) {}

async function api(path, opts = {}) {
  const res = await fetch(path, { ...opts, headers: { "Content-Type": "application/json", "x-dashboard-key": key, ...(opts.headers || {}) } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || ("Request failed (" + res.status + ")"));
  return body;
}
const $ = (id) => document.getElementById(id);
function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 2200); }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }
const money = (n) => "$" + Math.round(n || 0).toLocaleString("en-US");
const plural = (n, a, b) => n + " " + (n === 1 ? a : b);
const hhmm = (at) => new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).replace(" AM", "a").replace(" PM", "p");
function setHtml(el, html) { if (el && el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; return true; } return false; }

// Numbers count up to their new value
function countTo(el, to, fmt) {
  if (!el) return;
  fmt = fmt || ((x) => Math.round(x).toLocaleString("en-US"));
  const from = el.dataset.v == null ? to : +el.dataset.v;
  el.dataset.v = to;
  if (CALM || from === to) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const step = (now) => { const p = Math.min(1, (now - t0) / 700); el.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* ---------- Shared pieces ---------- */
const cur = () => state.merchants.find(m => m.id === selectedId);
const L = () => {
  if (!admin) return mine && mine.live;
  if (view === "market" || !live || !live.bids) return live;
  const m = cur(); if (!m) return live;
  return { ...live, in: live.bids.some(b => b.name === m.name), bids: live.bids.map(b => ({ ...b, me: b.name === m.name })) };
};
function leader(A) {
  if (!A || !A.bids || !A.bids.length) return null;
  if (A.winner) return A.bids.find(b => b.n === A.winner) || null;
  return [...A.bids].filter(b => b.last !== "passed").sort((a, b) => b.value - a.value)[0] || null;
}
const STATUS = { collecting: "Collecting offers", bidding: "Bidding", voting: "Group is voting", booked: "Booked", idle: "No offers" };

function renderTape() {
  const A = L(), items = [];
  if (A && A.bids) A.bids.forEach(b => {
    const d = b.discount - b.startDiscount, p = b.points - b.startPoints;
    const mv = b.last === "raised" ? '<span class="up">&#9650; ' + (d > 0 ? "+" + d + "%" : "+" + p + "x") + '</span>' : b.last === "passed" ? '<span class="dn">&#9660; out</span>' : "";
    items.push('<span class="tk' + (b.me ? " me" : "") + '"><b>' + esc(b.me && !admin ? "You" : b.name) + '</b>' + b.discount + '% &middot; ' + b.points + 'x' + mv + '</span>');
  });
  const evs = (admin && view === "market" ? state.events : (mine ? mine.events : [])) || [];
  evs.filter(e => e.type === "win" || e.type === "request" || e.type === "offer").slice(0, 10).forEach(e => {
    const t = e.text.length > 64 ? e.text.slice(0, 62).replace(/[ ,.:;]+[^ ]*$/, "") + "..." : e.text;
    items.push('<span class="tk' + (e.type === "win" ? " win" : "") + '">' + esc(t) + '</span>');
  });
  const html = items.join("");
  if (html === lastTape) return;
  lastTape = html;
  const box = $("tapeIn");
  if (!items.length) { box.className = "tape-in"; box.innerHTML = '<span class="tape-empty">Offers show up here the moment a group asks.</span>'; return; }
  box.innerHTML = '<div class="tape-run">' + html + '</div><div class="tape-run" aria-hidden="true">' + html + '</div>';
  box.style.setProperty("--dur", Math.max(24, items.length * 5) + "s");
  box.className = "tape-in run";
}

// The live auction as a table. Cells that changed since the last poll flash gold.
function auctionHtml(A, opts) {
  if (!A || !A.bids || !A.bids.length) {
    const msg = A && A.status && !admin && A.in === false ? "A group is asking, but your place wasn't a fit this time." : "No group is asking right now. When one does, the bidding shows here.";
    return '<h2>Right now</h2><p class="empty">' + msg + '</p>';
  }
  const lead = leader(A);
  const rows = [...A.bids].sort((a, b) => b.value - a.value).map(b => {
    const was = prevBids[b.n] || {}, c = (k) => was[k] != null && was[k] !== b[k] ? " chg" : "";
    const mv = b.last === "raised" ? '<td class="mv up">&#9650; raised</td>' : b.last === "passed" ? '<td class="mv dn">&#9660; out</td>' : b.last === "held" ? '<td class="mv eq">held</td>' : '<td class="mv eq">opened</td>';
    const name = b.me && !admin ? "You" : b.name;
    return '<tr class="' + (b.me ? "me " : "") + (lead && b.n === lead.n ? "lead " : "") + (b.last === "passed" ? "out" : "") + '"><td>' + esc(name) + '</td><td class="n' + c("discount") + '">' + b.discount + '%</td><td class="n' + c("points") + '">' + b.points + 'x</td><td class="n">' + esc(b.time || "") + '</td>' + mv + '</tr>';
  }).join("");
  prevBids = {}; A.bids.forEach(b => prevBids[b.n] = { discount: b.discount, points: b.points });
  const head = esc(STATUS[A.status] || A.status) + ", group of " + A.party + (A.dayName ? ", " + esc(A.dayName) : "") + (A.raises ? ", " + plural(A.raises, "raise", "raises") : "");
  let verdict = "";
  const me = A.bids.find(b => b.me);
  if (opts.mine && me) {
    const m = cur(), r = m ? m.rules : null;
    const ahead = lead && me.n === lead.n;
    const gap = lead ? lead.value - me.value : 0;
    const roomD = r ? Math.max(0, (r.maxDiscountPct ?? r.discountPct) - me.discount) : 0;
    const roomP = r ? Math.max(0, (r.maxPointsMultiplier ?? r.pointsMultiplier) - me.points) : 0;
    const room = roomD || roomP ? "Room left under your max: " + (roomD ? roomD + "%" : "") + (roomD && roomP ? " and " : "") + (roomP ? roomP + "x points" : "") + "." : "Your agent is at your max.";
    if (A.status === "booked") verdict = ahead ? '<p class="verdict ahead">You won this group.</p>' : '<p class="verdict behind">Another place won this group.</p>';
    else if (ahead) verdict = '<p class="verdict ahead">You have the best deal.<small>' + room + '</small></p>';
    else verdict = '<p class="verdict behind">You are ' + gap + (gap === 1 ? " point" : " points") + ' behind.<small>' + (me.last === "passed" ? "Your agent dropped out. " : "") + room + '</small></p>';
  } else if (lead) {
    verdict = '<p class="verdict ahead">' + esc(lead.name) + (A.status === "booked" ? " won." : " has the best deal.") + '</p>';
  }
  return '<h2><span>Right now</span><span>' + head + '</span></h2>' + (admin && A.ask ? '<p class="ask">"' + esc(A.ask) + '"</p>' : "") +
    '<table class="book"><thead><tr><th>Place</th><th class="n">Discount</th><th class="n">Points</th><th class="n">Table</th><th class="n">Last move</th></tr></thead><tbody>' + rows + '</tbody></table>' + verdict;
}

function bookingsHtml(list, withName) {
  if (!list.length) return '<p class="empty">No groups yet. When a group picks ' + (withName ? "a place" : "you") + ', they show up here.</p>';
  return '<table><thead><tr>' + (withName ? "<th>Place</th>" : "") + '<th>When</th><th class="n">People</th><th>Deal</th><th>Notes</th>' + (admin ? "<th></th>" : "") + '</tr></thead><tbody>' + list.map(b => {
    const how = b.how === "bilt" ? "Booked on Bilt" : b.how === "resy" ? "Resy link sent" : "Demo booking";
    const notes = [how, b.reminderAt ? "reminder sent" : "", b.rating ? "rated " + b.rating + "/5" : b.ratingAskedAt ? "rating asked" : ""].concat(b.notes || []).filter(Boolean).join(", ");
    return '<tr data-bk="' + b.id + '">' + (withName ? "<td><strong>" + esc(b.merchantName) + "</strong></td>" : "") + '<td><strong>' + esc(b.dayName) + " " + esc(b.time) + '</strong></td><td class="n">' + b.party + '</td><td>' + b.discountPct + "% off, " + b.pointsMultiplier + 'x' + (b.slow ? ' <span style="color:var(--gold)">slow night</span>' : "") + '</td><td style="white-space:normal;color:var(--muted)">' + esc(notes) + '</td>' +
      (admin ? '<td><div class="acts"><button class="btn ghost" data-act="remind">Reminder</button><button class="btn ghost" data-act="rate">Ask rating</button></div></td>' : "") + '</tr>';
  }).join("") + '</tbody></table>';
}

// Plain advice from the losses: close losses at the limit mean the max is too low; held-back losses mean a missing slow night
function lossesHtml(losses, m) {
  if (!losses.length) return '<h2>Why you lost</h2><p class="empty">No lost groups yet.</p>';
  const r = m.rules, maxD = r.maxDiscountPct ?? r.discountPct;
  const close = losses.filter(l => l.gap > 0 && l.gap <= 3);
  const capped = close.filter(l => l.atLimit && !l.heldBack);
  const held = losses.filter(l => l.heldBack);
  const heldDays = [...new Set(held.map(l => l.dayName))].filter(d => r.days.includes(d) && !(r.slowNights || []).includes(d));
  let advice = "";
  if (capped.length) {
    const need = Math.min(60, maxD + Math.max(...capped.map(l => l.gap)));
    advice += '<div class="advice">' + plural(capped.length, "group was", "groups were") + ' lost by 3 points or less with your agent already at your max. A max discount of <b>' + need + '%</b> would have won ' + (capped.length === 1 ? "it" : "them") + '.' +
      '<br><button class="btn gold" type="button" data-set-max="' + need + '">Raise max to ' + need + '%</button></div>';
  }
  if (heldDays.length) {
    advice += '<div class="advice">On ' + heldDays.join(", ") + ' your agent only goes halfway to your max, because ' + (heldDays.length === 1 ? "it isn't" : "they aren't") + ' a slow night. ' + plural(held.length, "group was", "groups were") + ' lost that way.' +
      '<br><button class="btn gold" type="button" data-add-slow="' + heldDays.join(",") + '">Make ' + heldDays.join(", ") + ' slow</button></div>';
  }
  if (!advice) advice = '<p class="hint">Your losses were by a wide margin. Rivals offered much more, so matching them would cost more than the table is worth.</p>';
  const rows = losses.slice(0, 8).map(l => '<tr><td>' + esc(l.dayName) + " " + esc(l.time) + '</td><td class="n">' + l.party + '</td><td class="n">' + l.mine.discount + "% " + l.mine.points + 'x</td><td class="n">' + l.theirs.discount + "% " + l.theirs.points + 'x</td><td class="n" style="color:' + (l.gap <= 3 ? "var(--gold)" : "var(--muted)") + '">' + l.gap + '</td><td style="color:var(--muted)">' + (admin ? esc(l.winner) + ". " : "") + (l.heldBack ? "Held back, not a slow night" : l.atLimit ? "At your max" : "Chose not to raise") + '</td></tr>').join("");
  return '<h2><span>Why you lost</span><span>' + plural(losses.length, "group", "groups") + ', ' + close.length + ' close</span></h2>' + advice +
    '<table><thead><tr><th>When</th><th class="n">People</th><th class="n">You</th><th class="n">Winner</th><th class="n">Behind by</th><th>Why</th></tr></thead><tbody>' + rows + '</tbody></table>';
}

// The agent's reasoning, newest first. New lines slide in.
function feedHtml(events, title) {
  const list = events.filter(e => e.type === "agent" || e.type === "offer" || e.type === "win").slice(0, 60);
  if (!list.length) return '<h2>' + title + '</h2><p class="empty">Nothing yet. When a group asks, every offer, raise and the reason behind it shows here.</p>';
  const fresh = seenFeed ? new Set(list.map(e => e.at + e.text).filter(id => !seenFeed.has(id))) : new Set();
  seenFeed = new Set(list.map(e => e.at + e.text));
  return '<h2>' + title + '</h2><ul class="feed">' + list.map(e => {
    let t = esc(e.text);
    if (e.type === "win") t = '<span class="win">' + t + '</span>';
    else if (e.type === "agent" && e.text.charAt(0) === "↑") t = '<span class="up">' + t + '</span>';
    else if (e.type === "agent") { const i = e.text.indexOf(": "); t = i > 0 ? '<span class="why">' + esc(e.text.slice(0, i)) + '<br><em>' + esc(e.text.slice(i + 2)) + '</em></span>' : t; }
    else t = '<span class="why">Opened: ' + t + '</span>';
    return '<li class="' + (fresh.has(e.at + e.text) ? "new" : "") + '"><time>' + hhmm(e.at) + '</time><span>' + t + '</span></li>';
  }).join("") + '</ul>';
}

/* ---------- Place view (owner) ---------- */
function stepper(k, v, unit, gold) { return '<div class="ctl"><button class="pm" type="button" data-step="' + k + '" data-d="-1" aria-label="Lower">&minus;</button><b class="' + (gold ? "g" : "") + '">' + v + unit + '</b><button class="pm" type="button" data-step="' + k + '" data-d="1" aria-label="Raise">+</button></div>'; }
function days(group, on, enabled) { return '<div class="days ' + (group === "slowNights" ? "slow" : "") + '" data-group="' + group + '">' + DAYS.map(d => '<button type="button" class="day" data-day="' + d + '" aria-pressed="' + on.includes(d) + '"' + (enabled && !enabled.includes(d) ? " disabled" : "") + ' aria-label="' + d + '">' + d.charAt(0) + '</button>').join("") + '</div>'; }
function dealSentence(m) {
  const r = m.rules, studio = m.kind === "studio";
  const maxD = r.maxDiscountPct ?? r.discountPct, maxP = r.maxPointsMultiplier ?? r.pointsMultiplier;
  const slow = (r.slowNights || []).filter(d => r.days.includes(d));
  return '<p class="deal">Groups of <b>' + r.minParty + '+</b> get ' + (studio ? "" : '<b>' + r.discountPct + '% off</b>, ') + '<b>' + r.pointsMultiplier + 'x Bilt points</b> and <b>' + esc(r.perk) + '</b>. ' +
    'To win a group, your agent can go up to ' + (studio ? "" : '<b class="g">' + maxD + '%</b> and ') + '<b class="g">' + maxP + 'x</b>' + (slow.length ? ', all the way on <b class="g">' + slow.join(", ") + '</b>' : "") + '.</p>';
}
function rulesHtml(m) {
  const r = m.rules, studio = m.kind === "studio";
  return '<h2 class="big">Your deal</h2>' + dealSentence(m) +
    '<p class="hint" style="margin-top:14px">Change it here. Your agent picks it up on the next group.</p>' +
    (studio ? "" : '<div class="rule"><span>Discount<small>start, then the most it can go</small></span><div class="ctl2">' + stepper("discountPct", r.discountPct, "%") + '<span class="to">to</span>' + stepper("maxDiscountPct", r.maxDiscountPct ?? r.discountPct, "%", true) + '</div></div>') +
    '<div class="rule"><span>Bilt points<small>start, then the most it can go</small></span><div class="ctl2">' + stepper("pointsMultiplier", r.pointsMultiplier, "x") + '<span class="to">to</span>' + stepper("maxPointsMultiplier", r.maxPointsMultiplier ?? r.pointsMultiplier, "x", true) + '</div></div>' +
    '<div class="rule stack"><span>Perk</span><input type="text" name="perk" value="' + esc(r.perk) + '" maxlength="80" aria-label="Perk"></div>' +
    '<div class="rule stack"><span>Slow nights<small>Your agent goes all the way on these nights</small></span>' + days("slowNights", r.slowNights || [], r.days) + '</div>' +
    '<details class="more"><summary>More settings</summary>' +
      (studio ? "" : '<div class="rule"><span>To win, raise</span><div class="seg">' + [["discount","Discount"],["points","Points"],["both","Both"]].map(o => '<button type="button" data-bid="' + o[0] + '" aria-pressed="' + ((r.bidWith || "discount") === o[0]) + '">' + o[1] + '</button>').join("") + '</div></div>') +
      '<div class="rule"><span>Smallest group</span>' + stepper("minParty", r.minParty, "") + '</div>' +
      '<div class="rule"><span>Groups per night</span>' + stepper("capPerNight", r.capPerNight, "") + '</div>' +
      '<div class="rule stack"><span>Open to groups</span>' + days("days", r.days) + '</div>' +
      '<div class="rule stack"><span>Menu<small>' + (m.profile ? esc(m.profile.dishes.slice(0, 4).join(", ")) : "Add your website so offers mention real dishes") + '</small></span>' +
        '<form class="row" data-act="onboard"><input type="text" name="url" placeholder="your-restaurant.com/menu" value="' + esc(m.profile ? m.profile.source : "") + '" aria-label="Website"><button class="btn" type="submit">' + (m.profile ? "Read again" : "Teach agent") + '</button></form></div>' +
      (admin ? "" : addHtml()) +
    '</details>';
}
function addHtml() { return '<div class="sec"><h2>Add another place</h2><form class="row" id="addForm"><input type="text" id="addName" placeholder="Name on Bilt" aria-label="Restaurant name" required><button class="btn" type="submit">Add</button></form><p class="hint" id="addErr" role="alert" style="color:var(--red);margin-top:6px"></p></div>'; }

function headPlace(m) {
  const paid = m.whop && m.whop.status === "active";
  return '<button class="switch" type="button" data-act="toggle" aria-pressed="' + m.active + '"><span class="knob"></span>' + (m.active ? "Agent on" : "Agent off") + '</button>' +
    (paid ? '<span class="paid">Paid on Whop</span>' : '<button class="btn red" type="button" data-act="join">Turn on with Whop</button>');
}
function moneyHtml(row, bookings) {
  return '<h2 class="big">What it brought in</h2>' +
    '<div class="money"><span class="n g" data-c="seats"></span><small data-t="slow"></small></div>' +
    '<div class="money"><span class="n" data-c="revenue"></span><small>from groups</small></div>' +
    '<div class="money"><span class="n" data-c="kept"></span><small data-t="kept"></small></div>' +
    '<div class="sec"><h2>Groups coming in</h2><div id="bkList"></div></div>';
}
function bookingsMini(list) {
  if (!list.length) return '<p class="empty">No groups yet.</p>';
  return list.slice(0, 6).map(b => '<div class="bk" data-bk="' + b.id + '"><b>' + esc(b.dayName) + " " + esc(b.time) + '</b>, ' + b.party + ' people<small>' + b.discountPct + "% off, " + b.pointsMultiplier + "x" + (b.slow ? ", slow night" : "") + ((b.notes || []).length ? ". " + esc(b.notes.join(". ")) : "") + '</small>' +
    (admin ? '<div class="acts" style="justify-content:flex-start;margin-top:6px"><button class="btn ghost" data-act="remind">Reminder</button><button class="btn ghost" data-act="rate">Ask rating</button></div>' : "") + '</div>').join("");
}
function renderPlace() {
  const m = cur();
  $("strip").hidden = true;
  if (!m) {
    setHtml($("where"), "<b>Welcome</b>");
    setHtml($("colL"), addHtml()); setHtml($("colM"), '<h2 class="big">Get started</h2><p class="empty">Add your restaurant by the name it has on Bilt. Then set your deal and turn your agent on with Whop.</p>'); setHtml($("colR"), "");
    return;
  }
  setHtml($("where"), '<b>' + esc(m.name) + '</b><span>' + esc([m.kind === "studio" ? "Studio" : "", m.short, m.area].filter(Boolean).join(", ")) + '</span>' +
    (!admin && state.merchants.length > 1 ? '<select id="placeSel" aria-label="Switch place">' + state.merchants.map(x => '<option value="' + x.id + '"' + (x.id === m.id ? " selected" : "") + '>' + esc(x.name) + '</option>').join("") + '</select>' : ""));
  setHtml($("headAct"), headPlace(m));

  // Left: the deal. Rebuild only when it changed and nobody is typing in it.
  const rs = m.id + JSON.stringify(m.rules) + (m.profile ? m.profile.source + m.profile.dishes.length : "");
  const typing = document.activeElement && $("colL").contains(document.activeElement) && document.activeElement.tagName === "INPUT";
  if (rs !== rulesSig && !typing) { const open = $("colL").querySelector("details[open]"); $("colL").innerHTML = rulesHtml(m); if (open) $("colL").querySelector("details").open = true; rulesSig = rs; }

  // Middle: what the agent is thinking
  setHtml($("colM"), '<h2 class="big">What your agent is thinking</h2><div class="sec" style="margin-top:0">' + auctionHtml(L(), { mine: true }) + '</div><div class="sec">' + feedHtml(mine ? mine.events || [] : [], "Every move and why") + '</div>');

  // Right: money
  const row = (mine ? mine.rows : []).find(x => x.id === m.id) || { offers: 0, wins: 0, seats: 0, slowSeats: 0, revenue: 0, discountGiven: 0, fee: 0, kept: 0 };
  if (!$("colR").querySelector(".money")) $("colR").innerHTML = moneyHtml();
  const R = $("colR"), c = (k) => R.querySelector('[data-c="' + k + '"]'), t = (k) => R.querySelector('[data-t="' + k + '"]');
  countTo(c("seats"), row.seats); t("slow").textContent = "seats filled, " + row.slowSeats + " on slow nights";
  countTo(c("revenue"), row.revenue, money); countTo(c("kept"), row.kept || 0, money);
  t("kept").textContent = "you kept, after " + money(row.discountGiven || 0) + " in discounts and a " + money(row.fee) + " PickMe fee";
  setHtml($("bkList"), bookingsMini(mine ? mine.bookings : []));
  if (lastWins != null && row.wins > lastWins) { toast("You won a group"); R.querySelectorAll(".money").forEach(el => { el.classList.remove("chg"); void el.offsetWidth; el.classList.add("chg"); }); }
  lastWins = row.wins;
}

/* ---------- Market view (admin) ---------- */
function renderMarket() {
  $("strip").hidden = false; setHtml($("headAct"), "");
  setHtml($("where"), '<b>Market</b><span>' + state.merchants.length + ' places, ' + state.merchants.filter(m => m.active).length + ' agents on</span>');
  const t = market ? market.total : { groups: 0, seats: 0, slowSeats: 0, revenue: 0, fees: 0 };
  const paying = state.merchants.filter(m => m.whop && m.whop.status === "active").length;
  if ($("strip").dataset.sig !== "market") {
    $("strip").innerHTML = ["groups:groups booked", "seats:seats filled", "slow:on slow nights", "revenue:sent to restaurants", "fees:our fees", "paying:paying on Whop", "close:close losses"].map(x => { const [k, l] = x.split(":"); return '<div class="cell"><span class="n' + (k === "seats" || k === "fees" ? " g" : "") + '" data-c="' + k + '"></span><small>' + l + '</small></div>'; }).join("");
    $("strip").dataset.sig = "market";
  }
  const s = $("strip"), c = (k) => s.querySelector('[data-c="' + k + '"]');
  countTo(c("groups"), t.groups); countTo(c("seats"), t.seats); countTo(c("slow"), t.slowSeats); countTo(c("revenue"), t.revenue, money); countTo(c("fees"), t.fees, money); countTo(c("paying"), paying);
  const losses = market && market.losses ? market.losses : [];
  countTo(c("close"), losses.filter(l => l.gap > 0 && l.gap <= 3).length);

  // Left: every place, searchable
  if (!$("colL").querySelector("#placeSearch")) {
    $("colL").innerHTML = '<h2><span>Places</span><button class="btn gold" type="button" id="importBtn">Add Bilt places</button></h2><p class="hint" id="importNote"></p>' +
      '<input type="search" id="placeSearch" placeholder="Search name, area, food" aria-label="Search places"><div class="plist" id="plist"></div>' +
      '<div class="sec"><h2>Add a place</h2><form class="row" id="addForm"><input type="text" id="addName" placeholder="Name on Bilt" aria-label="Restaurant name" required><button class="btn" type="submit">Add</button></form><p class="hint" id="addErr" role="alert" style="color:var(--red);margin-top:6px"></p></div>';
  }
  renderPlist();

  // Middle: auction, leaderboard, groups
  const close = {}; losses.forEach(l => { if (l.gap > 0 && l.gap <= 3) close[l.merchantId] = (close[l.merchantId] || 0) + 1; });
  const top = market ? market.rows.filter(x => x.offers > 0).sort((a, b) => b.wins - a.wins || b.offers - a.offers).slice(0, 10) : [];
  const board = top.length ? '<table><thead><tr><th>Place</th><th class="n">Offers</th><th class="n">Won</th><th class="n">Win rate</th><th class="n">Seats</th><th class="n">Money</th><th class="n">Close losses</th></tr></thead><tbody>' +
    top.map(x => '<tr class="click" data-pick="' + x.id + '"><td><strong>' + esc(x.name) + '</strong></td><td class="n">' + x.offers + '</td><td class="n">' + x.wins + '</td><td class="n">' + x.winRate + '%</td><td class="n">' + x.seats + '</td><td class="n">' + money(x.revenue) + '</td><td class="n" style="color:' + (close[x.id] ? "var(--gold)" : "var(--muted)") + '">' + (close[x.id] || 0) + '</td></tr>').join("") + '</tbody></table><p class="hint" style="margin-top:6px">Close losses: lost by 3 points or less. Those places should raise their max.</p>'
    : '<p class="empty">No offers yet. Tag @PickMe in a group chat to start.</p>';
  setHtml($("colM"), '<div class="sec">' + auctionHtml(live, { mine: false }) + '</div><div class="sec"><h2>Top places</h2>' + board + '</div><div class="sec"><h2>Groups</h2>' + bookingsHtml(market ? market.bookings : [], true) + '</div>');
  setHtml($("colR"), feedHtml(state.events, "Every agent’s reasoning"));
}
function renderPlist() {
  const q = query.trim().toLowerCase();
  const list = state.merchants.filter(m => !q || (m.name + " " + (m.area || "") + " " + m.short + " " + (m.tags || []).join(" ")).toLowerCase().includes(q))
    .sort((a, b) => (b.active - a.active) || ((b.stats ? b.stats.offers : 0) - (a.stats ? a.stats.offers : 0)));
  setHtml($("plist"), list.slice(0, 150).map(m => '<button type="button" class="prow" data-pick="' + m.id + '"><span><i class="dot' + (m.active ? " on" : "") + '"></i>' + esc(m.name) + '<small>' + esc(m.area || m.short) + '</small></span><span class="d">' + (m.kind === "studio" ? m.rules.pointsMultiplier + "x" : m.rules.discountPct + "-" + (m.rules.maxDiscountPct ?? m.rules.discountPct) + "%") + '</span></button>').join("") +
    (list.length > 150 ? '<p class="hint">' + (list.length - 150) + ' more. Search to find them.</p>' : list.length ? "" : '<p class="hint">No match.</p>'));
}

/* ---------- Load loop ---------- */
function render() {
  const A = L();
  const on = !!(A && A.bids && A.bids.length && A.status !== "booked" && A.status !== "idle");
  $("liveDot").classList.toggle("on", on); $("liveTxt").textContent = on ? "Live auction" : "Quiet";
  $("backBtn").hidden = !(admin && view === "place");
  renderTape();
  if (admin && view === "market") renderMarket(); else renderPlace();
}
function go(v, id) {
  view = v; if (id) selectedId = id;
  rulesSig = ""; prevBids = {}; seenFeed = null; lastWins = null; lastTape = "";
  ["strip", "colL", "colM", "colR", "headAct"].forEach(x => { $(x).innerHTML = ""; delete $(x).dataset.h; delete $(x).dataset.sig; });
  load();
}
async function load() {
  try {
    state = await api("/api/state");
    $("signin").classList.remove("show");
    admin = !!(state.me && state.me.admin);
    document.querySelectorAll(".admin-only").forEach(el => el.hidden = !admin);
    if (!admin) view = "place";
    else if (!load.started) { view = "market"; }
    load.started = true;
    if (!selectedId || !state.merchants.some(m => m.id === selectedId)) selectedId = state.merchants.length && !admin ? state.merchants[0].id : selectedId;
    $("mode").innerHTML = state.bookingMode === "live" ? "Bookings <b>live on Bilt</b>" : "Bookings <b>demo mode</b>";
    $("me").innerHTML = state.me && state.me.email ? esc(state.me.name || state.me.email) + ' &middot; <a href="/auth/logout">Sign out</a>' : "";
    if (admin && view === "market") { [market, live] = await Promise.all([api("/api/results").catch(() => null), api("/api/live").catch(() => null)]); }
    else if (admin) { [mine, live] = await Promise.all([api("/api/mine?id=" + encodeURIComponent(selectedId || "")).catch(() => null), api("/api/live").catch(() => null)]); }
    else { mine = await api("/api/mine").catch(() => null); }
    render();
  } catch (e) {
    if (/sign in|key/i.test(e.message)) { $("signin").classList.add("show"); return; }
    $("mode").textContent = e.message;
  }
}

/* ---------- Changes ---------- */
async function saveRules(patch, msg) {
  const m = cur(); if (!m) return;
  try { const out = await api("/api/merchants/" + m.id, { method: "PATCH", body: JSON.stringify({ rules: patch }) }); Object.assign(m, out); toast(msg || "Saved"); render(); }
  catch (e) { toast(e.message); }
}
document.addEventListener("click", async (ev) => {
  const el = ev.target;
  const pick = el.closest("[data-pick]"); if (pick) return go("place", pick.dataset.pick);
  if (el.closest("#backBtn")) return go("market");
  const m = cur();
  const day = el.closest(".day");
  if (day && m) {
    const g = day.parentElement.dataset.group, set = new Set(m.rules[g] || []);
    set.has(day.dataset.day) ? set.delete(day.dataset.day) : set.add(day.dataset.day);
    const patch = { [g]: DAYS.filter(d => set.has(d)) };
    if (g === "days") patch.slowNights = (m.rules.slowNights || []).filter(d => set.has(d));
    return saveRules(patch, g === "days" ? "Open nights saved" : "Slow nights saved");
  }
  const st = el.closest("[data-step]");
  if (st && m) { const k = st.dataset.step, base = k === "maxDiscountPct" ? (m.rules.maxDiscountPct ?? m.rules.discountPct) : k === "maxPointsMultiplier" ? (m.rules.maxPointsMultiplier ?? m.rules.pointsMultiplier) : m.rules[k]; return saveRules({ [k]: base + +st.dataset.d }); }
  const bid = el.closest("[data-bid]"); if (bid && m) return saveRules({ bidWith: bid.dataset.bid }, "Your agent raises " + bid.textContent.toLowerCase());
  const sm = el.closest("[data-set-max]"); if (sm && m) return saveRules({ maxDiscountPct: +sm.dataset.setMax }, "Max discount is " + sm.dataset.setMax + "%");
  const sl = el.closest("[data-add-slow]"); if (sl && m) return saveRules({ slowNights: DAYS.filter(d => (m.rules.slowNights || []).includes(d) || sl.dataset.addSlow.split(",").includes(d)) }, "Slow nights saved");
  if (el.id === "importBtn") {
    const n = $("importNote"); el.disabled = true; n.textContent = "Searching Bilt...";
    try { const r = await api("/api/import", { method: "POST", body: "{}" }); n.textContent = "Added " + r.added + ". " + r.restaurants + " restaurants and bars, " + r.studios + " studios. " + (r.done ? "All areas searched." : r.progress + "% of areas searched."); await load(); }
    catch (e) { n.textContent = e.message; }
    el.disabled = false; return;
  }
  const btn = el.closest("[data-act]");
  if (!btn || btn.tagName === "FORM") return;
  const bk = btn.closest("[data-bk]");
  if (bk) { try { await api("/api/bookings/" + bk.dataset.bk + "/" + btn.dataset.act, { method: "POST" }); toast(btn.dataset.act === "remind" ? "Reminder sent to the group" : "Rating question sent"); load(); } catch (e) { toast(e.message); } return; }
  if (!m) return;
  try {
    if (btn.dataset.act === "toggle") { const on = !m.active; await api("/api/merchants/" + m.id, { method: "PATCH", body: JSON.stringify({ active: on }) }); toast(on ? "Your agent is on" : "Your agent is off"); await load(); }
    if (btn.dataset.act === "join") {
      const res = await api("/api/merchants/" + m.id + "/join", { method: "POST", body: "{}" });
      if (res.plan) openCheckout(res.plan, m.id); else if (res.checkoutUrl) window.open(res.checkoutUrl, "_blank", "noopener"); else toast("Add WHOP_PLAN_ID to turn on Whop checkout");
    }
  } catch (e) { toast(e.message); }
});
document.addEventListener("change", (ev) => { if (ev.target.id === "placeSel") go("place", ev.target.value); });
document.addEventListener("input", (ev) => { if (ev.target.id === "placeSearch") { query = ev.target.value; renderPlist(); } });
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") closeCheckout();
  if (ev.key === "Enter" && ev.target.name === "perk") { ev.preventDefault(); ev.target.blur(); saveRules({ perk: ev.target.value }, "Perk saved"); }
});
document.addEventListener("focusout", (ev) => { const m = cur(); if (ev.target.name === "perk" && m && ev.target.value.trim() && ev.target.value !== m.rules.perk) saveRules({ perk: ev.target.value }, "Perk saved"); });
document.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const form = ev.target;
  if (form.id === "addForm") {
    $("addErr").textContent = "";
    try { const out = await api("/api/merchants", { method: "POST", body: JSON.stringify({ name: $("addName").value.trim() }) }); toast("Added " + out.name); go("place", out.id); }
    catch (e) { $("addErr").textContent = e.message; }
    return;
  }
  if (form.dataset.act === "onboard") {
    const m = cur(), b = form.querySelector("button");
    b.disabled = true; b.textContent = "Reading...";
    try { await api("/api/merchants/" + m.id + "/onboard", { method: "POST", body: JSON.stringify({ url: form.querySelector("input").value.trim() }) }); toast("Your agent learned the menu"); rulesSig = ""; await load(); }
    catch (e) { toast(e.message); b.disabled = false; b.textContent = "Teach agent"; }
  }
});
$("resetBtn").addEventListener("click", async () => {
  if (!confirm("Clear the feed, stats and group sessions? Restaurants and deals stay.")) return;
  try { await api("/api/reset", { method: "POST" }); toast("Demo data cleared"); go(view); } catch (e) { toast(e.message); }
});
$("useKey").addEventListener("click", () => { const k = prompt("Dashboard key"); if (k) { key = k; try { localStorage.setItem("pickme_key", k); } catch (_) {} load(); } });
$("payX").addEventListener("click", closeCheckout);
if (new URLSearchParams(location.search).get("login") === "failed") setTimeout(() => toast("Whop sign-in didn't work. Try again."), 300);

// Whop embedded checkout: the owner pays without leaving the page. The payment webhook turns the agent on.
function whopElements() {
  if (window.WhopElements) return Promise.resolve(window.WhopElements);
  return new Promise((ok, fail) => {
    const sc = document.createElement("script"); sc.src = "https://cdn.whop.com/elements/amber/elements.js"; sc.setAttribute("data-whop-elements", "");
    sc.onload = () => window.WhopElements ? ok(window.WhopElements) : fail(new Error("Whop checkout didn't load")); sc.onerror = () => fail(new Error("Whop checkout didn't load"));
    document.head.appendChild(sc);
  });
}
async function openCheckout(plan, merchantId) {
  $("whop-checkout").innerHTML = ""; $("pay").classList.add("show");
  try {
    const Whop = await whopElements();
    const handle = Whop().checkout.create({
      plan, metadata: { merchant_id: merchantId },
      returnUrl: location.origin + "/whop/return?merchant=" + encodeURIComponent(merchantId),
      onComplete: (done) => { if (done && done.result === "payment") { closeCheckout(); toast("Paid. Turning your agent on..."); setTimeout(load, 2500); } },
    });
    if (handle && typeof handle.mount === "function") handle.mount("#whop-checkout"); else handle.create("checkout").mount("#whop-checkout");
  } catch (e) { closeCheckout(); if (state.whopCheckout) window.open(state.whopCheckout, "_blank", "noopener"); else toast(e.message); }
}
function closeCheckout() { $("pay").classList.remove("show"); $("whop-checkout").innerHTML = ""; }

load();
setInterval(load, 3000);
</script>
<script>${dockScript}</script>
</body>
</html>`;
