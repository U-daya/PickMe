// Big-screen live auction at /live, styled like the departure board on the home page:
// split-flap place names, bars that grow when an agent raises, and each agent's last move and reason.
// Made to sit next to the iMessage chat in the demo video. Reads /api/live (needs the dashboard key).
import { fontCss, fontPreload, dockCss, dockHtml, dockScript } from "./ui.js";

export const liveHtml = /* html */ `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>PickMe live auction</title>
${fontPreload}
<style>
${fontCss}
  :root { --ink: #0B0B0C; --line: #2A2A2D; --paper: #F5F1E8; --muted: #9A958C; --gold: #FFC21A; --blue: #0A84FF; --hot: #FF453A; --open: #32D74B; }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; background: var(--ink); color: var(--paper); font-family: "Inter Tight", system-ui, sans-serif; -webkit-font-smoothing: antialiased; padding-bottom: 96px; }
  ::selection { background: var(--gold); color: var(--ink); }
  :focus-visible { outline: 3px solid var(--blue); outline-offset: 3px; }
  .wrap { max-width: 1240px; margin: 0 auto; padding: 36px 40px; }
  .top { display: flex; justify-content: space-between; align-items: center; gap: 16px; font-family: "DM Mono", monospace; font-size: 13px; letter-spacing: .1em; color: var(--muted); text-transform: uppercase; }
  .brand { font-family: "Anton", sans-serif; font-size: 26px; letter-spacing: .02em; color: var(--paper); }
  .status { display: inline-flex; align-items: center; gap: 10px; }
  .status i { width: 9px; height: 9px; border-radius: 50%; background: var(--muted); }
  .status.bidding i { background: var(--hot); } .status.voting i { background: var(--gold); } .status.booked i { background: var(--open); }
  @media (prefers-reduced-motion: no-preference) { .status.bidding i { animation: pulse 1.4s ease-out infinite; } }
  @keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(255,69,58,.6); } 100% { box-shadow: 0 0 0 10px rgba(255,69,58,0); } }
  h1 { font-family: "Anton", sans-serif; font-weight: 400; text-transform: uppercase; font-size: clamp(44px, 6.4vw, 96px); line-height: .92; margin: 30px 0 10px; }
  .sub { font-family: "DM Mono", monospace; font-size: 15px; color: var(--muted); letter-spacing: .04em; margin: 0 0 30px; text-transform: uppercase; }
  .rows { border-top: 1px solid var(--line); }
  .row { padding: 16px 0 14px; border-bottom: 1px solid var(--line); }
  .head { display: grid; grid-template-columns: minmax(260px, 1fr) auto; gap: 16px; align-items: center; }
  .flap { display: inline-flex; gap: 3px; }
  .flap s { text-decoration: none; display: inline-grid; place-items: center; width: 22px; height: 32px; background: #19191B; border-radius: 3px; color: var(--gold); position: relative; font: 500 19px "DM Mono", monospace; }
  .flap s::after { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: var(--ink); }
  .row.win .flap s { background: var(--gold); color: var(--ink); }
  .deal { font: 500 24px "DM Mono", monospace; white-space: nowrap; }
  .row.lead .deal { color: var(--gold); }
  .bar { height: 10px; border-radius: 99px; background: #1F1F22; margin: 12px 0 10px; position: relative; }
  .fill { position: absolute; inset: 0 auto 0 0; border-radius: 99px; background: var(--blue); transition: width .8s cubic-bezier(.2,.8,.2,1); }
  .row.lead .fill { background: var(--gold); } .row.win .fill { background: var(--open); }
  .start { position: absolute; top: -4px; width: 2px; height: 18px; background: rgba(245,241,232,.45); }
  .why { font: 400 14px "DM Mono", monospace; color: var(--muted); letter-spacing: .02em; display: flex; gap: 12px; flex-wrap: wrap; }
  .tag { color: var(--paper); text-transform: uppercase; letter-spacing: .1em; }
  .tag.raised { color: var(--open); } .tag.passed { color: #66625B; } .tag.won { color: var(--gold); }
  .slow { color: var(--gold); text-transform: uppercase; letter-spacing: .1em; }
  .votes { margin-left: auto; color: var(--paper); }
  .empty { color: var(--muted); font: 400 18px "DM Mono", monospace; padding: 50px 0; text-transform: uppercase; letter-spacing: .06em; }
  .legend { display: flex; flex-wrap: wrap; gap: 8px 28px; color: var(--muted); font: 400 13px "DM Mono", monospace; margin-top: 18px; }
  .legend span { display: inline-flex; align-items: center; gap: 10px; }
  .sw-bar { width: 28px; height: 8px; border-radius: 99px; background: var(--blue); }
  .sw-mark { width: 2px; height: 16px; background: rgba(245,241,232,.45); }
  @media (max-width: 700px) { .wrap { padding: 24px 18px; } .head { grid-template-columns: 1fr; } .flap s { width: 19px; height: 28px; font-size: 16px; } .deal { font-size: 18px; } }
${dockCss}
</style>
</head>
<body>
<div class="wrap">
  <div class="top"><span class="brand">PICKME</span><span class="status" id="status"><i aria-hidden="true"></i><span id="status-t">Waiting</span></span></div>
  <h1 id="ask">Waiting for a group chat</h1>
  <p class="sub" id="sub">Text PickMe something like "dinner tuesday, 6 of us".</p>
  <div class="rows" id="rows"></div>
  <div class="legend"><span><i class="sw-bar"></i>Bar length is the deal's total value to the group: the discount plus about 2% for every extra 1x of Bilt points.</span><span><i class="sw-mark"></i>Where each place started.</span></div>
</div>
${dockHtml}
<script>
let key = "";
try { key = new URLSearchParams(location.search).get("key") || localStorage.getItem("pickme_key") || ""; if (key) localStorage.setItem("pickme_key", key); } catch (e) {}
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const STATUS = { collecting: "Collecting offers", bidding: "Bidding", voting: "Group is voting", booked: "Booked", idle: "No offers" };
const tiles = (n) => '<span class="flap">' + String(n).toUpperCase().slice(0, 22).split("").map(c => "<s>" + (c === " " ? "&nbsp;" : esc(c)) + "</s>").join("") + "</span>";
async function tick() {
  try {
    const res = await fetch("/api/live", { headers: { "x-dashboard-key": key } });
    if (res.status === 401) { const k = prompt("Dashboard key"); if (k) { key = k; try { localStorage.setItem("pickme_key", k); } catch (_) {} } return; }
    const s = await res.json();
    if (!s) return;
    const st = document.getElementById("status");
    st.className = "status " + s.status;
    document.getElementById("status-t").textContent = s.status === "bidding" ? "Bidding, round " + s.round : STATUS[s.status] || s.status;
    document.getElementById("ask").textContent = '"' + s.ask + '"';
    document.getElementById("sub").textContent = s.party + " people · " + s.dayName + " " + s.occasion + " · " + s.bids.length + " competing · " + s.raises + " raises";
    const top = Math.max(30, ...s.bids.map(b => b.value + 4)), best = Math.max(...s.bids.map(b => b.value));
    const votes = s.votes || {}, tally = (n) => Object.values(votes).filter(v => v === n).length;
    document.getElementById("rows").innerHTML = s.bids.length ? [...s.bids].sort((a, b) => b.value - a.value).map(b => {
      const won = s.winner === b.n, lead = !won && b.value === best && s.status !== "collecting";
      return '<div class="row' + (won ? " win" : lead ? " lead" : "") + '"><div class="head">' + tiles(b.name) + '<span class="deal">' + b.discount + '% OFF · ' + b.points + 'X POINTS</span></div>' +
        '<div class="bar"><div class="fill" style="width:' + Math.round(b.value / top * 100) + '%"></div><div class="start" style="left:' + Math.round((b.startDiscount + 2 * (b.startPoints - 1)) / top * 100) + '%"></div></div>' +
        '<div class="why"><span class="tag ' + (won ? "won" : b.last) + '">' + (won ? "won" : b.last) + '</span>' + (b.slow ? '<span class="slow">slow night</span>' : '') + '<span>' + esc(b.reason || "+ " + b.perk) + '</span>' +
        (tally(b.n) ? '<span class="votes">' + tally(b.n) + ' vote' + (tally(b.n) === 1 ? "" : "s") + '</span>' : '') + '</div></div>';
    }).join("") : '<p class="empty">Places are checking their open spots on Bilt...</p>';
  } catch (e) {}
}
tick(); setInterval(tick, 1000);
</script>
<script>${dockScript}</script>
</body>
</html>`;
