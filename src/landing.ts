// Public page at "/": the golden ticket, tonight's live board, how it works, and pricing for places.
// Built to make a visitor feel their group chat is missing out. No real places or names: everything shown
// is a made-up example and labeled that way.
import { PRICING } from "./results.js";
import { fontCss, fontPreload, dockCss, dockHtml, dockScript } from "./ui.js";
import { homeModule } from "./home3d.js";

const ROWS: [string, string, string, string, string, "gone" | "hot" | "open", string, number?][] = [
  ["SABLE", "DINNER", "7:30", "25% OFF + DESSERT", "6", "gone", "CLAIMED BY JESS'S CREW"],
  ["RHYTHM RIDE", "SPIN", "9:00", "5X BILT POINTS", "4", "hot", "2 GROUPS BIDDING"],
  ["HOLLIS BAR", "DRINKS", "10:00", "FIRST ROUND FREE", "8", "open", "OPEN · 14:32 LEFT", 872],
  ["LITTLE SAINT", "BRUNCH", "11:30", "FREE MIMOSAS", "5", "gone", "CLAIMED BY THE ROOMMATES"],
  ["NONNA VEE", "DINNER", "9:30", "RENT CREDIT", "6", "hot", "3 GROUPS BIDDING"],
  ["HUDSON BARRE", "BARRE", "8:00", "FREE SMOOTHIES", "4", "gone", "CLAIMED BY BIRTHDAY GIRLS"],
  ["NIGHTJAR", "DRINKS", "9:00", "3X BILT POINTS", "6", "open", "OPEN · 06:10 LEFT", 370],
  ["MARROW ROOM", "DINNER", "8:30", "CHEF'S TABLE", "4", "gone", "CLAIMED BY OFFICE FRIENDS"],
];
const NAME_TILES = 12;
const tiles = (n: string) => `<span class="flap">${n.padEnd(NAME_TILES, " ").split("").map((c) => `<s>${c === " " ? "&nbsp;" : c}</s>`).join("")}</span>`;
const boardRows = ROWS.map(([n, plan, time, bid, grp, cls, st, left]) =>
  `<div class="row" data-plan="${plan}"${left ? ` data-left="${left}"` : ""}><span class="place">${tiles(n)}</span><span class="cat">${plan}</span><span class="time">${time}</span><span class="bid">${bid}</span><span class="grp">${grp}</span><span class="st ${cls}">${st}</span></div>`).join("");

export const landingHtml = /* html */ `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>PickMe: places fight over your group chat</title>
<meta name="description" content="Text your group chat. Restaurants, bars and studios outbid each other for your plans on Bilt. Vote with one reply and you're in.">
<meta name="theme-color" content="#E5432C">
${fontPreload}
<style>
${fontCss}
  :root { --red: #E5432C; --red-2: #C7341F; --ink: #0B0B0C; --paper: #F5F1E8; --muted: #9A958C; --line: #2A2A2D; --gold: #FFC21A; --blue: #0A84FF; --bubble: #E9E9EB; --hot: #FF453A; --open: #32D74B; }
  * { box-sizing: border-box; }
  html { scrollbar-color: #3A3A3E var(--ink); }
  body { margin: 0; background: var(--ink); color: var(--paper); font-family: "Inter Tight", system-ui, sans-serif; line-height: 1.45; -webkit-font-smoothing: antialiased; }
  ::selection { background: var(--gold); color: var(--ink); }
  a { color: inherit; }
  :focus-visible { outline: 3px solid var(--blue); outline-offset: 3px; border-radius: 4px; }
  .anton { font-family: "Anton", Impact, sans-serif; font-weight: 400; text-transform: uppercase; letter-spacing: .005em; }

  /* ---------- Hero: the golden ticket ---------- */
  .hero { position: relative; height: 100vh; min-height: 640px; background: var(--red); color: #fff; overflow: hidden; }
  .hero nav { position: absolute; top: 36px; left: 48px; right: 48px; display: flex; justify-content: space-between; align-items: center; z-index: 5; }
  .hero nav .brand { font-family: "Anton", sans-serif; font-size: 28px; letter-spacing: .02em; text-decoration: none; }
  .live-tag { display: inline-flex; align-items: center; gap: 10px; font-weight: 700; font-size: 15px; letter-spacing: .08em; text-transform: uppercase; }
  .live-tag i { width: 9px; height: 9px; border-radius: 50%; background: #fff; }
  @media (prefers-reduced-motion: no-preference) { .live-tag i { animation: pulse 1.6s ease-out infinite; } }
  @keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(255,255,255,.7); } 100% { box-shadow: 0 0 0 10px rgba(255,255,255,0); } }
  .bigword { position: absolute; left: 50%; top: 46%; transform: translate(-50%, -50%); margin: 0; font-family: "Anton", sans-serif; font-weight: 400; font-size: clamp(120px, 21vw, 320px); line-height: .86; text-transform: uppercase; color: var(--red-2); text-align: center; white-space: nowrap; z-index: 0; }
  #hero-gl { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1; }
  .ticket-flat { display: none; position: absolute; left: 58%; top: 46%; transform: translate(-50%, -50%) rotate(-12deg); width: min(560px, 60vw); aspect-ratio: 3.4 / 1.9; border-radius: 18px; background: #D49A22; color: #2A1702; z-index: 1; padding: 4% 5%; box-shadow: 0 30px 60px -30px rgba(60,10,0,.6); }
  html:not(.gl) .ticket-flat { display: block; }
  .ticket-flat small { font: 400 clamp(12px, 1.3vw, 18px) "Anton", sans-serif; letter-spacing: .04em; }
  .ticket-flat b { display: block; font: 400 clamp(44px, 7vw, 96px)/1 "Anton", sans-serif; margin-top: 4%; }
  .ticket-flat span { font-weight: 700; font-size: clamp(13px, 1.4vw, 20px); }

  /* iMessage thread, real iOS proportions */
  .thread { position: absolute; left: 48px; bottom: 120px; width: 360px; display: flex; flex-direction: column; gap: 3px; z-index: 3; font-size: 17px; line-height: 1.28; letter-spacing: -0.01em; font-weight: 500; }
  .who { font-size: 12px; color: rgba(255,255,255,.8); margin: 0 0 3px 14px; }
  .bub { position: relative; max-width: 78%; width: fit-content; padding: 8px 13px; border-radius: 18px; }
  .in { background: var(--bubble); color: #000; align-self: flex-start; }
  .out { background: var(--blue); color: #fff; align-self: flex-end; }
  .in.tail::before { content: ""; position: absolute; left: -6px; bottom: 0; width: 18px; height: 18px; background: var(--bubble); border-bottom-right-radius: 14px; }
  .in.tail::after { content: ""; position: absolute; left: -10px; bottom: 0; width: 10px; height: 20px; background: var(--tail-bg, var(--red)); border-bottom-right-radius: 10px; }
  .out.tail::before { content: ""; position: absolute; right: -6px; bottom: 0; width: 18px; height: 18px; background: var(--blue); border-bottom-left-radius: 14px; }
  .out.tail::after { content: ""; position: absolute; right: -10px; bottom: 0; width: 10px; height: 20px; background: var(--tail-bg, var(--red)); border-bottom-left-radius: 10px; }
  .gap { height: 8px; }
  .delivered { align-self: flex-end; font-size: 11px; color: rgba(255,255,255,.85); margin-top: 2px; }
  @media (prefers-reduced-motion: no-preference) {
    .thread > * { opacity: 0; transform: translateY(8px) scale(.98); }
    .ready .thread > * { animation: msg .38s cubic-bezier(.2,.8,.2,1) forwards; }
    .ready .thread > :nth-child(1), .ready .thread > :nth-child(2) { animation-delay: .5s; }
    .ready .thread > :nth-child(3), .ready .thread > :nth-child(4), .ready .thread > :nth-child(5) { animation-delay: 1.5s; }
    .ready .thread > :nth-child(6) { animation-delay: 2.4s; }
    .ready .thread > :nth-child(7), .ready .thread > :nth-child(8), .ready .thread > :nth-child(9) { animation-delay: 3.3s; }
  }
  @keyframes msg { to { opacity: 1; transform: none; } }

  /* ---------- Tonight's board ---------- */
  .board-sec { padding: 96px 56px 120px; max-width: 1400px; margin: 0 auto; }
  .board-sec h2 { font-family: "Anton", sans-serif; font-weight: 400; text-transform: uppercase; font-size: clamp(56px, 7.6vw, 112px); line-height: .9; margin: 0 0 18px; }
  .board-sec h2 span { color: var(--gold); }
  .board-sec .sub { font-size: 21px; color: #B9B4AA; max-width: 46ch; margin: 0 0 34px; }
  .board { position: relative; border-top: 1px solid var(--line); font-family: "DM Mono", ui-monospace, monospace; font-size: 18px; }
  .example { position: absolute; right: 0; top: -30px; font-size: 12px; letter-spacing: .12em; color: var(--muted); border: 1px solid var(--line); border-radius: 99px; padding: 3px 10px; }
  .row { display: grid; grid-template-columns: minmax(250px, 1.55fr) .6fr .5fr 1.25fr .4fr 1.4fr; align-items: center; gap: 16px; padding: 8px 0; border-bottom: 1px solid var(--line); }
  .row.h { font-size: 12px; color: #77736B; letter-spacing: .12em; padding: 10px 0; }
  .flap { display: inline-flex; gap: 3px; }
  .flap s { text-decoration: none; display: inline-grid; place-items: center; width: 19px; height: 28px; background: #19191B; border-radius: 3px; color: var(--gold); position: relative; font-weight: 500; font-size: 16px; }
  .flap s::after { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: var(--ink); }
  .flap s.flip { animation: flip .1s ease-in; }
  @keyframes flip { 0% { transform: rotateX(0); } 50% { transform: rotateX(90deg); } 100% { transform: rotateX(0); } }
  .cat { font-size: 13px; letter-spacing: .1em; color: var(--muted); }
  .st { font-size: 14px; letter-spacing: .06em; }
  .st.gone { color: #77736B; text-decoration: line-through; } .st.hot { color: var(--hot); } .st.open { color: var(--open); }
  .bump { animation: bump .5s ease-out; }
  @keyframes bump { 0% { color: #fff; } 100% { } }

  /* ---------- How it works: the ticket flips once per step ---------- */
  .how { position: relative; background: var(--red); color: #fff; }
  .how-stage { position: relative; }
  #how-gl, .how-note, .progress { display: none; }
  .how .copy { max-width: 1100px; margin: 0 auto; padding: 96px 56px; }
  .how h2 { font-family: "Anton", sans-serif; font-weight: 400; text-transform: uppercase; font-size: clamp(48px, 6vw, 88px); line-height: .92; margin: 0 0 28px; }
  .steps-txt { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 26px; }
  .st-h { font-size: 22px; font-weight: 800; letter-spacing: -0.01em; margin: 0 0 8px; }
  .st-p { margin: 0; font-size: 17px; color: rgba(255,255,255,.88); }
  .how .step-n { font-family: "Anton", sans-serif; font-weight: 400; color: var(--ink); margin-right: 6px; }
  .how.live .how-stage { height: 100vh; min-height: 640px; overflow: hidden; }
  .how.live #how-gl { display: block; position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1; }
  .how.live .copy { position: absolute; left: max(48px, calc(50vw - 640px)); top: 50%; transform: translateY(-50%); width: min(380px, 32vw); padding: 0; z-index: 2; }
  .how.live .steps-txt { display: block; position: relative; min-height: 220px; }
  .how.live .step { position: absolute; inset: 0 0 auto 0; opacity: 0; transform: translateY(10px); transition: opacity .14s ease-in, transform .2s ease-in; pointer-events: none; }
  .how.live .step.on { opacity: 1; transform: none; pointer-events: auto; transition: opacity .32s ease-out .16s, transform .5s cubic-bezier(.2,.8,.2,1) .16s; }
  .how .step.final { display: none; } .how.live .step.final { display: block; }
  .how.live .progress { display: flex; gap: 6px; margin-top: 18px; }
  .progress i { width: 26px; height: 4px; border-radius: 99px; background: rgba(255,255,255,.3); }
  .progress i.on { background: #fff; }
  .how.live .how-note { display: block; position: absolute; left: 50%; bottom: 120px; transform: translateX(-25%); z-index: 3; --tail-bg: var(--red); transition: opacity .3s; }
  .how-note .bub { font-size: 17px; font-weight: 500; opacity: 0; transform: translateY(6px); transition: opacity .25s ease-out, transform .35s cubic-bezier(.2,.8,.2,1); }
  .how-note.shown .bub { opacity: 1; transform: none; }
  .how-note .who { margin-left: 14px; }

  /* ---------- For places: pricing and questions ---------- */
  .places { max-width: 1100px; margin: 0 auto; padding: 110px 56px 150px; }
  .places h2 { font-family: "Anton", sans-serif; font-weight: 400; text-transform: uppercase; font-size: clamp(48px, 6vw, 88px); line-height: .92; margin: 0 0 14px; }
  .places h2 span { color: var(--gold); }
  .places .intro { font-size: 19px; color: #B9B4AA; max-width: 60ch; margin: 0 0 34px; }
  .plans { width: 100%; max-width: 860px; border-collapse: collapse; font-size: 16px; border-top: 1px solid var(--line); }
  .plans th, .plans td { text-align: left; padding: 13px 14px 13px 0; border-bottom: 1px solid var(--line); vertical-align: top; }
  .plans thead th { font-family: "Anton", sans-serif; font-weight: 400; font-size: 26px; text-transform: uppercase; letter-spacing: .01em; }
  .plans th[scope=row] { font-weight: 500; color: var(--paper); width: 50%; }
  .plans td { font-family: "DM Mono", monospace; width: 25%; color: var(--paper); }
  .plans .price td { font-size: 22px; color: var(--gold); }
  .plans .no { color: #5F5B54; }
  .note { color: var(--muted); margin: 20px 0 0; font-size: 15px; }
  .faq { display: grid; grid-template-columns: 1fr 1fr; gap: 30px 48px; margin-top: 80px; }
  .faq h3 { font-family: "Anton", sans-serif; font-weight: 400; text-transform: uppercase; font-size: 26px; letter-spacing: .01em; line-height: 1.05; margin: 0 0 8px; }
  .faq p { margin: 0; color: #B9B4AA; }
  footer { border-top: 1px solid var(--line); padding: 28px 56px 120px; display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; color: var(--muted); font-size: 15px; }
  footer nav { display: flex; gap: 22px; }
  footer a { color: var(--paper); text-underline-offset: 4px; }

  @media (max-width: 1080px) { .row { grid-template-columns: minmax(250px, 1.5fr) .6fr .5fr 1.2fr .4fr; } .row > .st { grid-column: 1 / -1; padding-left: 2px; } .row.h > :last-child { display: none; } }
  @media (max-width: 760px) {
    .hero nav { left: 22px; right: 22px; top: 24px; }
    .bigword { top: 30%; font-size: 30vw; }
    .thread { left: 22px; right: 22px; width: auto; bottom: 96px; font-size: 16px; }
    .ticket-flat { left: 50%; top: 30%; width: 84vw; }
    .board-sec, .places { padding-left: 22px; padding-right: 22px; }
    .board { font-size: 15px; }
    .row { grid-template-columns: 1fr; gap: 6px; padding: 12px 0; }
    .row.h { display: none; }
    .row .cat, .row .time, .row .grp { display: none; }
    .row > .st { grid-column: auto; font-size: 13px; }
    .flap s { width: 17px; height: 25px; font-size: 14px; }
    .how .copy { padding: 80px 22px; }
    .how.live .copy { left: 22px; right: 22px; width: auto; top: 64px; transform: none; }
    .how.live .steps-txt { min-height: 140px; }
    .how.live .how-note { left: 22px; right: 22px; bottom: 100px; transform: none; }
    .faq { grid-template-columns: 1fr; }
    footer { padding-left: 22px; padding-right: 22px; }
  }
  @media (prefers-reduced-motion: reduce) { .flap s.flip, .bump { animation: none; } }
${dockCss}
</style>
</head>
<body>

<header class="hero">
  <nav><a class="brand" href="/">PICKME</a><span class="live-tag"><i aria-hidden="true"></i>Live tonight</span></nav>
  <h1 class="bigword">They fight<br>for you.</h1>
  <canvas id="hero-gl" aria-hidden="true"></canvas>
  <div class="ticket-flat" aria-hidden="true"><small>PICKME · RESERVED</small><b>YOU'RE IN.</b><span>Tuesday · Dessert on the house</span></div>
  <div class="thread" aria-label="Example group chat">
    <div class="who">Dinner crew</div>
    <div class="bub out tail">dinner tuesday?</div>
    <div class="gap"></div>
    <div class="who">PickMe</div>
    <div class="bub in">Places are fighting over you.</div>
    <div class="bub in tail">We have a winner. Dessert's on them.</div>
    <div class="gap"></div>
    <div class="bub out tail">LOCK IT IN</div>
    <div class="delivered">Delivered</div>
  </div>
</header>

<main>
  <section class="board-sec" aria-labelledby="board-h">
    <h2 id="board-h">Tonight's plans are being <span>fought over.</span></h2>
    <p class="sub">Restaurants, bars and studios are outbidding each other for groups right now. Your group chat isn't in the room.</p>
    <div class="board" id="board" role="table" aria-label="Example board of tonight's plans">
      <span class="example">EXAMPLE</span>
      <div class="row h" role="row"><span>PLACE</span><span>PLAN</span><span>TIME</span><span>BEST BID</span><span>GROUP</span><span>STATUS</span></div>
      ${boardRows}
    </div>
  </section>

  <section id="how" class="how" aria-labelledby="how-h">
    <div class="how-stage">
      <canvas id="how-gl" aria-hidden="true"></canvas>
      <div class="copy">
        <h2 id="how-h">How it works</h2>
        <div class="steps-txt">
          <div class="step on"><h3 class="st-h"><span class="step-n">1.</span> Ask the group</h3><p class="st-p">"dinner tuesday, 6 of us", "drinks friday for 4", or "spin saturday, 3 of us".</p></div>
          <div class="step"><h3 class="st-h"><span class="step-n">2.</span> Places offer</h3><p class="st-p">Each place's agent checks its real open spots on Bilt and sends its owner's deal, matched to what your group likes.</p></div>
          <div class="step"><h3 class="st-h"><span class="step-n">3.</span> Agents outbid each other</h3><p class="st-p">They see rival offers and raise their discount or Bilt points, round by round, never past the limits each owner set.</p></div>
          <div class="step"><h3 class="st-h"><span class="step-n">4.</span> Vote and go</h3><p class="st-p">Everyone replies with a number. Majority wins, PickMe books it through Bilt, and reminds you on the day.</p></div>
          <div class="step final"><h3 class="st-h">That's it. You're in.</h3><p class="st-p">PickMe is just another contact in the group chat you already have. No app to download.</p></div>
        </div>
        <div class="progress" aria-hidden="true"><i class="on"></i><i></i><i></i><i></i></div>
      </div>
      <div class="how-note" id="how-note" aria-hidden="true"><div class="who">PickMe</div><div class="bub in tail" id="how-note-t">Text your group like normal.</div></div>
    </div>
  </section>

  <section class="places" aria-labelledby="places-h">
    <h2 id="places-h">For places: pay only <span>when you win.</span></h2>
    <p class="intro">Groups never pay. Places fill their slow nights and only pay when their agent wins a group. Every fee is a seat that would have been empty.</p>
    <table class="plans">
      <thead><tr><th scope="col"><span class="note" style="font-family:Inter Tight;font-size:13px;letter-spacing:.1em">PLAN</span></th><th scope="col">${PRICING.starter.name}</th><th scope="col">${PRICING.pro.name}</th></tr></thead>
      <tbody>
        <tr class="price"><th scope="row">Price</th><td>FREE</td><td>$${PRICING.pro.monthly}/MO</td></tr>
        <tr><th scope="row">Per diner when you win</th><td>$${PRICING.starter.perDiner}</td><td>$${PRICING.pro.perDiner}</td></tr>
        <tr><th scope="row">Your agent bids with discounts</th><td>YES</td><td>YES</td></tr>
        <tr><th scope="row">Real Bilt availability, no double booking</th><td>YES</td><td>YES</td></tr>
        <tr><th scope="row">Nightly group limits</th><td>YES</td><td>YES</td></tr>
        <tr><th scope="row">Bid with Bilt points as well as discounts</th><td class="no">NO</td><td>YES</td></tr>
        <tr><th scope="row">Slow-night mode</th><td class="no">NO</td><td>YES</td></tr>
        <tr><th scope="row">Agent learns your menu from your website</th><td class="no">NO</td><td>YES</td></tr>
        <tr><th scope="row">Results: seats filled, revenue, ratings</th><td class="no">NO</td><td>YES</td></tr>
      </tbody>
    </table>
    <p class="note">Pro is billed monthly on Whop.</p>

    <div class="faq">
      <div><h3>Won't places just race to the bottom?</h3><p>No. Each owner sets the most their agent can offer, and agents only bid hard on the owner's slow nights. An agent can never go past its limits, even if the AI asks to.</p></div>
      <div><h3>Why would a place pay?</h3><p>An empty table on a Tuesday earns nothing. A group of six at a discount still brings in real money, plus a new crew who might come back.</p></div>
      <div><h3>Is the availability real?</h3><p>Yes. Every offer comes from the place's actual open spots through the Bilt Member MCP, and bookings go through Bilt.</p></div>
      <div><h3>Where does Bilt fit?</h3><p>Bilt has the members, the payments and the reservations. PickMe gives Bilt's places a way to compete for groups inside the chats where plans actually get made.</p></div>
    </div>
  </section>
</main>

<footer><span>Built at EEG/Hack @ Bilt.</span><nav><a href="/dashboard">For places</a><a href="/live">Watch a live auction</a></nav></footer>

${dockHtml}
<script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js"></script>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"}}</script>
<script type="module">${homeModule}</script>
<script>${dockScript}</script>
</body>
</html>`;
