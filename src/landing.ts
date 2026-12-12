// Public page at "/": what PickMe is, with live numbers. Same look as the dashboard.
export const landingHtml = /* html */ `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PickMe: Bilt restaurants compete for your group chat</title>
<meta name="description" content="Ask your group chat for dinner plans. Meatpacking restaurants send competing deals from real Bilt availability. Reply with a number and it's booked.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,700;12..96,800&display=swap" rel="stylesheet">
<style>
  :root { --ink: #22172F; --ink-2: #5B5068; --mist: #F5F3FA; --card: #FFFFFF; --line: #E4DFEE; --blue: #0A84FF; --gold: #F4B400; --grey-bubble: #E9E6F0; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--mist); color: var(--ink); font-family: "Bricolage Grotesque", system-ui, sans-serif; line-height: 1.5; }
  a { color: var(--blue); }
  .wrap { max-width: 1100px; margin: 0 auto; padding: 0 28px; }
  nav { display: flex; justify-content: space-between; align-items: center; padding: 26px 0; }
  .brand { font-weight: 800; font-size: 20px; letter-spacing: -0.02em; }
  .hero { display: grid; grid-template-columns: 1.1fr 1fr; gap: 48px; align-items: center; padding: 30px 0 70px; }
  @media (max-width: 880px) { .hero { grid-template-columns: 1fr; } }
  h1 { font-size: clamp(42px, 6.5vw, 76px); line-height: .98; letter-spacing: -0.045em; font-weight: 800; margin: 0 0 18px; }
  .lede { font-size: 20px; color: var(--ink-2); max-width: 34ch; margin: 0 0 26px; }
  .cta { display: inline-block; background: var(--ink); color: white; text-decoration: none; font-weight: 700; padding: 13px 20px; border-radius: 14px; margin-right: 10px; }
  .cta.quiet { background: transparent; color: var(--ink); border: 1px solid var(--line); }
  .phone { background: var(--card); border: 1px solid var(--line); border-radius: 34px; padding: 22px 18px; display: flex; flex-direction: column; gap: 8px; max-width: 400px; justify-self: center; width: 100%; }
  .phone .who { text-align: center; font-size: 13px; color: var(--ink-2); margin-bottom: 6px; }
  .b { max-width: 82%; padding: 9px 13px; border-radius: 18px; font-size: 15px; line-height: 1.35; opacity: 0; }
  .b.me { align-self: flex-end; background: var(--blue); color: white; border-bottom-right-radius: 5px; }
  .b.them { align-self: flex-start; background: var(--grey-bubble); border-bottom-left-radius: 5px; }
  .b.win { align-self: center; background: var(--gold); font-weight: 700; text-align: center; }
  .b small { display: block; opacity: .75; font-size: 12px; }
  @media (prefers-reduced-motion: no-preference) { .b { animation: pop .4s ease-out forwards; } }
  @media (prefers-reduced-motion: reduce) { .b { opacity: 1; } }
  @keyframes pop { from { opacity: 0; transform: translateY(6px) scale(.97) } to { opacity: 1; transform: none } }
  section { padding: 56px 0; border-top: 1px solid var(--line); }
  h2 { font-size: 30px; letter-spacing: -0.03em; margin: 0 0 22px; }
  .steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; list-style: none; padding: 0; margin: 0; counter-reset: s; }
  @media (max-width: 880px) { .steps { grid-template-columns: 1fr; } }
  .steps li { counter-increment: s; }
  .steps li::before { content: counter(s); display: inline-grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--ink); color: white; font-weight: 700; margin-bottom: 10px; }
  .steps h3 { margin: 0 0 6px; font-size: 20px; letter-spacing: -0.02em; }
  .steps p { margin: 0; color: var(--ink-2); }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
  @media (max-width: 880px) { .two { grid-template-columns: 1fr; } }
  .two p { color: var(--ink-2); margin: 0 0 10px; max-width: 46ch; }
  .live { font-size: 22px; letter-spacing: -0.02em; margin: 0; }
  .live strong { font-size: 40px; font-weight: 800; letter-spacing: -0.03em; }
  .built { color: var(--ink-2); font-size: 15px; }
  footer { padding: 30px 0 50px; color: var(--ink-2); font-size: 14px; }
</style>
</head>
<body>
<div class="wrap">
  <nav><span class="brand">🙋 PickMe</span><a href="/dashboard">For restaurants</a></nav>

  <div class="hero">
    <div>
      <h1>Restaurants compete for your group chat.</h1>
      <p class="lede">Ask your friends "dinner tuesday?" and Meatpacking restaurants send real deals from open tables on Bilt. Vote with a number. It's booked.</p>
      <a class="cta" href="/dashboard">See the restaurant side</a>
    </div>
    <div class="phone" aria-label="Example group chat">
      <div class="who">Dinner crew</div>
      <div class="b me" style="animation-delay:.2s">dinner tuesday, 6 of us?</div>
      <div class="b them" style="animation-delay:1s"><small>PickMe</small>#1 Serafina Meatpacking<br>7:30 PM for 6<br>20% off + free tiramisu for everyone</div>
      <div class="b them" style="animation-delay:1.8s"><small>PickMe</small>#2 Catch NY<br>Bring your crew for steak and sushi.<br>9:30 PM for 6, 15% off + a free sushi platter</div>
      <div class="b me" style="animation-delay:2.6s">2!!</div>
      <div class="b win" style="animation-delay:3.3s">Booked: Catch NY, Tue 9:30 PM, 6 people. 3x Bilt points.</div>
    </div>
  </div>

  <section>
    <h2>How it works</h2>
    <ol class="steps">
      <li><h3>Ask the group</h3><p>Text plans in the iMessage group you already have. PickMe is just another contact in the chat.</p></li>
      <li><h3>Restaurants bid</h3><p>Each restaurant's agent checks its real open tables on Bilt and sends the deal its owner set, written in its own voice.</p></li>
      <li><h3>Vote and go</h3><p>Everyone replies with a number. Majority wins, and PickMe books it through Bilt with points included.</p></li>
    </ol>
  </section>

  <section class="two">
    <div>
      <h2>For groups</h2>
      <p>No more 40-message threads about where to eat. Better deals than walking in, and Bilt points on top.</p>
      <p class="live" id="live"></p>
    </div>
    <div>
      <h2>For restaurants</h2>
      <p>Fill slow nights with groups of six or more. You only bid on tables that would be empty anyway, you cap how many groups per night, and you pay a flat monthly membership on Whop instead of a cut of the bill.</p>
      <p><a href="/dashboard">Open the restaurant dashboard</a></p>
    </div>
  </section>

  <footer>
    <p class="built">Built at EEG/Hack @ Bilt, December 2026, on the Bilt Member MCP, Sendblue iMessage, Whop, String and Netlify.</p>
  </footer>
</div>
<script>
fetch("/public/stats").then(r => r.json()).then(s => {
  if (!s || (!s.offers && !s.wins)) return;
  document.getElementById("live").innerHTML = "<strong>" + s.offers + "</strong> offers sent and <strong>" + s.wins + "</strong> groups booked so far.";
}).catch(() => {});
</script>
</body>
</html>`;
