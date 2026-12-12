// Big-screen live auction at /live: each restaurant's bid as a bar that grows when its agent raises,
// with the agent's reasoning underneath. Made to sit next to the iMessage chat in the demo video.
export const liveHtml = /* html */ `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PickMe live auction</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&family=Unbounded:wght@600;700;800&display=swap" rel="stylesheet">
<style>
  :root { --ink: #22172F; --ink-2: #CFC8DB; --row: #33284A; --blue: #0A84FF; --gold: #F4B400; --sage: #4CC38A;  --display: "Unbounded", "Sora", system-ui, sans-serif; }
  * { box-sizing: border-box; }
  ::selection { background: var(--gold); color: var(--ink); }
  html { scrollbar-color: #4A3D63 var(--ink); }
  :focus-visible { outline: 3px solid var(--blue); outline-offset: 3px; }
  body { margin: 0; min-height: 100vh; background: var(--ink); color: white; font-family: "Sora", system-ui, sans-serif; }
  h1, h2, .brand, .display { font-family: var(--display); }
  .wrap { max-width: 1100px; margin: 0 auto; padding: 40px 36px; }
  .top { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
  .brand { font-weight: 800; font-size: 19px; }
  .status { border-radius: 999px; padding: 8px 16px; font-weight: 700; background: var(--row); }
  .status.bidding { background: var(--blue); }
  .status.voting { background: var(--gold); color: var(--ink); }
  .status.booked { background: var(--sage); color: var(--ink); }
  h1 { font-size: clamp(26px, 3.6vw, 44px); letter-spacing: -0.02em; line-height: 1.1; margin: 28px 0 6px; font-weight: 800; }
  .sub { color: var(--ink-2); margin: 0 0 28px; font-size: 18px; }
  .rows { display: grid; gap: 16px; }
  .row { background: var(--row); border-radius: 16px; padding: 20px 24px; position: relative; overflow: hidden; transition: background .3s; }
  .row.lead { background: #43355F; }
  .row.win { background: var(--gold); color: var(--ink); }
  .head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; position: relative; }
  .name { font-size: 24px; font-weight: 700; letter-spacing: -0.01em; }
  .name small { font-weight: 500; font-size: 15px; opacity: .75; margin-left: 8px; }
  .deal { font-size: 26px; font-weight: 800; white-space: nowrap; }
  .bar { height: 14px; border-radius: 999px; background: rgba(255,255,255,.12); margin: 14px 0 10px; position: relative; }
  .fill { position: absolute; inset: 0 auto 0 0; border-radius: 999px; background: var(--blue); transition: width .8s cubic-bezier(.2,.8,.2,1); }
  .start { position: absolute; top: -4px; width: 3px; height: 22px; background: rgba(255,255,255,.5); border-radius: 2px; }
  .row.win .bar { background: rgba(34,23,47,.15); } .row.win .fill { background: var(--ink); }
  .why { display: flex; gap: 10px; align-items: center; font-size: 16px; color: var(--ink-2); min-height: 24px; }
  .row.win .why { color: var(--ink); }
  .tag { font-size: 13px; font-weight: 700; border-radius: 999px; padding: 3px 10px; background: rgba(255,255,255,.12); color: white; white-space: nowrap; }
  .tag.raised { background: var(--sage); color: var(--ink); }
  .tag.passed { background: transparent; border: 1px solid rgba(255,255,255,.3); }
  .tag.slow { background: transparent; border: 1px dashed var(--gold); color: var(--gold); }
  .votes { font-size: 15px; font-weight: 700; margin-left: auto; }
  .row.win .tag { background: var(--ink); color: white; border: 0; }
  @media (prefers-reduced-motion: no-preference) { .row.bump { animation: bump .6s ease-out; } }
  @keyframes bump { 0% { transform: scale(1) } 30% { transform: scale(1.02) } 100% { transform: scale(1) } }
  .empty { color: var(--ink-2); font-size: 20px; padding: 60px 0; }
  .foot { display: flex; flex-wrap: wrap; gap: 8px 28px; color: var(--ink-2); margin: 14px 0 0; padding: 0 24px; font-size: 14px; }
  .foot span { display: inline-flex; align-items: center; gap: 10px; }
  .sw-bar { width: 28px; height: 8px; border-radius: 999px; background: var(--blue); flex-shrink: 0; }
  .sw-mark { width: 3px; height: 16px; border-radius: 2px; background: rgba(255,255,255,.5); flex-shrink: 0; }
</style>
</head>
<body>
<div class="wrap">
  <div class="top"><span class="brand">PickMe live auction</span><span class="status" id="status">Waiting</span></div>
  <h1 id="ask">Waiting for a group chat...</h1>
  <p class="sub" id="sub">Text the PickMe group something like "dinner tuesday, 6 of us".</p>
  <div class="rows" id="rows"></div>
  <p class="foot" id="foot"></p>
</div>
<script>
let key = "";
try { key = new URLSearchParams(location.search).get("key") || localStorage.getItem("pickme_key") || ""; if (key) localStorage.setItem("pickme_key", key); } catch (e) {}
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const STATUS = { collecting: "Collecting offers", bidding: "Bidding", voting: "Group is voting", booked: "Booked", idle: "No offers" };
let lastVals = {};
async function tick() {
  try {
    const res = await fetch("/api/live", { headers: { "x-dashboard-key": key } });
    if (res.status === 401) { const k = prompt("Dashboard key"); if (k) { key = k; try { localStorage.setItem("pickme_key", k); } catch (_) {} } return; }
    const s = await res.json();
    if (!s) return;
    const st = document.getElementById("status");
    st.textContent = s.status === "bidding" ? "Bidding, round " + s.round : STATUS[s.status] || s.status;
    st.className = "status " + s.status;
    document.getElementById("ask").textContent = '"' + s.ask + '"';
    document.getElementById("sub").textContent = s.party + " people, " + s.dayName + " " + s.occasion + ". " + s.bids.length + " restaurant" + (s.bids.length === 1 ? "" : "s") + " competing, " + s.raises + " raise" + (s.raises === 1 ? "" : "s") + " so far.";
    const top = Math.max(30, ...s.bids.map(b => b.value + 4));
    const best = Math.max(...s.bids.map(b => b.value));
    const votes = s.votes || {};
    const tally = (n) => Object.values(votes).filter(v => v === n).length;
    const sorted = [...s.bids].sort((a, b) => b.value - a.value);
    document.getElementById("rows").innerHTML = sorted.length ? sorted.map(b => {
      const bumped = lastVals[b.n] !== undefined && lastVals[b.n] < b.value;
      const cls = "row" + (s.winner === b.n ? " win" : b.value === best && s.status !== "collecting" ? " lead" : "") + (bumped ? " bump" : "");
      return '<div class="' + cls + '"><div class="head"><span class="name">#' + b.n + " " + esc(b.name) + '<small>' + esc(b.time) + '</small></span>' +
        '<span class="deal">' + b.discount + '% off, ' + b.points + 'x points</span></div>' +
        '<div class="bar"><div class="fill" style="width:' + Math.round(b.value / top * 100) + '%"></div><div class="start" style="left:' + Math.round((b.startDiscount + 2 * (b.startPoints - 1)) / top * 100) + '%"></div></div>' +
        '<div class="why"><span class="tag ' + b.last + '">' + (s.winner === b.n ? "won" : b.last) + '</span>' + (b.slow ? '<span class="tag slow">slow night</span>' : '') +
        '<span>' + esc(b.reason || "+ " + b.perk) + '</span>' + (tally(b.n) ? '<span class="votes">' + tally(b.n) + ' vote' + (tally(b.n) === 1 ? "" : "s") + '</span>' : '') + '</div></div>';
    }).join("") : '<p class="empty">Restaurants are checking their open tables on Bilt...</p>';
    s.bids.forEach(b => lastVals[b.n] = b.value);
    document.getElementById("foot").innerHTML = '<span><i class="sw-bar"></i>Bar length is the deal&#39;s total value to the group: the discount plus about 2% for every extra 1x of Bilt points.</span><span><i class="sw-mark"></i>The white mark is where each restaurant started.</span>';
  } catch (e) {}
}
tick(); setInterval(tick, 1000);
</script>
</body>
</html>`;
