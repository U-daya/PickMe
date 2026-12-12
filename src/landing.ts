// Public page at "/": what PickMe is, how it makes money, with live numbers. Same look as the dashboard.
import { PRICING } from "./results.js";
import { howCss, howHtml, howModule } from "./howit.js";

export const landingHtml = /* html */ `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PickMe: restaurants compete for your group chat</title>
<meta name="description" content="Ask your group chat for plans. Meatpacking restaurants send competing deals from real Bilt availability and outbid each other. Vote with a number and it's booked.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&family=Unbounded:wght@600;700;800&display=swap" rel="stylesheet">
<style>
  :root { --ink: #22172F; --ink-2: #5B5B66; --mist: #F2F2F7; --card: #FFFFFF; --line: #E5E5EA; --blue: #0A84FF; --gold: #F4B400; --sage: #2E8B6A; --grey-bubble: #E9E9EB;  --display: "Unbounded", "Sora", system-ui, sans-serif; }
  ::selection { background: var(--gold); color: var(--ink); }
  html { scrollbar-color: #C7C7CC var(--mist); }
  :focus-visible { outline: 3px solid var(--blue); outline-offset: 3px; border-radius: 6px; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--mist); color: var(--ink); font-family: "Sora", system-ui, sans-serif; line-height: 1.5; }
  h1, h2, .brand, .display { font-family: var(--display); }
  a { color: var(--blue); }
  .wrap { max-width: 1100px; margin: 0 auto; padding: 0 28px; }
  nav { display: flex; justify-content: space-between; align-items: center; padding: 26px 0; gap: 16px; }
  nav { flex-wrap: wrap; }
  nav .r { display: flex; flex-wrap: wrap; gap: 6px 18px; font-weight: 500; white-space: nowrap; }
  nav .r a { color: var(--ink); text-decoration: none; }
  .brand { font-weight: 800; font-size: 19px; letter-spacing: -0.01em; }
  .hero { padding: 28px 0 76px; }
  .hero-body { display: grid; grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr); gap: 56px; align-items: start; }
  @media (max-width: 880px) { .hero-body { grid-template-columns: 1fr; gap: 36px; } }
  h1 { font-size: clamp(34px, 5.2vw, 68px); line-height: 1.02; letter-spacing: -0.03em; font-weight: 800; margin: 0 0 36px; max-width: 16ch; text-wrap: balance; }
  .lede { font-size: 20px; color: var(--ink-2); max-width: 36ch; margin: 0 0 26px; }
  .cta { display: inline-block; background: var(--ink); color: white; text-decoration: none; font-weight: 700; padding: 13px 20px; border-radius: 12px; margin: 0 10px 10px 0; }
  .cta:hover { background: #3A2D4A; } .cta.quiet:hover { background: var(--card); }
  .cta.quiet { background: transparent; color: var(--ink); border: 1px solid var(--line); }
  .phone { background: var(--card); border: 1px solid var(--line); border-radius: 34px; padding: 26px 22px 30px; display: flex; flex-direction: column; gap: 9px; width: 100%; min-height: 520px; }
  .phone .who { text-align: center; font-size: 13px; color: var(--ink-2); margin-bottom: 6px; }
  .b { max-width: 82%; padding: 10px 14px; border-radius: 18px; font-size: 16px; line-height: 1.38; opacity: 0; }
  .b.me { align-self: flex-end; background: #0A6CDB; color: white; border-bottom-right-radius: 5px; }
  .b.them { align-self: flex-start; background: var(--grey-bubble); border-bottom-left-radius: 5px; }
  .b.win { align-self: center; background: var(--gold); font-weight: 700; text-align: center; }
  .b small { display: block; opacity: .75; font-size: 12px; }
  @media (prefers-reduced-motion: no-preference) { .b { animation: pop .4s ease-out forwards; } }
  @media (prefers-reduced-motion: reduce) { .b { opacity: 1; } }
  @keyframes pop { from { opacity: 0; transform: translateY(6px) scale(.97) } to { opacity: 1; transform: none } }
  section:not(.how3d) { padding: 60px 0; border-top: 1px solid var(--line); }
  h2 { font-size: clamp(24px, 2.8vw, 32px); letter-spacing: -0.02em; margin: 0 0 12px; line-height: 1.15; font-weight: 700; }
  .intro { color: var(--ink-2); max-width: 60ch; margin: 0 0 28px; font-size: 18px; }
  .steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 26px; list-style: none; padding: 0; margin: 0; counter-reset: s; }
  @media (max-width: 880px) { .steps { grid-template-columns: 1fr 1fr; } }
  @media (max-width: 560px) { .steps { grid-template-columns: 1fr; } }
  .steps li { counter-increment: s; border-top: 2px solid var(--ink); padding-top: 14px; }
  .steps h3::before { content: counter(s) ". "; color: var(--blue); }
  .steps h3, .grid h3 { margin: 0 0 6px; font-size: 20px; letter-spacing: -0.02em; }
  .steps p, .grid p { margin: 0; color: var(--ink-2); }
  .grid { display: grid; grid-template-columns: 1fr 1fr; column-gap: 48px; }
  @media (max-width: 880px) { .grid { grid-template-columns: 1fr; } }
  .grid > div { border-top: 1px solid var(--line); padding: 20px 0 22px; }
  .grid > div p { max-width: 48ch; }
  .grid > div:nth-child(2) { order: -1; grid-column: 1 / -1; border-top: 2px solid var(--ink); padding: 26px 0 30px; }
  .grid > div:nth-child(2) h3 { font-family: var(--display); font-size: clamp(22px, 2.6vw, 28px); letter-spacing: -0.02em; margin-bottom: 10px; }
  .grid > div:nth-child(2) p { font-size: 19px; max-width: 58ch; }
  .grid code { background: var(--mist); border-radius: 8px; padding: 1px 6px; font-family: inherit; font-weight: 500; }
  .plans { width: 100%; max-width: 820px; border-collapse: collapse; background: var(--card); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; font-size: 16px; }
  .plans th, .plans td { text-align: left; padding: 13px 18px; border-bottom: 1px solid var(--line); vertical-align: top; }
  .plans tr:last-child td { border-bottom: 0; }
  .plans thead th { font-size: 15px; font-weight: 700; background: var(--mist); }
  .plans th[scope=row] { font-weight: 500; color: var(--ink); width: 50%; }
  .plans td { width: 25%; }
  .plans .price td { font-family: var(--display); font-size: 22px; font-weight: 700; letter-spacing: -0.01em; }
  .plans .price td span { font-size: 15px; font-weight: 500; color: var(--ink-2); letter-spacing: 0; }
  .plans .no { color: var(--ink-2); }
  .muted { color: var(--ink-2); }
  .faq { display: grid; grid-template-columns: 1fr 1fr; gap: 26px 40px; }
  @media (max-width: 880px) { .faq { grid-template-columns: 1fr; } }
  .faq h3 { margin: 0 0 6px; font-size: 19px; }
  .faq p { margin: 0; color: var(--ink-2); }
  .live { font-size: 17px; color: var(--ink-2); margin: 22px 0 0; }
  .live strong { color: var(--ink); font-weight: 700; font-variant-numeric: tabular-nums; }
${howCss}
  footer { padding: 30px 0 50px; color: var(--ink-2); font-size: 15px; border-top: 1px solid var(--line); }
</style>
</head>
<body>
<div class="wrap">
  <nav><span class="brand">PickMe</span><span class="r"><a href="#how">How it works</a><a href="#pricing">For restaurants</a><a href="/dashboard">Dashboard</a></span></nav>

  <div class="hero">
    <h1>Restaurants compete for your group chat.</h1>
    <div class="hero-body">
    <div>
      <p class="lede">Text "dinner tuesday, 6 of us" in your iMessage group. Meatpacking restaurants check their real open tables on Bilt, then outbid each other with discounts and Bilt points. Vote with a number. It's booked.</p>
      <a class="cta" href="/dashboard">See the restaurant side</a><a class="cta quiet" href="/live">Watch a live auction</a>
      <p class="live" id="live"></p>
    </div>
    <div class="phone" aria-label="Example group chat">
      <div class="who">Dinner crew</div>
      <div class="b me" style="animation-delay:.2s">pickme I'm vegetarian, under $40</div>
      <div class="b me" style="animation-delay:.9s">dinner tuesday, 6 of us?</div>
      <div class="b them" style="animation-delay:1.7s"><small>PickMe</small>#1 Serafina Meatpacking<br>7:30 PM for 6, 20% off + free tiramisu<br>Good for your group: vegetarian options</div>
      <div class="b them" style="animation-delay:2.5s"><small>PickMe</small>#2 Catch NY<br>9:30 PM for 6, 15% off + a free sushi platter, 3x Bilt points</div>
      <div class="b them" style="animation-delay:3.3s"><small>PickMe</small>#2 Catch NY raised: 17% off, 5x Bilt points (was 15%, 3x points)</div>
      <div class="b them" style="animation-delay:4.1s"><small>PickMe</small>#1 Serafina Meatpacking raised: 25% off (was 20%)</div>
      <div class="b me" style="animation-delay:4.9s">1!!</div>
      <div class="b win" style="animation-delay:5.6s">Booked: Serafina, Tue 7:30 PM, 6 people. 25% off.</div>
    </div>
    </div>
  </div>

  </div>
${howHtml}
  <div class="wrap">

  <section>
    <h2>What's inside</h2>
    <p class="intro">Built on the Bilt Member MCP for real availability and booking, Sendblue for iMessage, Whop for restaurant memberships, String to read restaurant menus, and Netlify to run it all.</p>
    <div class="grid">
      <div><h3>Group preferences</h3><p>Each friend says it once: <code>pickme I'm vegan, no sushi, under $50</code>. Every offer after that is matched to the whole group.</p></div>
      <div><h3>Discounts or points</h3><p>Restaurants can bid with money off, Bilt points multipliers, or both. Points usually cost a restaurant less, so agents use them first.</p></div>
      <div><h3>Slow-night mode</h3><p>Owners mark their slow nights. Agents bid hardest there and hold back on busy nights, so discounts only go where tables would be empty.</p></div>
      <div><h3>Day-of follow-through</h3><p>A reminder with the address on the day. "running late" and "we're 5" go straight to the restaurant. The next day, a 1 to 5 rating.</p></div>
      <div><h3>Live auction</h3><p>Restaurants watch bids happen in real time, with each agent's reasoning, on their dashboard and a big-screen view.</p></div>
      <div><h3>Beyond dinner</h3><p>Drinks and brunch work the same way. Group workouts find classes on Bilt with room for everyone.</p></div>
    </div>
  </section>

  <section id="pricing">
    <h2>For restaurants: pay only when it works</h2>
    <p class="intro">Diners never pay. Restaurants fill tables on their slow nights and only pay when their agent wins a group. Every fee is a seat that would have been empty.</p>
    <table class="plans">
      <thead><tr><th scope="col"><span class="muted">Plan</span></th><th scope="col">${PRICING.starter.name}</th><th scope="col">${PRICING.pro.name}, on Whop</th></tr></thead>
      <tbody>
        <tr class="price"><th scope="row">Price</th><td>Free</td><td>$${PRICING.pro.monthly}<span>/month</span></td></tr>
        <tr><th scope="row">Per diner when you win</th><td>$${PRICING.starter.perDiner}</td><td>$${PRICING.pro.perDiner}</td></tr>
        <tr><th scope="row">Your agent bids with discounts</th><td>Yes</td><td>Yes</td></tr>
        <tr><th scope="row">Real Bilt availability, no double booking</th><td>Yes</td><td>Yes</td></tr>
        <tr><th scope="row">Nightly group limits</th><td>Yes</td><td>Yes</td></tr>
        <tr><th scope="row">Bid with Bilt points as well as discounts</th><td class="no">No</td><td>Yes</td></tr>
        <tr><th scope="row">Slow-night mode</th><td class="no">No</td><td>Yes</td></tr>
        <tr><th scope="row">Agent learns your menu from your website</th><td class="no">No</td><td>Yes</td></tr>
        <tr><th scope="row">Results: seats filled, revenue, ratings</th><td class="no">No</td><td>Yes</td></tr>
      </tbody>
    </table>
    <p class="muted" style="margin-top:18px">A group of 6 on a Tuesday is about $450 at a Meatpacking restaurant. On Pro, PickMe's fee for that table is $6.</p>
  </section>

  <section>
    <h2>Questions people ask</h2>
    <div class="faq">
      <div><h3>Won't restaurants just race to the bottom?</h3><p>No. Each owner sets the most their agent can offer, and agents only bid hard on the owner's slow nights. An agent can never go past its limits, even if the AI asks to.</p></div>
      <div><h3>Why would a restaurant pay?</h3><p>An empty table on a Tuesday earns nothing. A group of six at 20% off still brings in hundreds of dollars, plus a new crew who might come back.</p></div>
      <div><h3>Is the availability real?</h3><p>Yes. Every offer comes from the restaurant's actual open tables through the Bilt Member MCP, and bookings go through Bilt.</p></div>
      <div><h3>Where does Bilt fit?</h3><p>Bilt has the members, the payments and the reservations. PickMe gives Bilt's restaurants a way to compete for groups inside the chats where plans actually get made.</p></div>
    </div>
  </section>

  <footer>Built by Udaya Raja at EEG/Hack @ Bilt, December 2026.</footer>
</div>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js"></script>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script>
<script type="module">${howModule}</script>
<script>
fetch("/public/stats").then(r => r.json()).then(s => {
  if (!s || (!s.offers && !s.wins)) return;
  document.getElementById("live").innerHTML = "<strong>" + s.offers + "</strong> " + (s.offers === 1 ? "offer" : "offers") + " sent and <strong>" + s.wins + "</strong> " + (s.wins === 1 ? "group" : "groups") + " booked so far.";
}).catch(() => {});
</script>
</body>
</html>`;
