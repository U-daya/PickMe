// Restaurant owner dashboard (single HTML page, no build step).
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
  :root { --ink: #0B0B0C; --panel: #141416; --line: #2A2A2D; --paper: #F5F1E8; --muted: #9A958C; --gold: #FFC21A; --blue: #0A84FF; --bubble: #E9E9EB; --hot: #FF453A; --open: #32D74B; }
  * { box-sizing: border-box; }
  html { scrollbar-color: #3A3A3E var(--ink); }
  body { margin: 0; background: var(--ink); color: var(--paper); font-family: "Inter Tight", system-ui, sans-serif; font-size: 16px; line-height: 1.5; -webkit-font-smoothing: antialiased; padding-bottom: 96px; }
  ::selection { background: var(--gold); color: var(--ink); }
  a { color: var(--paper); text-underline-offset: 4px; }
  :focus-visible { outline: 3px solid var(--blue); outline-offset: 2px; }
  header { padding: 30px 32px 22px; max-width: 1240px; margin: 0 auto; display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; flex-wrap: wrap; }
  .brand { font-family: "Anton", sans-serif; font-size: 24px; letter-spacing: .02em; text-transform: uppercase; display: flex; align-items: center; gap: 10px; }
  .brand small { font-family: "Inter Tight", sans-serif; font-size: 14px; font-weight: 700; letter-spacing: .08em; color: var(--muted); }
  h1 { font-family: "Anton", sans-serif; font-weight: 400; text-transform: uppercase; font-size: clamp(30px, 3.4vw, 44px); line-height: 1; letter-spacing: .005em; margin: 18px 0 8px; max-width: 24ch; }
  .lede { color: #B9B4AA; max-width: 62ch; margin: 0; }
  .links { display: flex; gap: 20px; flex-wrap: wrap; align-items: center; font-size: 15px; }
  .mode { font-family: "DM Mono", monospace; font-size: 13px; letter-spacing: .06em; color: var(--muted); border: 1px solid var(--line); border-radius: 99px; padding: 5px 12px; white-space: nowrap; }
  .mode b { color: var(--gold); font-weight: 500; }
  h2 { font-family: "Anton", sans-serif; font-weight: 400; text-transform: uppercase; letter-spacing: .01em; font-size: 26px; margin: 0 0 14px; }

  .results { max-width: 1240px; margin: 0 auto 40px; padding: 0 32px; }
  .tiles { display: flex; flex-wrap: wrap; gap: 6px 28px; margin: 0 0 14px; color: var(--muted); font-size: 15px; }
  .tile b { color: var(--gold); font-family: "DM Mono", monospace; font-weight: 500; font-size: 18px; margin-right: 6px; }
  .tablewrap { border-top: 1px solid var(--line); overflow-x: auto; padding: 8px 4px 0; }
  table { border-collapse: collapse; width: 100%; font-size: 14px; }
  th, td { text-align: left; padding: 11px 10px; border-bottom: 1px solid var(--line); white-space: nowrap; }
  th { font-family: "DM Mono", monospace; font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); font-weight: 400; white-space: normal; vertical-align: bottom; line-height: 1.3; }
  td.num, th.num { text-align: right; font-family: "DM Mono", monospace; font-variant-numeric: tabular-nums; }
  th:first-child, td:first-child { position: sticky; left: 0; background: var(--ink); padding-left: 2px; }
  .note { color: var(--muted); font-size: 13px; margin: 10px 2px 0; }
  .bookings { display: grid; gap: 8px; margin-top: 18px; }
  .bk { border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; font-size: 15px; background: var(--panel); }
  .bk small { color: var(--muted); display: block; }
  .bk .acts { display: flex; gap: 8px; }
  .bk .btn { padding: 7px 12px; font-size: 14px; }

  main { max-width: 1240px; margin: 0 auto; padding: 0 32px 48px; display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 32px; align-items: start; }
  @media (max-width: 900px) { main { grid-template-columns: 1fr; } header, main, .results { padding-left: 18px; padding-right: 18px; } }
  .resto { background: var(--panel); border: 1px solid var(--line); border-radius: 14px; padding: 20px; margin-bottom: 14px; }
  .resto.off { background: transparent; }
  .row { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
  .name { font-family: "Anton", sans-serif; font-weight: 400; text-transform: uppercase; font-size: 24px; letter-spacing: .01em; margin: 0; line-height: 1.1; }
  .meta { color: var(--muted); font-size: 14px; margin: 4px 0 0; }
  .chips { display: flex; gap: 8px; flex-wrap: wrap; margin: 16px 0 10px; }
  .chip { display: flex; flex-direction: column; align-items: flex-start; background: #1B1B1E; border-radius: 12px; padding: 8px 14px; min-width: 72px; }
  .chip b { font-family: "Anton", sans-serif; font-weight: 400; font-size: 28px; line-height: 1.05; color: var(--paper); }
  .chip span { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: .08em; }
  .chip.hot { background: var(--gold); }
  .chip.hot b, .chip.hot span { color: var(--ink); }
  .perk { margin: 0 0 12px; font-weight: 700; color: var(--paper); }
  .week { display: flex; gap: 6px; margin-bottom: 12px; }
  .wd { width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; font: 500 13px "DM Mono", monospace; background: #1B1B1E; color: #55524C; }
  .wd.on { background: #2A2A2D; color: var(--paper); }
  .wd.slow { background: var(--gold); color: var(--ink); }
  .nums { display: flex; gap: 18px; color: var(--muted); font-size: 14px; }
  .nums b { color: var(--paper); font-family: "Anton", sans-serif; font-weight: 400; font-size: 20px; margin-right: 4px; }
  .nums .paid { color: var(--open); font-weight: 700; }
  .btn.big { width: 100%; padding: 14px; font-size: 17px; margin-top: 14px; }
  .deal { font-size: 16px; margin: 14px 0 4px; max-width: 58ch; color: #D8D3C9; }
  .deal strong { color: var(--paper); font-weight: 700; }
  .stats { color: var(--muted); font-size: 14px; margin: 0; font-family: "DM Mono", monospace; letter-spacing: .02em; }
  .knows { font-size: 14px; margin: 10px 0 0; padding: 8px 12px; border-left: 0; background: #1B1B1E; border-radius: 10px; max-width: 64ch; color: #D8D3C9; }

  .switch { appearance: none; border: 0; cursor: pointer; display: inline-flex; align-items: center; gap: 10px; font: inherit; font-weight: 700; font-size: 14px; padding: 6px 12px 6px 6px; border-radius: 999px; background: #1F1F22; color: var(--muted); flex-shrink: 0; }
  .switch .knob { width: 40px; height: 24px; border-radius: 999px; background: #3A3A3E; position: relative; transition: background .2s; }
  .switch .knob::after { content: ""; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: #fff; transition: transform .2s; }
  .switch[aria-pressed="true"] { color: var(--open); }
  .switch[aria-pressed="true"] .knob { background: var(--open); }
  .switch[aria-pressed="true"] .knob::after { transform: translateX(16px); }

  details { margin-top: 14px; }
  summary { cursor: pointer; color: var(--paper); font-weight: 700; width: fit-content; text-decoration: underline; text-decoration-color: var(--line); text-underline-offset: 4px; }
  form.edit { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px 14px; margin-top: 14px; }
  label { font-size: 13px; color: var(--muted); display: grid; gap: 4px; }
  input[type=text], input[type=search], input[type=number], input[type=email], select { font: inherit; font-size: 15px; color: var(--paper); padding: 9px 12px; border: 1px solid var(--line); border-radius: 10px; background: #1B1B1E; width: 100%; }
  input::placeholder { color: #8C877E; }
  .wide { grid-column: 1 / -1; }
  .days { display: flex; flex-wrap: wrap; gap: 6px; }
  .day { appearance: none; font: inherit; font-size: 13px; font-family: "DM Mono", monospace; border: 1px solid var(--line); background: transparent; color: var(--muted); border-radius: 999px; padding: 4px 11px; cursor: pointer; }
  .day[aria-pressed="true"] { background: var(--gold); border-color: var(--gold); color: var(--ink); }
  .btn { appearance: none; font: inherit; font-weight: 800; border: 0; border-radius: 10px; padding: 10px 16px; cursor: pointer; background: var(--gold); color: var(--ink); }
  .btn.quiet { background: transparent; color: var(--paper); border: 1px solid var(--line); }
  .btn.whop { background: #FA4616; color: #0B0B0C; }
  .btn[disabled] { opacity: .6; cursor: wait; }
  .join, .onboard { margin-top: 14px; display: flex; gap: 10px; flex-wrap: wrap; align-items: flex-end; }
  .join label, .onboard label { flex: 1 1 220px; }
  .add { display: flex; gap: 10px; margin-top: 10px; }
  .add input { flex: 1; }
  .err { color: var(--hot); font-size: 14px; }

  /* Live feed: a real iMessage thread */
  .feed-wrap { position: sticky; top: 20px; }
  .live-card { border: 1px solid var(--line); border-radius: 14px; padding: 14px 16px; margin-bottom: 12px; background: var(--panel); }
  .live-card .row { align-items: center; }
  .live-card strong { font-family: "DM Mono", monospace; font-weight: 500; font-size: 13px; letter-spacing: .08em; text-transform: uppercase; color: var(--hot); }
  .live-card a { font-weight: 700; color: var(--gold); }
  .live-card p { margin: 6px 0 0; font-size: 15px; color: #D8D3C9; }
  .live-card .lead { color: var(--paper); font-weight: 700; }
  .feed { background: #FFFFFF; border-radius: 16px; padding: 16px 14px; height: min(70vh, 640px); overflow-y: auto; display: flex; flex-direction: column; gap: 4px; color: #000; scrollbar-color: #C7C7CC #fff; }
  .bubble { position: relative; max-width: 78%; padding: 8px 13px; border-radius: 18px; font-size: 15px; line-height: 1.3; letter-spacing: -0.01em; }
  .bubble time { display: block; font-size: 11px; opacity: .8; margin-top: 2px; }
  .b-request { align-self: flex-start; background: var(--bubble); color: #000; margin-top: 8px; }
  .b-offer { align-self: flex-end; background: var(--blue); color: #fff; }
  .b-request::before, .b-offer::before { content: ""; position: absolute; bottom: 0; width: 18px; height: 18px; }
  .b-request::before { left: -6px; background: var(--bubble); border-bottom-right-radius: 14px; }
  .b-request::after { content: ""; position: absolute; left: -10px; bottom: 0; width: 10px; height: 20px; background: #fff; border-bottom-right-radius: 10px; }
  .b-offer::before { right: -6px; background: var(--blue); border-bottom-left-radius: 14px; }
  .b-offer::after { content: ""; position: absolute; right: -10px; bottom: 0; width: 10px; height: 20px; background: #fff; border-bottom-left-radius: 10px; }
  .b-win { align-self: center; background: var(--gold); color: #000; font-weight: 700; font-size: 13px; border-radius: 99px; padding: 6px 14px; margin: 6px 0; text-align: center; }
  .b-agent { align-self: center; max-width: 92%; background: none; color: #6E6E73; font-size: 12px; text-align: center; padding: 2px 8px; }
  .b-whop, .b-info { align-self: center; background: none; color: #8E8E93; font-size: 12px; text-align: center; padding: 2px 8px; }
  .b-agent time, .b-whop time, .b-info time, .b-win time { display: inline; margin-left: 6px; }
  .empty { color: #8E8E93; margin: auto; text-align: center; max-width: 30ch; }
  @media (prefers-reduced-motion: no-preference) { .bubble.new { animation: pop .3s ease-out; } }
  @keyframes pop { from { transform: scale(.94); opacity: 0 } to { transform: scale(1); opacity: 1 } }

  .foot { max-width: 1240px; margin: 0 auto; padding: 0 32px 30px; }
  .linkish { appearance: none; border: 0; background: none; font: inherit; font-size: 14px; color: var(--muted); text-decoration: underline; cursor: pointer; padding: 0; }
  .toast { position: fixed; bottom: 92px; left: 50%; transform: translateX(-50%); background: var(--paper); color: var(--ink); padding: 10px 18px; border-radius: 999px; font-weight: 700; opacity: 0; transition: opacity .2s; pointer-events: none; z-index: 95; }
  .toast.show { opacity: 1; }
  .signin, .pay { position: fixed; inset: 0; z-index: 120; display: none; place-items: center; background: rgba(11,11,12,.82); padding: 20px; }
  .signin.show, .pay.show { display: grid; }
  .signin-card { background: var(--panel); border: 1px solid var(--line); border-radius: 20px; padding: 32px; max-width: 380px; text-align: center; }
  .signin-card h2 { font-family: "Anton", sans-serif; font-weight: 400; text-transform: uppercase; font-size: 40px; line-height: .95; margin: 0 0 18px; }
  .signin-card .btn { width: 100%; justify-content: center; text-decoration: none; display: inline-flex; }
  .signin-card .linkish { margin-top: 14px; }
  .pay-card { background: #fff; color: #0B0B0C; border-radius: 20px; width: min(520px, 100%); max-height: 92vh; overflow: auto; padding: 20px; position: relative; }
  .pay-card h2 { font-family: "Anton", sans-serif; font-weight: 400; text-transform: uppercase; font-size: 30px; margin: 0 0 12px; }
  .pay-x { position: absolute; top: 12px; right: 14px; background: none; border: 0; font-size: 26px; cursor: pointer; color: #0B0B0C; }
  #whop-checkout { min-height: 420px; }
  [hidden] { display: none !important; }
  .count { font-family: "DM Mono", monospace; font-size: 16px; color: var(--muted); letter-spacing: .04em; vertical-align: middle; }
  .import { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; margin: 0 0 18px; }
  .import .note { margin: 0; }
  .more { width: 100%; margin: 4px 0 18px; }
  .btn.ghost { background: transparent; color: var(--paper); border: 1px solid var(--line); }
  .me { font-size: 13px; color: var(--muted); }
  .me a { color: var(--paper); }
  .cc { display: grid; gap: 14px; padding: 14px 18px; }
  .cc-top { display: flex; align-items: center; justify-content: space-between; gap: 18px; flex-wrap: wrap; padding: 0; max-width: none; margin: 0; }
  .cc-top .brand { white-space: nowrap; }
  .cc-top .tiles { margin: 0; gap: 4px 22px; }
  .cc-top .links { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
  .panel { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; padding: 16px; min-height: 0; display: flex; flex-direction: column; }
  .panel h2 { font-size: 24px; margin: 0 0 10px; }
  .panel .sub-h { margin-top: 18px; }
  .cc-detail .resto { border: 0; background: transparent; padding: 0; margin: 0; }
  .cc-detail .resto .name { font-size: 40px; }
  .cc-detail .chip b { font-size: 36px; }
  #placeSearch { width: 100%; margin: 0 0 10px; }
  .import { margin: 0 0 10px; gap: 10px; }
  .import .note { font-size: 12px; }
  .btn.small { padding: 8px 12px; font-size: 14px; }
  .plist { flex: 1; overflow-y: auto; min-height: 120px; margin: 0 -6px; padding: 0 6px; }
  .prow { appearance: none; width: 100%; display: flex; align-items: center; gap: 10px; background: transparent; border: 0; border-radius: 10px; padding: 8px 10px; color: var(--paper); font: inherit; text-align: left; cursor: pointer; }
  .prow:hover { background: #1B1B1E; }
  .prow.on { background: var(--gold); color: var(--ink); }
  .prow .pn { flex: 1; min-width: 0; font-weight: 700; font-size: 14px; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .prow .pn small { display: block; font-weight: 500; font-size: 12px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; }
  .prow.on .pn small { color: rgba(11,11,12,.7); }
  .prow b { font-family: "Anton", sans-serif; font-weight: 400; font-size: 18px; }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: #3A3A3E; flex-shrink: 0; font-style: normal; }
  .dot.live { background: var(--open); }
  .prow.on .dot.live { background: var(--ink); }
  .cc-places .add { display: flex; gap: 8px; margin-top: 10px; }
  .cc-places .add input { flex: 1; min-width: 0; }
  .cc-board .tablewrap { border-top: 0; padding: 0; }
  .cc-board > *, .cc-detail > * { flex-shrink: 0; } /* panels scroll; their content keeps its height */
  .cc-board th, .cc-board td { padding: 8px 6px; font-size: 14px; }
  .cc-live .feed { flex: 1; min-height: 160px; max-height: none; }
  @media (min-width: 1100px) {
    body { padding-bottom: 0; height: 100vh; overflow: hidden; }
    .cc { height: calc(100vh - 84px); grid-template-columns: 300px minmax(0, 1fr) 400px; grid-template-rows: auto minmax(0, 1.1fr) minmax(0, 1fr);
      grid-template-areas: "top top top" "places detail live" "places board live"; }
    body.owner .cc { grid-template-rows: auto minmax(0, 1fr); grid-template-areas: "top top top" "places detail live"; }
    .cc-top { grid-area: top; } .cc-places { grid-area: places; } .cc-detail { grid-area: detail; overflow-y: auto; }
    .cc-board { grid-area: board; overflow-y: auto; } .cc-live { grid-area: live; overflow: hidden; } .cc-live .feed { overflow-y: auto; }
  }
${dockCss}
</style>
</head>
<body>
<div class="cc" id="cc">
  <header class="cc-top">
    <div class="brand">PickMe <small>CONTROL CENTER</small></div>
    <div class="tiles admin-only" id="tiles"></div>
    <div class="links"><a class="admin-only" href="/live" target="_blank" rel="noopener">Big screen</a><a href="/">Home</a><span class="mode" id="mode">Loading</span><span class="me" id="me"></span><button class="linkish admin-only" type="button" id="resetBtn">Reset</button></div>
  </header>

  <section class="panel cc-places" aria-labelledby="restos-h">
    <h2 id="restos-h">Places <span class="count" id="restoCount"></span></h2>
    <input type="search" id="placeSearch" placeholder="Search name, area, food" aria-label="Search places">
    <div class="import admin-only"><button class="btn small" type="button" id="importBtn">+ Bilt places</button><span class="note" id="importNote"></span></div>
    <div class="plist" id="plist"></div>
    <form class="add" id="addForm">
      <input type="text" id="addName" placeholder="Add your restaurant (name on Bilt)" aria-label="Restaurant name" required>
      <button class="btn small" type="submit">Add</button>
    </form>
    <p class="err" id="addErr" role="alert"></p>
  </section>

  <section class="panel cc-detail" aria-label="Selected place"><div id="restos"></div></section>

  <section class="panel cc-board admin-only" aria-labelledby="results-h">
    <h2 id="results-h">Top places</h2>
    <div class="tablewrap"><table>
      <thead><tr><th>Place</th><th class="num">Offers</th><th class="num">Won</th><th class="num">Seats</th><th class="num">Revenue</th><th class="num">Rating</th></tr></thead>
      <tbody id="resultRows"></tbody>
    </table></div>
    <p class="note" id="resultNote" hidden></p>
    <div class="bookings" id="bookings"></div>
  </section>

  <section class="panel cc-live" aria-labelledby="feed-h">
    <h2 id="feed-h">Live</h2>
    <div id="liveCard" class="admin-only"></div>
    <div class="feed" id="feed" aria-live="polite"></div>
  </section>
</div>
<div class="toast" id="toast" role="status"></div>
<div class="signin" id="signin" role="dialog" aria-modal="true" aria-labelledby="signin-h">
  <div class="signin-card">
    <h2 id="signin-h">Your restaurant dashboard</h2>
    <a class="btn whop" href="/auth/whop">Sign in with Whop</a>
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
  const max = r.maxDiscountPct ?? r.discountPct;
  return "Groups of <strong>" + r.minParty + "+</strong> on <strong>" + esc(dayList(r.days)) + "</strong> get <strong>" + r.discountPct + "% off</strong> plus " + esc(r.perk) + ", and earn <strong>" + r.pointsMultiplier + "x Bilt points</strong>." +
    (r.bidWith === "points" ? " To beat a rival, your agent raises <strong>points only</strong>, up to <strong>" + (r.maxPointsMultiplier ?? r.pointsMultiplier) + "x</strong>."
      : r.bidWith === "both" ? " To beat a rival, your agent can go up to <strong>" + max + "%</strong> and <strong>" + (r.maxPointsMultiplier ?? r.pointsMultiplier) + "x points</strong>."
      : (max > r.discountPct ? " Your agent can go up to <strong>" + max + "%</strong> to beat a rival." : " Your agent won't go higher.")) +
    ((r.slowNights || []).length ? " It bids hardest on <strong>" + esc(dayList(r.slowNights)) + "</strong> and holds back on other nights." : "");
}

function statsLine(m) {
  const s = m.stats || { offers: 0, wins: 0 };
  const whopLine = m.whop && m.whop.status ? (m.whop.status === "active" ? "Paid through Whop" : "Whop membership ended") : "Not on a Whop membership yet";
  return s.offers + (s.offers === 1 ? " offer sent, " : " offers sent, ") + s.wins + (s.wins === 1 ? " group won. " : " groups won. ") + whopLine + ".";
}

function numsHtml(m) {
  const st = m.stats || { offers: 0, wins: 0 };
  const paid = m.whop && m.whop.status === "active";
  return '<span><b>' + st.offers + '</b> offers</span><span><b>' + st.wins + '</b> won</span>' + (paid ? '<span class="paid">Whop ✓</span>' : '');
}
// Live numbers without redrawing the cards (so a deal being edited isn't wiped)
function refreshStats() {
  state.merchants.forEach(m => {
    const card = document.querySelector('.resto[data-id="' + m.id + '"]');
    if (!card) return;
    const el = card.querySelector(".nums");
    const html = numsHtml(m);
    if (el && el.innerHTML !== html) el.innerHTML = html;
  });
}

let selectedId = null, query = "";
const chipOf = (m) => m.kind === "studio" ? m.rules.pointsMultiplier + "x" : m.rules.discountPct + "%";
function renderRestos() {
  const on = state.merchants.filter(m => m.active).length;
  const studios = state.merchants.filter(m => m.kind === "studio").length;
  document.getElementById("restoCount").textContent = state.merchants.length > 1 ? state.merchants.length + (studios ? " · " + studios + " studios" : "") + " · " + on + " live" : "";
  if (!selectedId || !state.merchants.some(m => m.id === selectedId)) selectedId = (state.merchants.find(m => m.stats && m.stats.offers) || state.merchants[0] || {}).id || null;
  const q = query.trim().toLowerCase();
  const list = state.merchants.filter(m => !q || (m.name + " " + (m.area || "") + " " + m.short + " " + (m.tags || []).join(" ") + (m.kind === "studio" ? " studio" : "")).toLowerCase().includes(q));
  document.getElementById("plist").innerHTML = list.slice(0, 250).map(m =>
    '<button type="button" class="prow' + (m.id === selectedId ? " on" : "") + '" data-pick="' + m.id + '"><i class="dot' + (m.active ? " live" : "") + '"></i>' +
    '<span class="pn">' + esc(m.name) + '<small>' + esc(m.area || (m.kind === "studio" ? "Studio" : m.short)) + '</small></span><b>' + chipOf(m) + '</b></button>').join("") +
    (list.length > 250 ? '<p class="note">' + (list.length - 250) + ' more. Search to find them.</p>' : list.length ? "" : '<p class="note">No match.</p>');
  const sel = state.merchants.find(m => m.id === selectedId);
  document.getElementById("restos").innerHTML = sel ? cardHtml(sel) : '<p class="note">No places yet. Add one on the left.</p>';
}
function cardHtml(m) {
  {
    const r = m.rules;
    const paid = m.whop && m.whop.status === "active";
    const chipsHtml = (m.kind === "studio"
      ? [[r.pointsMultiplier + "x", "points"], ["→" + (r.maxPointsMultiplier ?? r.pointsMultiplier) + "x", "max"], [r.minParty + "+", "group"]]
      : [[r.discountPct + "%", "off"], ["→" + (r.maxDiscountPct ?? r.discountPct) + "%", "max"], [r.pointsMultiplier + "x", "points"], [r.minParty + "+", "group"]]).map((c, i) => '<div class="chip' + (i === 0 ? " hot" : "") + '"><b>' + c[0] + '</b><span>' + c[1] + '</span></div>').join("");
    const week = DAYS.map(d => '<span class="wd' + ((r.slowNights || []).includes(d) && r.days.includes(d) ? " slow" : r.days.includes(d) ? " on" : "") + '">' + d.charAt(0) + '</span>').join("");
    return '<article class="resto ' + (m.active ? "" : "off") + '" data-id="' + m.id + '">' +
      '<div class="row"><div><p class="name">' + esc(m.name) + '</p><p class="meta">' + (m.kind === "studio" ? "Studio · " : "") + esc(m.short) + (m.area ? " · " + esc(m.area) : "") + '</p></div>' +
      '<button class="switch" aria-pressed="' + m.active + '" data-act="toggle" aria-label="' + (m.active ? "Turn off " : "Turn on ") + esc(m.name) + ' agent"><span class="knob"></span>' + (m.active ? "Live" : "Off") + '</button></div>' +
      '<div class="chips">' + chipsHtml + '</div>' +
      '<p class="perk">+ ' + esc(r.perk) + '</p>' +
      '<div class="week" title="Gold: slow nights, bids hardest">' + week + '</div>' +
      '<div class="nums">' + numsHtml(m) + '</div>' +
      (m.active || paid ? "" : '<button class="btn whop big" type="button" data-act="join">Turn on with Whop</button>') +
      '<details><summary>Edit</summary>' +
      '<form class="onboard" data-act="onboard"><label>Website<input type="text" name="url" placeholder="your-restaurant.com/menu" value="' + esc(m.profile ? m.profile.source : "") + '"></label>' +
      '<button class="btn quiet" type="submit">' + (m.profile ? "Read again" : "Teach agent") + '</button></form>' +
      (m.profile ? '<p class="knows">' + esc(m.profile.dishes.slice(0, 4).join(" · ") || "no dishes found") + (m.profile.entreePrice ? ' · mains ~$' + m.profile.entreePrice : '') + '</p>' : '') +
      '<form class="edit" data-act="save">' +
        '<label>Discount %<input type="number" name="discountPct" min="0" max="50" value="' + r.discountPct + '"></label>' +
        '<label>Max discount %<input type="number" name="maxDiscountPct" min="0" max="60" value="' + (r.maxDiscountPct ?? r.discountPct) + '"></label>' +
        '<label>Min group<input type="number" name="minParty" min="2" max="20" value="' + r.minParty + '"></label>' +
        '<label>Points<input type="number" name="pointsMultiplier" min="1" max="10" value="' + r.pointsMultiplier + '"></label>' +
        '<label>Groups / night<input type="number" name="capPerNight" min="1" max="10" value="' + r.capPerNight + '"></label>' +
        '<label>Bids with<select name="bidWith">' + [["discount","Discount"],["points","Bilt points"],["both","Both"]].map(o => '<option value="' + o[0] + '"' + ((r.bidWith || "discount") === o[0] ? " selected" : "") + '>' + o[1] + '</option>').join("") + '</select></label>' +
        '<label>Max points<input type="number" name="maxPointsMultiplier" min="1" max="10" value="' + (r.maxPointsMultiplier ?? r.pointsMultiplier) + '"></label>' +
        '<label class="wide">Serves<input type="text" name="tags" value="' + esc((m.tags || []).join(", ")) + '" placeholder="italian, pizza, vegan"></label>' +
        '<label class="wide">Perk<input type="text" name="perk" value="' + esc(r.perk) + '"></label>' +
        '<div class="wide"><label>Open nights</label><div class="days" data-group="days">' + DAYS.map(d => '<button type="button" class="day" data-day="' + d + '" aria-pressed="' + r.days.includes(d) + '">' + d + '</button>').join("") + '</div></div>' +
        '<div class="wide"><label>Slow nights</label><div class="days" data-group="slow">' + DAYS.map(d => '<button type="button" class="day" data-day="' + d + '" aria-pressed="' + (r.slowNights || []).includes(d) + '">' + d + '</button>').join("") + '</div></div>' +
        '<div class="wide"><button class="btn" type="submit">Save</button></div>' +
      '</form></details>' +
    '</article>';
  }
}

function renderFeed() {
  const feed = document.getElementById("feed");
  const events = [...state.events].reverse().filter(e => !(e.type === "agent" && / (held|passed) at /.test(e.text)));
  if (!events.length) { feed.innerHTML = '<p class="empty">No requests yet.</p>'; return; }
  const atBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 40;
  feed.innerHTML = events.map(e => {
    const id = e.at + e.text; const isNew = seen.size && !seen.has(id); seen.add(id);
    const t = new Date(e.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const short = e.text.length > 90 ? e.text.slice(0, 88).replace(/[ ,.:;]+\S*$/, "") + "…" : e.text;
    return '<div class="bubble b-' + e.type + (isNew ? " new" : "") + '" title="' + esc(e.text) + '">' + esc(short) + '<time>' + t + '</time></div>';
  }).join("");
  events.forEach(e => seen.add(e.at + e.text));
  if (atBottom || !feed.dataset.ready) { feed.scrollTop = feed.scrollHeight; feed.dataset.ready = "1"; }
}

const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
function renderResults(r) {
  if (!r) return;
  const t = r.total;
  document.getElementById("tiles").innerHTML = [
    [t.groups, "groups"], [t.seats, "seats"], [t.slowSeats, "on slow nights"], [money(t.revenue), "revenue"], [money(t.fees), "our fees"],
  ].map(x => '<div class="tile"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>').join("");
  const top = r.rows.filter(x => x.offers > 0).sort((a, b) => b.wins - a.wins || b.offers - a.offers).slice(0, 8);
  document.getElementById("resultRows").innerHTML = top.length ? top.map(x =>
    '<tr><td><strong>' + esc(x.name) + '</strong></td><td class="num">' + x.offers + '</td><td class="num">' + x.wins + '</td><td class="num">' + x.seats + '</td>' +
    '<td class="num">' + money(x.revenue) + '</td><td class="num">' + (x.rating == null ? "·" : x.rating + "★") + '</td></tr>').join("") : '<tr><td colspan="6" class="note">No offers yet.</td></tr>';
  document.getElementById("resultNote").textContent = "";
  document.getElementById("bookings").innerHTML = r.bookings.length ? '<h2 class="sub-h">Groups</h2>' + r.bookings.map(b =>
    '<div class="bk" data-bk="' + b.id + '"><div><strong>' + esc(b.merchantName) + '</strong>, ' + esc(b.dayName) + ' ' + esc(b.time) + ', ' + b.party + ' people, ' + b.discountPct + '% off + ' + b.pointsMultiplier + 'x points' +
    '<small>' + (b.how === "bilt" ? "Booked through Bilt" : b.how === "resy" ? "Resy link sent" : "Demo booking") + (b.reminderAt ? ", reminder sent" : "") + (b.rating ? ", rated " + b.rating + "/5" : b.ratingAskedAt ? ", rating asked" : "") + (b.notes.length ? ". " + esc(b.notes.join(". ")) : "") + '</small></div>' +
    '<div class="acts"><button class="btn quiet" data-act="remind">Send day-of reminder</button><button class="btn quiet" data-act="rate">Ask for rating</button></div></div>').join("") : "";
}

function renderLive(s) {
  const el = document.getElementById("liveCard");
  if (!s || !s.bids) { el.innerHTML = ""; return; }
  const lead = s.winner ? s.bids.find(b => b.n === s.winner) : [...s.bids].sort((a, b) => b.value - a.value)[0];
  const label = { collecting: "Collecting offers", bidding: "Bidding, round " + s.round, voting: "Group is voting", booked: "Booked", idle: "No offers" }[s.status] || s.status;
  el.innerHTML = '<div class="live-card"><div class="row"><strong>' + esc(label) + '</strong><a href="/live" target="_blank" rel="noopener">Open big screen</a></div>' +
    '<p>"' + esc(s.ask) + '"</p>' + (lead ? '<p class="lead">' + esc(lead.name) + (s.winner ? ' won with ' : ' leads with ') + lead.discount + '% off and ' + lead.points + 'x points. ' + s.raises + ' raises so far.</p>' : '') + '</div>';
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
    document.getElementById("signin").classList.remove("show");
    document.getElementById("me").innerHTML = state.me && state.me.email ? esc(state.me.name || state.me.email) + ' &middot; <a href="/auth/logout">Sign out</a>' : "";
    if (state.me && !state.me.admin) { document.querySelectorAll(".admin-only").forEach(el => el.hidden = true); document.body.classList.add("owner"); }
    api("/api/results").then(renderResults).catch(() => {});
    api("/api/live").then(renderLive).catch(() => {});
  } catch (e) {
    if (/sign in|key/i.test(e.message)) { document.getElementById("signin").classList.add("show"); return; }
    document.getElementById("mode").textContent = e.message;
  }
}

document.addEventListener("click", async (ev) => {
  const day = ev.target.closest(".day");
  if (day) { day.setAttribute("aria-pressed", day.getAttribute("aria-pressed") !== "true"); return; }
  const btn = ev.target.closest("[data-act]");
  if (!btn || btn.tagName === "FORM") return;
  const bk = btn.closest("[data-bk]");
  if (bk) {
    try {
      await api("/api/bookings/" + bk.dataset.bk + "/" + btn.dataset.act, { method: "POST" });
      toast(btn.dataset.act === "remind" ? "Reminder sent to the group" : "Rating question sent"); await load(false);
    } catch (e) { toast(e.message); }
    return;
  }
  const card = btn.closest(".resto"); const id = card && card.dataset.id;
  try {
    if (btn.dataset.act === "toggle") {
      const on = btn.getAttribute("aria-pressed") !== "true";
      await api("/api/merchants/" + id, { method: "PATCH", body: JSON.stringify({ active: on }) });
      toast(on ? "Agent is live" : "Agent turned off"); await load(true);
    }
    if (btn.dataset.act === "join") {
      const emailIn = card.querySelector("input[name=email]"); const email = emailIn ? emailIn.value.trim() : "";
      const res = await api("/api/merchants/" + id + "/join", { method: "POST", body: JSON.stringify({ email }) });
      if (res.plan) openCheckout(res.plan, id, email);
      else if (res.checkoutUrl) window.open(res.checkoutUrl, "_blank", "noopener");
      else toast("Add WHOP_PLAN_ID to turn on Whop checkout");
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
        discountPct: +f.get("discountPct"), maxDiscountPct: +f.get("maxDiscountPct"), minParty: +f.get("minParty"), pointsMultiplier: +f.get("pointsMultiplier"),
        capPerNight: +f.get("capPerNight"), perk: String(f.get("perk")).trim(),
        days: [...form.querySelectorAll('[data-group="days"] .day[aria-pressed=true]')].map(b => b.dataset.day),
        slowNights: [...form.querySelectorAll('[data-group="slow"] .day[aria-pressed=true]')].map(b => b.dataset.day),
        bidWith: String(f.get("bidWith")), maxPointsMultiplier: +f.get("maxPointsMultiplier"),
      };
      const tags = String(f.get("tags") || "").split(",").map(t => t.trim()).filter(Boolean);
      await api("/api/merchants/" + id, { method: "PATCH", body: JSON.stringify({ rules, tags }) });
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

// Whop embedded checkout: the owner pays without leaving the dashboard. The payment.succeeded webhook turns the agent on.
function whopElements() {
  if (window.WhopElements) return Promise.resolve(window.WhopElements);
  return new Promise((ok, fail) => {
    const sc = document.createElement("script"); sc.src = "https://cdn.whop.com/elements/amber/elements.js"; sc.setAttribute("data-whop-elements", "");
    sc.onload = () => window.WhopElements ? ok(window.WhopElements) : fail(new Error("Whop checkout didn't load")); sc.onerror = () => fail(new Error("Whop checkout didn't load"));
    document.head.appendChild(sc);
  });
}
async function openCheckout(plan, merchantId, email) {
  const box = document.getElementById("whop-checkout"); box.innerHTML = "";
  document.getElementById("pay").classList.add("show");
  try {
    const Whop = await whopElements();
    const handle = Whop().checkout.create({
      plan, metadata: { merchant_id: merchantId },
      returnUrl: location.origin + "/whop/return?merchant=" + encodeURIComponent(merchantId),
      onComplete: (done) => { if (done && done.result === "payment") { closeCheckout(); toast("Paid. Turning your agent on..."); setTimeout(() => load(true), 2500); } },
    });
    if (handle && typeof handle.mount === "function") handle.mount("#whop-checkout"); else handle.create("checkout").mount("#whop-checkout");
  } catch (e) {
    closeCheckout();
    if (state.whopCheckout) window.open(state.whopCheckout, "_blank", "noopener"); else toast(e.message);
  }
}
function closeCheckout() { document.getElementById("pay").classList.remove("show"); document.getElementById("whop-checkout").innerHTML = ""; }
document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-pick]"); if (b) { selectedId = b.dataset.pick; renderRestos(); } });
document.getElementById("placeSearch").addEventListener("input", (e) => { query = e.target.value; renderRestos(); });
document.getElementById("importBtn").addEventListener("click", async () => {
  const b = document.getElementById("importBtn"), n = document.getElementById("importNote");
  b.disabled = true; n.textContent = "Searching Bilt...";
  try { const r = await api("/api/import", { method: "POST", body: "{}" }); n.textContent = "+" + r.added + " · " + r.restaurants + " restaurants and bars · " + r.studios + " studios · " + (r.done ? "all areas done" : r.progress + "% of areas searched"); await load(true); }
  catch (e) { n.textContent = e.message; }
  b.disabled = false;
});
document.getElementById("payX").addEventListener("click", closeCheckout);
document.getElementById("useKey").addEventListener("click", () => {
  const k = prompt("Dashboard key"); if (k) { key = k; try { localStorage.setItem("pickme_key", k); } catch (_) {} load(true); }
});
if (new URLSearchParams(location.search).get("login") === "failed") setTimeout(() => toast("Whop sign-in didn't work. Try again."), 300);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeCheckout(); });
</script>
<script>${dockScript}</script>
</body>
</html>`;
