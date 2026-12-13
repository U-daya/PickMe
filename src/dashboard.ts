// Restaurant control center. One HTML page, no build step.
// Owners (Sign in with Whop) see their own place: status and money up top, rules on the left,
// the live auction, why they lost and who's coming in the middle, and their agent's reasoning on the right.
// Admins (dashboard key or admin Whop email) also get a Market view of every place.
// This page lives inside a template string, so the browser script avoids backticks and backslashes.
import { fontCss, fontPreload, dockCss, dockHtml, dockScript, logoHtml } from "./ui.js";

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
  .bar { display: flex; align-items: center; gap: 18px; padding: 0 20px; height: 56px; border-bottom: 1px solid var(--line); flex-wrap: nowrap; }
  .bar > * { flex-shrink: 0; }
  .bar .where { flex-shrink: 1; overflow: hidden; }
  #backBtn { display: none !important; }
  .live[hidden] { display: none; }
  .brand { font-family: "Anton", sans-serif; font-size: 21px; letter-spacing: .02em; margin: 0; font-weight: 400; display: flex; align-items: flex-end; gap: 1px; line-height: 1; }
  .brand .paddle { height: 25px; width: auto; margin-bottom: -1px; }
  .where { display: flex; align-items: baseline; gap: 10px; min-width: 0; }
  .where b { color: var(--muted); font-family: "Anton", sans-serif; font-weight: 400; font-size: 21px; text-transform: uppercase; letter-spacing: .01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 22vw; }
  .where span { color: var(--muted); font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  @media (max-width: 1500px) { .where span { display: none; } }
  .back { appearance: none; border: 1px solid var(--line); background: none; border-radius: 8px; padding: 5px 10px; cursor: pointer; font-weight: 700; font-size: 13px; }
  .live { display: inline-flex; align-items: center; gap: 7px; font-weight: 700; font-size: 13px; color: var(--muted); }
  .live i { width: 8px; height: 8px; border-radius: 50%; background: #3A3A3E; }
  .live.on { color: var(--paper); } .live.on i { background: var(--red); }
  .bar .right { margin-left: auto; display: flex; gap: 0; align-items: center; height: 100%; font-size: 13px; color: var(--muted); flex-wrap: wrap; }
  .bar .right > * { display: flex; align-items: center; height: 28px; padding: 0 16px; border-left: 1px solid var(--line); }
  .bar .right > *:first-child { border-left: 0; }
  .bar .right > [hidden], .bar .right > #me:empty { display: none; }
  .bar .right > a, .bar .right > .linkish { font: 500 12px "DM Mono", monospace; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); text-decoration: none; background: none; border-top: 0; border-right: 0; border-bottom: 0; cursor: pointer; }
  .bar .right > a:hover, .bar .right > .linkish:hover { color: var(--paper); }
  .bar .right > #resetBtn { color: var(--red); }
  .bar .right > #resetBtn:hover { color: #FF6A48; }
  #mode::before { content: ""; width: 7px; height: 7px; background: var(--gold); margin-right: 8px; }
  #mode.live::before { background: #34C759; }
  #mode b { margin-left: 6px; }
  .pill { white-space: nowrap; font: 500 11px "DM Mono", monospace; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); }
  .pill b { font-weight: 500; }
  .pill b { color: var(--gold); font-weight: 700; }
  .linkish { appearance: none; border: 0; background: none; font-size: 13px; color: var(--muted); text-decoration: underline; cursor: pointer; padding: 0; }

  @media (prefers-reduced-motion: no-preference) {
    .live.on i { animation: beat 1.4s ease-in-out infinite; }
    .chg { animation: chg 1.6s ease-out; }
    .feed li.new { animation: slide .5s ease-out; }
    .verdict.behind { animation: warn 1.8s ease-in-out infinite; }
  }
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
  .book tr.lead td:first-child::after { content: "best"; margin-left: 8px; font: 700 11px "Inter Tight"; color: var(--ink); background: var(--gold); padding: 1px 6px; border-radius: 2px; vertical-align: middle; }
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

  #net { display: block; width: 100%; height: 520px; border: 1px solid var(--line); border-radius: 10px; background: #0E0E0F; }
  .netwrap { position: relative; }
  .netwrap #net3d { position: absolute; inset: 1px; width: calc(100% - 2px); height: calc(100% - 2px); border-radius: 10px; pointer-events: none; }
  .netwrap.three #net { background: transparent; position: relative; }
  .netwrap.three { background: #080707; border-radius: 10px; }
  /* Live trace */
  .tracebox { border: 1px solid var(--line); border-radius: 10px; padding: 6px 6px 4px; background: #0E0E0F; }
  #traceHead { border-bottom: 1px solid var(--line); }
  .tracewrap { max-height: 440px; overflow-y: auto; }
  svg.trace { display: block; }
  svg.bg { display: block; }
  .bars { display: flex; gap: 18px; align-items: stretch; height: 360px; padding: 18px 16px 8px; }
  .bcol { flex: 1; display: flex; flex-direction: column; align-items: stretch; min-width: 0; }
  .bq { min-height: 38px; margin: 0 0 8px; font-weight: 700; font-size: 13px; line-height: 1.25; color: #C9C4BA; text-align: center; }
  .btrack { position: relative; flex: 1; border-bottom: 1px solid var(--line); }
  .bfill, .bstart { position: absolute; left: 14%; right: 14%; bottom: 0; border-radius: 8px 8px 0 0; }
  .bstart { border: 1px dashed #3A3A3E; border-bottom: 0; }
  .bfill { background: var(--paper); opacity: .85; transition: height .45s cubic-bezier(.2,.8,.2,1), background .3s; }
  .bname { margin-top: 10px; font-size: 14px; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bval { font: 500 14px "DM Mono", monospace; text-align: center; color: var(--muted); min-height: 20px; }
  .bcol.lead .bfill { background: var(--gold); opacity: 1; } .bcol.lead .bq, .bcol.lead .bname, .bcol.lead .bval { color: var(--gold); }
  .bcol.out .bfill { background: #3A3A3E; } .bcol.out .bname, .bcol.out .bval { color: #6E6A62; } .bcol.out .bval { color: var(--red); }
  .bcol.moved .bfill { background: var(--gold); opacity: 1; } .bcol.moved .bq { color: var(--paper); }
  .bctl { display: flex; align-items: center; gap: 14px; padding: 6px 16px 12px; }
  .bctl input { flex: 1; accent-color: var(--gold); }
  .bctl span { color: var(--muted); font-size: 13px; white-space: nowrap; }
  @media (prefers-reduced-motion: reduce) { .bfill { transition: none; } }
  svg.bg .ax { font: 700 12px "Inter Tight", sans-serif; fill: var(--muted); }
  svg.bg .tk { font: 400 11px "DM Mono", monospace; fill: var(--dim); }
  svg.bg .grid { stroke: #1E1E21; } svg.bg .vmark { stroke: #3A3A3E; stroke-dasharray: 3 4; }
  svg.bg .line { fill: none; stroke-width: 2; stroke-linejoin: round; }
  svg.bg .line.lead { stroke: var(--gold); stroke-width: 3.5; } svg.bg .line.riv { stroke: var(--paper); opacity: .7; } svg.bg .line.out { stroke: #6E6A62; }
  svg.bg .dot.lead { fill: var(--gold); } svg.bg .dot.riv { fill: var(--paper); } svg.bg .dot.out { fill: #6E6A62; }
  svg.bg .xo { stroke: var(--red); stroke-width: 2.5; }
  svg.bg .q { font: 600 12px "Inter Tight", sans-serif; fill: #C9C4BA; } svg.bg .q.lead { fill: var(--gold); } svg.bg .q.out { fill: #8A857C; }
  svg.bg .end { font: 800 14px "Inter Tight", sans-serif; fill: var(--paper); } svg.bg .end.lead { fill: var(--gold); } svg.bg .end.out { fill: #6E6A62; }
  svg.bg .end .ed { font: 500 13px "DM Mono", monospace; }
  svg.trace .ln { font: 800 13px "Inter Tight", sans-serif; fill: var(--paper); }
  svg.trace .ln.pm { fill: var(--muted); } svg.trace .ln.lead { fill: var(--gold); } svg.trace .ln.gone { fill: var(--dim); }
  svg.trace .life { stroke: #2E2E31; stroke-width: 1; stroke-dasharray: 3 4; } svg.trace .life.pm { stroke: #3A3A3E; stroke-dasharray: none; }
  svg.trace .ts { font: 400 12px "DM Mono", monospace; fill: var(--dim); }
  svg.trace .msg { stroke-width: 1.5; } svg.trace .head { fill: none; stroke-width: 1.5; stroke-linejoin: round; }
  svg.trace .req { stroke: #9A958C; } svg.trace .open { stroke: #9A958C; } svg.trace .raise { stroke: var(--gold); } svg.trace .book { stroke: var(--gold); stroke-width: 2.5; }
  svg.trace .hit { fill: #9A958C; } svg.trace .hit.raise { fill: var(--gold); stroke: none; }
  svg.trace .lab { font: 500 13px "DM Mono", monospace; fill: var(--paper); stroke: none; }
  svg.trace .lab.raise, svg.trace .lab.book { fill: var(--gold); } svg.trace .lab.pass { fill: var(--red); } svg.trace .lab.hold { fill: #D8D3C9; }
  svg.trace .note { font: 400 12px "Inter Tight", sans-serif; fill: var(--muted); }
  svg.trace .x { stroke: var(--red); stroke-width: 2; fill: none; } svg.trace .holdbox { fill: none; stroke: #D8D3C9; stroke-width: 1.5; }
  svg.trace .mark { stroke: #2A2A2D; stroke-dasharray: 2 3; }
  .tracefoot { display: flex; gap: 22px; flex-wrap: wrap; font-size: 13px; color: var(--muted); margin: 8px 2px 0; } .tracefoot b { font: 500 14px "DM Mono", monospace; color: var(--paper); margin-right: 4px; }
  @media (prefers-reduced-motion: no-preference) { svg.trace .row.new { animation: rowin .5s ease-out; } svg.trace .row.new .msg { stroke-dasharray: 1000; animation: drawl .5s ease-out; } }
  @keyframes rowin { from { opacity: 0; } to { opacity: 1; } }
  @keyframes drawl { from { stroke-dashoffset: 1000; } to { stroke-dashoffset: 0; } }
  /* The pull */
  .arena { position: relative; height: 340px; margin: 4px 0 6px; }
  .ring { position: absolute; left: 12%; right: 12%; top: 14%; bottom: 14%; border: 1px dashed var(--line); border-radius: 50%; }
  .place { position: absolute; transform: translate(-50%, -50%); background: var(--soft); border: 1px solid var(--line); border-radius: 12px; padding: 9px 14px; min-width: 150px; text-align: center; transition: border-color .3s, background .3s, opacity .3s; }
  .place .nm { display: block; font-weight: 800; font-size: 14px; white-space: nowrap; }
  .place .deal2 { display: block; font: 500 20px "DM Mono", monospace; margin: 2px 0; }
  .place small { display: block; color: var(--muted); font-size: 12px; white-space: nowrap; }
  .place.me { border-color: var(--gold); } .place.me .nm, .place.me .deal2 { color: var(--gold); }
  .place.lead { background: #222225; border-width: 2px; }
  .place.out { opacity: .4; }
  .group { position: absolute; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; gap: 4px; transition: left 1.4s cubic-bezier(.2,.8,.2,1), top 1.4s cubic-bezier(.2,.8,.2,1); z-index: 2; }
  .group .dots { display: grid; grid-template-columns: repeat(4, 12px); gap: 5px; justify-content: center; }
  .group .dots i { width: 12px; height: 12px; border-radius: 50%; background: var(--paper); }
  .group small { font-size: 12px; font-weight: 700; color: var(--paper); }
  .group.booked .dots i { background: var(--gold); }
  @media (prefers-reduced-motion: no-preference) {
    .group .dots i { animation: jig 2.4s ease-in-out infinite; animation-delay: var(--d); }
    .place.bump { animation: bump 1s ease-out; }
  }
  @media (prefers-reduced-motion: reduce) { .group { transition: none; } }
  @keyframes jig { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(1px, -2px); } }
  @media (max-width: 700px) { .arena { height: 300px; } .place { min-width: 0; padding: 6px 8px; } .place .deal2 { font-size: 15px; } }
  /* Race */
  .racehead { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; margin: 0 0 10px; font-size: 13px; color: var(--muted); }
  .racehead b { font-size: 16px; color: var(--paper); }
  .timer { font-family: "DM Mono", monospace; color: var(--paper); margin-left: 6px; }
  .lane { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: 14px; align-items: center; padding: 7px 0; }
  .ln .nm { font-weight: 800; font-size: 15px; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ln small { display: block; color: var(--muted); font-size: 12px; }
  .best { font-style: normal; font-size: 11px; font-weight: 800; background: var(--gold); color: var(--ink); padding: 1px 6px; border-radius: 2px; vertical-align: 2px; }
  .trk { position: relative; height: 40px; background: var(--soft); border-radius: 8px; }
  .fill { height: 100%; min-width: 96px; background: #3A3A3E; border-radius: 8px; display: flex; align-items: center; justify-content: flex-end; padding-right: 12px; transition: width 1s cubic-bezier(.2,.8,.2,1), background .3s; }
  .lbl { font: 500 16px "DM Mono", monospace; white-space: nowrap; }
  .lane.me .fill { background: var(--gold); color: var(--ink); }
  .lane.me .nm { color: var(--gold); }
  .lane.out { opacity: .45; }
  .cap { position: absolute; top: -6px; bottom: -6px; border-left: 2px dashed var(--red); }
  .cap span { position: absolute; bottom: 100%; left: 4px; font-size: 11px; font-weight: 700; color: var(--red); white-space: nowrap; }
  .thinking { display: flex; align-items: center; gap: 8px; font-weight: 700; color: var(--paper); margin: 0 0 10px; }
  .dots { display: inline-flex; gap: 4px; } .dots i { width: 6px; height: 6px; border-radius: 50%; background: var(--gold); }
  @media (prefers-reduced-motion: no-preference) {
    .lane.bump .fill { animation: bump 1s ease-out; }
    .dots i { animation: dot 1.2s ease-in-out infinite; } .dots i:nth-child(2) { animation-delay: .15s; } .dots i:nth-child(3) { animation-delay: .3s; }
    .feed li.new > span { animation: type .9s steps(28, end); }
  }
  @media (prefers-reduced-motion: reduce) { .fill { transition: none; } }
  @keyframes bump { 0% { box-shadow: 0 0 0 0 rgba(255,194,26,.9); } 100% { box-shadow: 0 0 0 10px rgba(255,194,26,0); } }
  @keyframes dot { 0%, 100% { opacity: .25; transform: translateY(0); } 50% { opacity: 1; transform: translateY(-3px); } }
  @keyframes type { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }

  /* Deal as bullets */
  ul.deal { list-style: none; margin: 0; padding: 0; }
  ul.deal li { display: grid; grid-template-columns: 110px 1fr; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--line); font-size: 15px; }
  ul.deal li span { color: var(--muted); font-size: 13px; padding-top: 1px; }
  ul.deal b { font-weight: 800; } ul.deal b.g { color: var(--gold); }
  h2.chg-h { margin-top: 22px; }

  /* Tabs and audit log */
  .tabs { display: flex; gap: 16px; }
  .tabs button { appearance: none; border: 0; background: none; padding: 6px 0; border-radius: 0; font: 500 12px "DM Mono", monospace; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); cursor: pointer; }
  .tabs button:hover { color: var(--paper); }
  .tabs button[aria-selected="true"] { color: var(--paper); box-shadow: inset 0 -2px 0 var(--gold); }
  .audit { padding: 16px 20px 100px; }
  .filters { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin: 0 0 12px; }
  .filters button { appearance: none; border: 0; background: none; border-radius: 0; padding: 6px 2px; margin-right: 14px; font: 500 12px "DM Mono", monospace; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); cursor: pointer; }
  .filters button[aria-pressed="true"] { color: var(--paper); box-shadow: inset 0 -2px 0 var(--gold); }
  .filters input { width: 260px; margin-left: auto; }
  .audit td { white-space: normal; vertical-align: top; }
  .audit td.t { white-space: nowrap; font: 400 13px "DM Mono", monospace; color: var(--muted); }
  .tag { display: inline-flex; align-items: center; gap: 8px; font: 500 11px "DM Mono", monospace; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); white-space: nowrap; }
  .tag::before { content: ""; width: 7px; height: 7px; background: currentColor; flex-shrink: 0; }
  .tag.win { color: var(--gold); }
  .tag.raise { color: var(--gold); }
  .tag.change { color: var(--paper); }
  .tag.request { color: var(--red); }
  /* Judge-facing place view */
  .headact { display: flex; align-items: center; gap: 14px; padding: 10px 20px; border-bottom: 1px solid var(--line); }
  .headact:empty { display: none; }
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
  /* Product feel: saving, reconnecting, first load, how it works */
  .saved { font: 700 12px "Inter Tight", sans-serif; color: var(--gold); text-transform: none; letter-spacing: 0; margin-left: 8px; opacity: 0; transition: opacity .2s; vertical-align: middle; }
  .saved.on { opacity: 1; }
  ul.deal li.chg { animation: chg 1.6s ease-out; }
  .offline { color: var(--red) !important; border-color: var(--red) !important; }
  .boot { color: var(--muted); font-size: 14px; display: flex; align-items: center; gap: 10px; }
  .howto { display: flex; align-items: center; gap: 22px; padding: 10px 20px; border-bottom: 1px solid var(--line); font-size: 13px; color: var(--muted); flex-wrap: wrap; }
  .howto b { color: var(--paper); font-weight: 700; }
  .howto i { font-style: normal; display: inline-grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; background: var(--soft); color: var(--gold); font: 500 11px "DM Mono", monospace; margin-right: 6px; }
  .howto button { margin-left: auto; }
  /* Toast and overlays */
  .toast { position: fixed; bottom: 96px; left: 50%; transform: translateX(-50%); background: var(--paper); color: var(--ink); padding: 9px 16px; border-radius: 4px; font-weight: 700; opacity: 0; transition: opacity .2s; pointer-events: none; z-index: 95; display: flex; align-items: center; gap: 10px; }
  .toast.act { pointer-events: auto; }
  .toast button { appearance: none; border: 0; background: var(--ink); color: var(--paper); border-radius: 2px; padding: 3px 10px; font-weight: 800; font-size: 13px; cursor: pointer; }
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
  /* Demo view switch (admin only): the same night as PickMe, a restaurant owner, or a customer */
  .demo { display: flex; align-items: center; gap: 14px; border: 1px solid var(--line) !important; border-radius: 3px; padding: 0 14px !important; height: 36px !important; margin-right: 16px; background: #111113; }
  .bar .right > .demo + * { border-left: 0; }
  .demo small { color: var(--dim); font: 500 11px "DM Mono", monospace; letter-spacing: .1em; text-transform: uppercase; padding-right: 14px; border-right: 1px solid var(--line); }
  .demo button { appearance: none; border: 0; background: none; border-radius: 0; padding: 6px 0; font: 500 12px "DM Mono", monospace; letter-spacing: .08em; text-transform: uppercase; cursor: pointer; color: var(--muted); }
  .demo button:hover { color: var(--paper); }
  .demo button[aria-pressed="true"] { color: var(--paper); box-shadow: inset 0 -2px 0 var(--gold); }
  /* One tab per group (each golden pass) */
  .gtabs { display: flex; gap: 6px; padding: 10px 20px; border-bottom: 1px solid var(--line); overflow-x: auto; }
  .gtab { appearance: none; flex-shrink: 0; display: inline-flex; align-items: center; gap: 8px; border: 1px solid var(--line); background: none; border-radius: 3px; padding: 6px 14px; font-weight: 800; font-size: 13px; cursor: pointer; color: var(--paper); }
  .gtab small { font-weight: 500; color: var(--muted); }
  .gtab i { width: 8px; height: 8px; border-radius: 50%; background: #3A3A3E; }
  .gtab i.live { background: var(--red); } .gtab i.won { background: var(--gold); }
  .gtab[aria-selected="true"] { background: var(--gold); border-color: var(--gold); color: var(--ink); }
  .gtab[aria-selected="true"] small { color: rgba(11,11,12,.65); }
  .simtag { font: 500 10px "DM Mono", monospace; letter-spacing: .08em; font-style: normal; border: 1px solid currentColor; border-radius: 4px; padding: 1px 4px; opacity: .7; }
  .simctl { display: flex; margin-right: 6px; padding-right: 12px; border-right: 1px solid var(--line); gap: 8px; align-items: center; flex-shrink: 0; }
  .simnote { color: var(--gold); font-weight: 800; font-size: 13px; }
  .cols.focus { grid-template-columns: minmax(0, 1fr); }
  .cols.mk { grid-template-columns: minmax(0, 1fr) 330px; }
  .cols.mk #colL { display: none; position: fixed; top: 124px; left: 20px; width: 400px; max-height: calc(100vh - 220px); overflow-y: auto; z-index: 85; background: var(--ink); border: 1px solid var(--line); border-radius: 6px; box-shadow: 0 30px 80px rgba(0,0,0,.6); }
  body.places-open .cols.mk #colL { display: block; }
  .cols.mk #colL { top: var(--popTop, 124px); }
  .cols.mk { grid-template-columns: minmax(0, 1fr); }
  .cols.mk #colR { display: none; position: fixed; top: var(--popTop, 124px); right: 20px; width: 400px; max-height: calc(100vh - var(--popTop, 124px) - 100px); overflow-y: auto; z-index: 85; background: var(--ink); border: 1px solid var(--line); box-shadow: 0 30px 80px rgba(0,0,0,.6); }
  body.reason-open .cols.mk #colR { display: block; }
  .cols.mk #net { height: 68vh; min-height: 560px; }
  .placesbtn[aria-expanded="true"] { background: var(--paper); color: var(--ink); }
  .cols.two { grid-template-columns: 360px minmax(0, 1fr); }
  .cols.two #colR { display: none; }
  .cols.two #colM { border-right: 0; }
  @media (max-width: 1099px) { .cols.two { grid-template-columns: 1fr; } }
  .cols.focus #colL, .cols.focus #colR { display: none; }
  .cols.focus #colM { border-right: 0; max-width: 1200px; margin: 0 auto; width: 100%; }
  .cols.focus #net { height: 58vh; }
  .simfriends { position: fixed; z-index: 91; left: calc(50% + 254px); bottom: max(25px, calc(env(safe-area-inset-bottom) + 7px)); appearance: none; border: 0; border-radius: 4px; background: var(--gold); color: var(--ink); padding: 11px 14px; font: 500 12px "DM Mono", monospace; letter-spacing: .08em; text-transform: uppercase; cursor: pointer; box-shadow: 0 12px 30px -12px rgba(0,0,0,.55); }
  .simfriends:hover { background: #FFD24D; }
  .simfriends:disabled { opacity: .6; cursor: wait; }
  @media (max-width: 1099px) { .simfriends { left: auto; right: 14px; bottom: 86px; } }
  .cu { position: relative; height: 58vh; min-height: 440px; border: 1px solid var(--line); border-radius: 10px; background: #0E0E0F; overflow: hidden; }
  .cu { background: #080707; }
  .cu #cu3d { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  .cu svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .cu line { stroke-dasharray: 2 7; animation: cuflow 1.4s linear infinite; }
  .cu line.out { animation: none; }
  .cu line.win { stroke-dasharray: none; filter: drop-shadow(0 0 4px rgba(255,194,26,.8)); }
  @keyframes cuflow { to { stroke-dashoffset: -9; } }
  .cu-p i { animation: cupulse 2.2s ease-in-out infinite; }
  .cu-p.win i { animation: cupulsegold 1.6s ease-in-out infinite; }
  .cu-p.out i { animation: none; }
  @keyframes cupulse { 0%, 100% { box-shadow: 0 0 0 4px rgba(217,59,36,.18), 0 0 10px rgba(217,59,36,.5); } 50% { box-shadow: 0 0 0 9px rgba(217,59,36,.08), 0 0 22px rgba(217,59,36,.85); } }
  @keyframes cupulsegold { 0%, 100% { box-shadow: 0 0 0 6px rgba(255,194,26,.2), 0 0 14px rgba(255,194,26,.6); } 50% { box-shadow: 0 0 0 12px rgba(255,194,26,.06), 0 0 30px rgba(255,194,26,.95); } }
  .cu-pass { animation: cuhover 5s ease-in-out infinite; }
  @keyframes cuhover { 0%, 100% { transform: translate(-50%, -50%) rotate(-4deg) translateY(0); } 50% { transform: translate(-50%, -54%) rotate(-2.5deg) translateY(0); } }
  @media (prefers-reduced-motion: reduce) { .cu line, .cu-p i, .cu-pass { animation: none; } }
  .cu line { stroke: rgba(245,241,232,.35); stroke-width: 1.5; vector-effect: non-scaling-stroke; transition: stroke .4s; }
  .cu line.lead { stroke: var(--paper); }
  .cu line.win { stroke: var(--gold); stroke-width: 3; }
  .cu line.out { stroke: #2A2A2D; stroke-dasharray: 4 6; }
  .cu-head { position: absolute; top: 12px; left: 14px; right: 14px; display: flex; justify-content: space-between; font: 700 12px "Inter Tight", sans-serif; color: var(--muted); z-index: 4; }
  .cu-pass { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%) rotate(-4deg); width: 230px; padding: 16px 18px; border-radius: 12px; background: linear-gradient(135deg, #F2C14E, #C8961E); color: #2A1C05; box-shadow: 0 24px 60px rgba(0,0,0,.6), 0 0 40px rgba(255,194,26,.18); z-index: 2; }
  .cu-pass small { font: 700 10px "DM Mono", monospace; letter-spacing: .12em; opacity: .8; }
  .cu-pass b { display: block; font: 400 34px/1 Anton, sans-serif; margin: 6px 0 4px; }
  .cu-pass span { font-weight: 700; font-size: 13px; }
  .cu-pass em { display: block; margin-top: 8px; font: 700 11px "DM Mono", monospace; font-style: normal; letter-spacing: .06em; }
  .cu-p { position: absolute; z-index: 3; transform: translate(0, -50%); display: grid; grid-template-columns: 14px auto; column-gap: 12px; align-items: center; white-space: nowrap; }
  .cu-p i { grid-column: 1; grid-row: 1 / span 3; width: 14px; height: 14px; border-radius: 50%; background: var(--red); margin-left: -7px; box-shadow: 0 0 0 4px rgba(217,59,36,.18); }
  .cu-p b, .cu-p span, .cu-p em { grid-column: 2; }
  .cu-p b { font-weight: 800; font-size: 16px; color: var(--paper); }
  .cu-p span { font: 600 14px "DM Mono", monospace; color: var(--paper); }
  .cu-p em { font: 700 11px "DM Mono", monospace; font-style: normal; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
  .cu-p.l { transform: translate(-100%, -50%); grid-template-columns: auto 14px; text-align: right; }
  .cu-p.l i { grid-column: 2; margin-left: 0; margin-right: -7px; }
  .cu-p.l b, .cu-p.l span, .cu-p.l em { grid-column: 1; }
  .cu-p.lead em { color: var(--paper); }
  .cu-p.win i { background: var(--gold); box-shadow: 0 0 0 6px rgba(255,194,26,.2); }
  .cu-p.win b, .cu-p.win span, .cu-p.win em { color: var(--gold); }
  .cu-p.out { opacity: .45; }
  .cu-p.hit i { animation: cuhit .9s ease-out; }
  @keyframes cuhit { 0% { transform: scale(2); } 100% { transform: scale(1); } }
  .gtitle { display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap; margin-bottom: 12px; }
  .gtitle b { font-family: "Anton", sans-serif; font-weight: 400; font-size: 34px; line-height: 1; }
  .gtitle span { color: var(--muted); font-size: 15px; }
  /* Customer view: the group chat on a phone, and the golden ticket */
  .cust { background: var(--red); min-height: calc(100vh - 56px); display: grid; grid-template-columns: 380px minmax(0, 1fr); gap: 56px; align-items: center; padding: 28px 64px 110px; }
  .cv-phone { width: 360px; height: 720px; border-radius: 54px; background: var(--ink); padding: 12px; box-shadow: 0 40px 70px -40px rgba(0,0,0,.7); }
  .cv-screen { background: #fff; border-radius: 44px; height: 100%; overflow: hidden; display: flex; flex-direction: column; }
  .cv-top { padding: 34px 16px 10px; text-align: center; border-bottom: 1px solid #E5E5EA; color: #000; font-weight: 700; font-size: 14px; background: #F7F7F8; }
  .cv-top small { display: block; color: #8E8E93; font-weight: 500; font-size: 11px; margin-top: 2px; }
  .cv-thread .cv-img { align-self: flex-start; max-width: 78%; border-radius: 18px; display: block; }
  .cv-top .cv-live { display: inline-block; margin-left: 6px; padding: 1px 6px; border-radius: 4px; background: var(--red); color: #fff; font-size: 10px; letter-spacing: .06em; vertical-align: 1px; }
  .cust .cv-pair { display: flex; align-items: center; gap: 10px; color: var(--paper); font-weight: 700; font-size: 14px; }
  .cust .cv-pair input { width: 92px; padding: 9px 12px; border-radius: 10px; border: 0; font: 700 16px "DM Mono", monospace; letter-spacing: .2em; text-align: center; background: var(--paper); color: var(--ink, #0B0B0C); }
  .cust .cv-pair .btn.ghost { color: var(--paper); border-color: rgba(245,241,232,.6); }
  .cv-thread { flex: 1; overflow-y: auto; padding: 10px 12px 18px; display: flex; flex-direction: column; gap: 3px; }
  .cv-thread .cv-b { max-width: 80%; padding: 7px 12px; border-radius: 18px; font-size: 14px; line-height: 1.3; white-space: pre-line; }
  .cv-thread .cv-out { align-self: flex-end; background: #0A84FF; color: #fff; }
  .cv-thread .cv-in { align-self: flex-start; background: #E9E9EB; color: #000; }
  .cv-thread .cv-who { font-size: 11px; color: #8E8E93; margin: 8px 0 1px 12px; }
  .cv-thread .cv-gap { height: 6px; }
  .cv-thread .cv-card { align-self: flex-start; width: 220px; border-radius: 16px; background: var(--ink); color: var(--paper); padding: 12px 14px; }
  .cv-thread .cv-card small { display: block; font: 500 11px "DM Mono", monospace; color: var(--gold); letter-spacing: .06em; }
  .cv-thread .cv-card b { display: block; font-family: "Anton", sans-serif; font-weight: 400; font-size: 19px; line-height: 1.05; margin: 4px 0 6px; text-transform: uppercase; }
  .cv-thread .cv-card span { font-size: 13px; color: #D8D3C9; }
  .cv-thread .cv-card.cv-fin div { display: flex; justify-content: space-between; font-size: 13px; padding: 3px 0; border-top: 1px solid #2A2A2D; }
  .cv-thread .cv-card.cv-fin div.top { color: var(--gold); font-weight: 800; }
  .cv-thread .cv-card.cv-tk { background: #D9A53A; color: #2A1702; }
  .cv-thread .cv-card.cv-tk small { color: #2A1702; }
  .cv-thread .cv-note { align-self: center; font-size: 11px; color: #8E8E93; margin: 6px 0; }
  .cv-tkt { position: relative; width: min(680px, 100%); aspect-ratio: 1.75; border-radius: 28px; padding: 42px 50px; color: #2A1702; transform: rotate(-4deg);
    background: linear-gradient(135deg, #F2C452 0%, #D49A22 55%, #B07A12 100%); box-shadow: 0 50px 80px -40px rgba(60,10,0,.75); }
  .cv-tkt::before, .cv-tkt::after { content: ""; position: absolute; top: 50%; width: 76px; height: 76px; margin-top: -38px; border-radius: 50%; background: var(--red); }
  .cv-tkt::before { left: -38px; } .cv-tkt::after { right: -38px; }
  .cv-tkt .cv-tkl { width: 66%; display: flex; flex-direction: column; height: 100%; }
  .cv-tkt small { font-family: "Anton", sans-serif; font-size: 22px; letter-spacing: .02em; }
  .cv-tkt h3 { font-family: "Anton", sans-serif; font-weight: 400; font-size: clamp(56px, 7vw, 104px); line-height: .95; margin: 18px 0 auto; }
  .cv-tkt p { margin: 0; font-weight: 800; font-size: 22px; }
  .cv-tkt .cv-tkr { position: absolute; top: 30px; bottom: 30px; left: 70%; border-left: 4px dashed rgba(42,23,2,.45); padding-left: 34px; display: flex; flex-direction: column; justify-content: center; }
  .cv-tkt .cv-tkr b { font-family: "Anton", sans-serif; font-weight: 400; font-size: 64px; line-height: 1; }
  .cv-tkt .cv-tkr span { font-weight: 800; font-size: 18px; }
  .cust .cv-side { display: flex; flex-direction: column; align-items: center; gap: 30px; }
  .cust .cv-cap { color: var(--paper); font-weight: 700; font-size: 16px; opacity: .9; }
  .cv-thread .cv-card.cv-tk span { color: #2A1702; font-weight: 700; }

  /* ---- Sharper pass: more space, smaller and tighter type, crisp 1px lines, square corners, less on screen ---- */
  .bar, .gtabs, .strip, .ownerbar, #howto { flex-shrink: 0; }
  body { font-size: 14px; }
  .bar { gap: 22px; }
  .cell { padding: 12px 24px; gap: 5px; }
  .cell .n { font-size: 20px; }
  .cell small { font-size: 11px; }
  .gtabs { gap: 0; padding: 0 20px; height: 46px; align-items: stretch; }
  .gtab { border: 0; border-right: 1px solid var(--line); border-radius: 0; padding: 0 18px; font-size: 12px; font-weight: 700; gap: 10px; }
  .gtab:first-child { border-left: 1px solid var(--line); }
  .gtab small { font: 500 10px "DM Mono", monospace; letter-spacing: .06em; text-transform: uppercase; }
  .gtab i { width: 6px; height: 6px; border-radius: 0; }
  .gtab[aria-selected="true"] { background: none; color: var(--gold); box-shadow: inset 0 -2px 0 var(--gold); }
  .gtab[aria-selected="true"] small { color: var(--muted); }
  .col { padding: 26px 30px 120px; }
  .cols { grid-template-columns: 400px minmax(0, 1fr) 340px; }
  .cols.two { grid-template-columns: 420px minmax(0, 1fr); }
  h2.big { font-size: 22px; letter-spacing: .02em; margin: 0 0 20px; }
  h2:not(.big) { font: 500 11px "DM Mono", monospace; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); margin-bottom: 12px; }
  .sec + .sec { margin-top: 34px; }
  .feed li { padding: 12px 0; font-size: 13px; line-height: 1.45; grid-template-columns: 54px 1fr; gap: 10px; }
  .feed time { font-size: 11px; }
  .feed .why em { font-size: 12px; }
  .feed .win { border-radius: 0; padding: 1px 6px; }
  ul.deal li { padding: 11px 0; font-size: 14px; grid-template-columns: 116px 1fr; }
  ul.deal li span { font-size: 12px; }
  .rule { padding: 13px 0; min-height: 54px; gap: 16px; }
  .rule > span { font-size: 13px; font-weight: 600; }
  .rule > span small { font-size: 11px; font-weight: 400; margin-top: 2px; }
  .ctl b { font-size: 15px; min-width: 40px; }
  .pm { width: 24px; height: 24px; border-radius: 0; }
  .ctl2 .to { margin: 0 4px; }
  .day { border-radius: 0; height: 30px; font-size: 11px; }
  .days { gap: 3px; }
  .seg { border-radius: 0; } .seg button { font-size: 12px; }
  .btn, .btn.small { border-radius: 0; font-size: 12px; letter-spacing: .01em; }
  input[type=text], input[type=search] { border-radius: 0; font-size: 13px; padding: 8px 10px; }
  #net, .tracebox, .tracewrap { border-radius: 0; }
  .place { border-radius: 0; }
  .verdict { font-size: 16px; } .verdict small { font-size: 13px; margin-top: 4px; }
  .audit { padding: 30px 32px 120px; }
  .audit table td { font-size: 13px; padding: 11px 10px; }
  .audit td.t { font-size: 11px; }
  .audit th { font: 500 10px "DM Mono", monospace; letter-spacing: .08em; text-transform: uppercase; }
  .toast { border-radius: 0; }
</style>
</head>
<body class="app">
<header class="bar">
  <h1 class="brand" aria-label="PickMe">${logoHtml}</h1>
  <button class="back" type="button" id="backBtn" hidden>Market</button>
  <div class="where" id="where"></div>
  <div class="tabs" role="tablist"><button type="button" role="tab" data-page="main" aria-selected="true">Dashboard</button><button type="button" role="tab" data-page="audit" aria-selected="false">Audit log</button></div>
  <span class="live" id="liveDot" hidden><i></i><span id="liveTxt">Live auction</span></span>
  <div class="right">
    <div class="demo admin-only" id="demo" hidden><small>Demo view</small><button type="button" data-role="pickme" aria-pressed="true">PickMe</button><button type="button" data-role="owner" aria-pressed="false">Restaurant owner</button><button type="button" data-role="customer" aria-pressed="false">Customer</button></div>
    <span class="pill" id="mode">Loading</span>
    <a href="/">Home</a>
    <span id="me"></span>
    <button class="linkish admin-only" type="button" id="resetBtn" hidden>Reset demo</button>
  </div>
</header>
<div class="headact" id="headAct"></div>
<div class="howto" id="howto" hidden><span><i>1</i><b>Set your deal</b> and your max</span><span><i>2</i>Friends ask <b>@PickMe</b> in their group chat</span><span><i>3</i>Your agent <b>bids for you</b>, never past your max</span><span><i>4</i>The group <b>books on Bilt</b></span><button class="linkish" type="button" id="howtoX">Got it</button></div>
<div class="strip" id="strip"></div>
<nav class="gtabs" id="gtabs" hidden aria-label="Groups"></nav>
<section class="cust" id="cust" hidden aria-label="Customer view"></section>
<section class="audit" id="audit" hidden></section>
<div class="cols" id="cols">
  <section class="col" id="colL"></section>
  <section class="col" id="colM"><p class="boot"><span class="dots"><i></i><i></i><i></i></span>Loading your dashboard</p></section>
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
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"}}</script>
<script type="module">import * as THREE from "three"; window.THREE = THREE; window.dispatchEvent(new Event("three-ready"));</script>
<button type="button" class="simfriends admin-only" id="pairFriends" hidden>Simulate friends</button>

<script>
const DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const CALM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let state = { merchants: [], events: [], me: null, bookingMode: "dry" };
let admin = false, view = "place", selectedId = null, query = "";
let market = null, live = null, mine = null;
let prevBids = {}, seenFeed = null, lastWins = null, rulesSig = "";
let key = "";
try { key = new URLSearchParams(location.search).get("key") || localStorage.getItem("pickme_key") || ""; if (key) localStorage.setItem("pickme_key", key); } catch (e) {}

async function api(path, opts = {}) {
  const res = await fetch(path, { ...opts, headers: { "Content-Type": "application/json", "x-dashboard-key": key, ...(opts.headers || {}) } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || ("Request failed (" + res.status + ")"));
  return body;
}
const $ = (id) => document.getElementById(id);
function popTop() { const g = $("gtabs"); if (g && !g.hidden) document.documentElement.style.setProperty("--popTop", Math.round(g.getBoundingClientRect().bottom + 8) + "px"); }
function syncPop() { const r = $("reasonBtn"), p = $("placesBtn"); if (r) r.setAttribute("aria-expanded", document.body.classList.contains("reason-open")); if (p) p.setAttribute("aria-expanded", document.body.classList.contains("places-open")); }
let toastTimer = 0;
function toast(t, action) {
  const el = $("toast"); el.innerHTML = esc(t) + (action ? ' <button type="button" id="toastAct">' + esc(action.label) + '</button>' : "");
  el.classList.add("show"); el.classList.toggle("act", !!action);
  if (action) $("toastAct").onclick = () => { el.classList.remove("show"); action.run(); };
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), action ? 5000 : 2200);
}
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }
const money = (n) => "$" + Math.round(n || 0).toLocaleString("en-US");
const plural = (n, a, b) => n + " " + (n === 1 ? a : b);
const hhmm = (at) => new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).replace(" AM", "a").replace(" PM", "p");
function online(ok) {
  const el = $("mode"); if (!el) return;
  if (!ok) { el.classList.add("offline"); el.textContent = "Reconnecting..."; }
  else if (el.classList.contains("offline")) { el.classList.remove("offline"); toast("Back online"); }
}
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
  if (!admin || (view !== "market" && mine && mine.live && mine.live.in)) return mine && mine.live;
  if (view === "market" || !live || !live.bids) return live;
  const m = cur(); if (!m) return live;
  return { ...live, in: live.bids.some(b => b.name === m.name), bids: live.bids.map(b => ({ ...b, me: b.name === m.name })) };
};
function leader(A) {
  if (!A || !A.bids || !A.bids.length) return null;
  if (A.winner) return A.bids.find(b => b.n === A.winner) || null;
  return [...A.bids].filter(b => b.last !== "passed").sort((a, b) => b.value - a.value)[0] || null;
}
const STATUS = { collecting: "Collecting offers", bidding: "Bidding", voting: "Group is voting", booked: "Booked", idle: "Stopped" };

// The live auction as "the pull": places sit around the group of friends, and the group drifts toward
// the best deal as agents raise. Elements are kept between polls so the movement glides.
let raceA = null;
const fmtDeal = (b) => (b.discount ? b.discount + "%" : "") + (b.discount && b.points ? " + " : "") + (b.points ? b.points + "x" : "");
function elapsed(A) {
  if (!A || !A.startedAt) return "";
  const end = A.endedAt && A.status !== "bidding" && A.status !== "collecting" ? new Date(A.endedAt).getTime() : Date.now();
  const s = Math.max(0, Math.round((end - new Date(A.startedAt).getTime()) / 1000));
  return s > 5999 ? "" : Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function renderRace(box, A, mineView) {
  raceA = A;
  if (!A || !A.bids || !A.bids.length) {
    const msg = A && A.status && !admin && A.in === false ? "A group is asking, but your place wasn't a fit this time." : "No group is asking right now. When one does, watch the group get pulled toward the best deal.";
    box.dataset.id = ""; setHtml(box, '<div class="racehead"><b>Right now</b></div><p class="empty">' + msg + '</p>');
    return;
  }
  // The pull: places sit around the group; the group of friends drifts toward the best deal
  if (box.dataset.id !== A.id) {
    delete box.dataset.h;
    box.innerHTML = '<div class="racehead"><b id="raceTitle"></b><span><span id="raceStatus"></span> <span class="timer" id="raceTimer"></span></span></div>' +
      (admin && A.ask ? '<p class="ask">"' + esc(A.ask) + '"</p>' : "") +
      '<div class="arena" id="arena"><div class="ring"></div><div class="group" id="group" style="left:50%;top:50%"><div class="dots" id="gdots"></div><small id="glabel"></small></div></div><div id="raceVerdict"></div>';
    box.dataset.id = A.id;
  }
  const m = cur(), r = m && mineView ? m.rules : null;
  const me = A.bids.find(b => b.me);
  const lead = leader(A);
  $("raceTitle").textContent = "Group of " + A.party + (A.dayName ? ", " + A.dayName : "");
  $("raceStatus").textContent = (STATUS[A.status] || A.status) + (A.raises ? ", " + plural(A.raises, "raise", "raises") : "");
  $("raceTimer").textContent = elapsed(A);
  const arena = $("arena"), bids = [...A.bids].sort((a, b) => a.n - b.n), n = bids.length;
  // Places around an oval, first one top left
  const pos = {};
  bids.forEach((b, i) => { const a = (-135 + i * 360 / n) * Math.PI / 180; pos[b.n] = { x: 50 + 38 * Math.cos(a), y: 50 + 36 * Math.sin(a) }; });
  bids.forEach(b => {
    let el = document.getElementById("pl-" + b.n);
    if (!el) { el = document.createElement("div"); el.id = "pl-" + b.n; el.className = "place"; el.innerHTML = '<span class="nm"></span><b class="deal2"></b><small></small>'; arena.appendChild(el); }
    el.style.left = pos[b.n].x + "%"; el.style.top = pos[b.n].y + "%";
    const isLead = lead && b.n === lead.n;
    el.classList.toggle("me", !!b.me); el.classList.toggle("lead", !!isLead); el.classList.toggle("out", !isLead && b.last === "passed");
    el.querySelector(".nm").innerHTML = esc(b.me && !admin ? "You" : b.name) + (isLead ? ' <em class="best">' + (A.status === "booked" ? "won" : "best") + '</em>' : "");
    el.querySelector(".deal2").textContent = fmtDeal(b);
    const maxTxt = b.me && r ? "max " + [r.maxDiscountPct ?? r.discountPct].map(x => x + "%")[0] + " + " + (r.maxPointsMultiplier ?? r.pointsMultiplier) + "x" : "";
    el.querySelector("small").textContent = isLead && A.status === "booked" ? "the group picked this" : b.last === "passed" ? "dropped out" : b.last === "raised" ? "just raised" + (maxTxt ? ", " + maxTxt : "") : b.last === "held" ? "holding" + (maxTxt ? ", " + maxTxt : "") : maxTxt || "opened";
    if (el.dataset.v && +el.dataset.v !== b.value && !CALM) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
    el.dataset.v = b.value;
  });
  // Where the group sits: pulled toward each place by how good its deal is, hardest toward the best.
  // Booked: it lands next to the winner.
  let gx = 50, gy = 50;
  const live = bids.filter(b => b.last !== "passed");
  if (A.status === "booked" && lead) { gx = 50 + (pos[lead.n].x - 50) * 0.62; gy = 50 + (pos[lead.n].y - 50) * 0.62; }
  else if (live.length) {
    const lo = Math.min(...live.map(b => b.value));
    let sw = 0, sx = 0, sy = 0;
    live.forEach(b => { const w = Math.pow(b.value - lo + 1, 3); sw += w; sx += w * pos[b.n].x; sy += w * pos[b.n].y; });
    const top = Math.max(...live.map(b => b.value)), spread = top - lo;
    const k = Math.min(0.62, 0.3 + spread * 0.06); // a clear leader pulls harder
    gx = 50 + (sx / sw - 50) * k; gy = 50 + (sy / sw - 50) * k;
  }
  const g = $("group"); g.style.left = gx + "%"; g.style.top = gy + "%";
  g.classList.toggle("booked", A.status === "booked");
  const party = Math.min(12, Math.max(2, A.party || 4));
  if ($("gdots").childElementCount !== party) $("gdots").innerHTML = Array.from({ length: party }, (_, i) => '<i style="--d:' + (i * 0.17).toFixed(2) + 's"></i>').join("");
  $("glabel").textContent = A.status === "booked" ? "booked" : "the group";
  // One plain line: who's ahead and what your agent can still do
  let v = "";
  if (mineView && me) {
    const ahead = lead && me.n === lead.n;
    const roomD = r ? Math.max(0, (r.maxDiscountPct ?? r.discountPct) - me.discount) : 0, roomP = r ? Math.max(0, (r.maxPointsMultiplier ?? r.pointsMultiplier) - me.points) : 0;
    const room = roomD || roomP ? "Your agent can still go to " + [roomD ? (me.discount + roomD) + "%" : "", roomP ? (me.points + roomP) + "x" : ""].filter(Boolean).join(" and ") + "." : "Your agent is at your max.";
    const rival = lead && !ahead ? lead.name : "";
    if (A.status === "booked") v = ahead ? '<p class="verdict ahead">The group picked you.</p>' : '<p class="verdict behind">The group picked ' + esc(rival) + '.</p>';
    else if (A.status === "voting") v = '<p class="verdict ' + (ahead ? "ahead" : "behind") + '">' + (ahead ? "You have the best deal. The group is voting." : esc(rival) + " has the best deal. The group is voting.") + '</p>';
    else v = ahead ? '<p class="verdict ahead">The group is leaning your way.<small>' + room + '</small></p>'
      : '<p class="verdict behind">The group is leaning to ' + esc(rival) + ': ' + fmtDeal(lead) + ' vs your ' + fmtDeal(me) + '.<small>' + (me.last === "passed" ? "Your agent dropped out." : room) + '</small></p>';
  } else if (lead) v = '<p class="verdict ahead">' + (A.status === "booked" ? "The group picked " + esc(lead.name) + "." : "The group is leaning to " + esc(lead.name) + ".") + '</p>';
  setHtml($("raceVerdict"), v);
}
setInterval(() => { const t = $("raceTimer"); if (t && raceA) t.textContent = elapsed(raceA); }, 1000);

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

// While the bidding is on: "Your agent is deciding" with moving dots
function thinkingHtml(A, mineView) {
  const on = A && A.bids && A.bids.length && (A.status === "bidding" || A.status === "collecting");
  if (!on || (mineView && !A.bids.some(b => b.me))) return "";
  return '<p class="thinking">' + (mineView ? "Your agent is deciding" : "Agents are deciding") + '<span class="dots"><i></i><i></i><i></i></span></p>';
}
// The agent's reasoning, newest first. New lines type in.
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

// If the log has nothing for this place (it was cleared, or older lines rolled off), show what the live state knows
function ownFeed(events, A) {
  if (events.some(e => e.type === "agent" || e.type === "offer" || e.type === "win") || !A || !A.bids) return events;
  const at = A.endedAt || A.startedAt, out = [];
  A.bids.filter(b => b.me).forEach(b => {
    const d = (b.discount || 0) + "% and " + (b.points || 0) + "x points";
    if (A.status === "booked" && A.winner === b.n) out.push({ at, type: "win", text: b.name + " won " + (A.dayName || "") + " " + (b.time || "") + " for " + A.party });
    if (b.last && b.last !== "opened") out.push({ at, type: "agent", text: b.name + "'s agent " + (b.last === "raised" ? "raised to" : b.last === "passed" ? "passed at" : "held at") + " " + d + ": " + (b.reason || "its owner's limits") });
    out.push({ at: A.startedAt, type: "offer", text: b.name + ": " + (b.startDiscount || 0) + "% off + " + (b.startPoints || 0) + "x, " + (b.time || "") });
  });
  return out;
}

/* ---------- Place view (owner) ---------- */
function stepper(k, v, unit, gold) { return '<div class="ctl"><button class="pm" type="button" data-step="' + k + '" data-d="-1" aria-label="Lower">&minus;</button><b class="' + (gold ? "g" : "") + '">' + v + unit + '</b><button class="pm" type="button" data-step="' + k + '" data-d="1" aria-label="Raise">+</button></div>'; }
function days(group, on, enabled) { return '<div class="days ' + (group === "slowNights" ? "slow" : "") + '" data-group="' + group + '">' + DAYS.map(d => '<button type="button" class="day" data-day="' + d + '" aria-pressed="' + on.includes(d) + '"' + (enabled && !enabled.includes(d) ? " disabled" : "") + ' aria-label="' + d + '">' + d.charAt(0) + '</button>').join("") + '</div>'; }
function dealBullets(m) {
  const r = m.rules, studio = m.kind === "studio";
  const maxD = r.maxDiscountPct ?? r.discountPct, maxP = r.maxPointsMultiplier ?? r.pointsMultiplier;
  const slow = (r.slowNights || []).filter(d => r.days.includes(d));
  return '<ul class="deal">' +
    '<li data-k="who"><span>Who</span><b>Groups of ' + r.minParty + ' or more</b></li>' +
    '<li data-k="open"><span>Opens with</span><b>' + (studio ? "" : r.discountPct + '% off + ') + r.pointsMultiplier + 'x Bilt points</b></li>' +
    '<li data-k="max"><span>Can go up to</span><b class="g">' + (studio ? "" : maxD + '% off + ') + maxP + 'x</b></li>' +
    '<li data-k="slow"><span>Tries hardest</span>' + (slow.length ? '<b class="g">' + slow.join(", ") + '</b>' : "<b>No slow nights set</b>") + '</li>' +
    '<li data-k="perk"><span>Perk</span><b>' + esc(r.perk) + '</b></li></ul>';
}
function rulesHtml(m) {
  const r = m.rules, studio = m.kind === "studio";
  return '<h2 class="big">Your deal <span class="saved" id="saveState"></span></h2>' + dealBullets(m) +
    '<h2 class="chg-h">Change it</h2>' +
    (studio ? "" : '<div class="rule"><span>Discount<small>start, then max</small></span><div class="ctl2">' + stepper("discountPct", r.discountPct, "%") + '<span class="to">to</span>' + stepper("maxDiscountPct", r.maxDiscountPct ?? r.discountPct, "%", true) + '</div></div>') +
    '<div class="rule"><span>Bilt points<small>start, then max</small></span><div class="ctl2">' + stepper("pointsMultiplier", r.pointsMultiplier, "x") + '<span class="to">to</span>' + stepper("maxPointsMultiplier", r.maxPointsMultiplier ?? r.pointsMultiplier, "x", true) + '</div></div>' +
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
    (paid ? '<span class="paid">Paid on Whop</span>' : '<button class="btn red" type="button" data-act="join">' + (m.active ? "Subscribe on Whop" : "Turn on with Whop") + '</button>');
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
  if (!$("raceBox")) $("colM").innerHTML = '<h2 class="big">What your agent is thinking</h2><div class="race" id="raceBox"></div><div class="sec" id="feedBox"></div>';
  renderRace($("raceBox"), L(), true);
  setHtml($("feedBox"), thinkingHtml(L(), true) + feedHtml(ownFeed(mine ? mine.events || [] : [], L()), "Every move and why"));

  // No money column in the owner view; just say when the place wins a group
  const row = (mine ? mine.rows : []).find(x => x.id === m.id) || { wins: 0 };
  setHtml($("colR"), "");
  if (lastWins != null && row.wins > lastWins) toast("You won a group");
  lastWins = row.wins;
}

/* ---------- The deal sphere (admin market view) ----------
   Restaurants are separate lights on a slowly turning sphere; they are never linked to each other.
   Each group asking for plans is "your golden pass": a thick 3D card with rounded corners. The places bidding
   for a group connect to its pass: a stronger offer is a brighter, thicker line, a raise sends a pulse up the line and
   out to the rivals, a drop-out's line fades, and the winner's line turns gold. The live group sits at the
   core; earlier groups stay around it, dimmer. All from the live auction and the event log. */
const NET = { nodes: [], byName: {}, areas: [], key: "", raf: 0, t: 0, w: 0, h: 0, hubs: {}, pulses: [] };
function seeded(seed) { let x = 0; for (let i = 0; i < seed.length; i++) x = (x * 31 + seed.charCodeAt(i)) | 0; return () => { x = (x * 1103515245 + 12345) | 0; return ((x >>> 0) % 100000) / 100000; }; }
function netBuild() {
  // Every place has a fixed spot on the sphere (from a hash of its id), so places never jump when the set shown changes
  const allKey = state.merchants.length + ":" + (state.merchants[0] ? state.merchants[0].id : "");
  if (NET.allKey !== allKey) {
    const golden = Math.PI * (3 - Math.sqrt(5)), N = state.merchants.length;
    NET.spot = {};
    state.merchants.map(m => [m, seeded(m.id + "pos")()]).sort((a, b) => a[1] - b[1]).forEach(([m], i) => {
      const y = 1 - (i + 0.5) / N * 2, r = Math.sqrt(1 - y * y), th = golden * i, d = 0.95 + seeded(m.id)() * 0.06;
      NET.spot[m.id] = { x: Math.cos(th) * r * d, y: y * d, z: Math.sin(th) * r * d };
    });
    NET.allKey = allKey;
  }
  // Show 360 places, but always every place that is in a group (live, earlier tonight, or in the log),
  // so each group's golden pass has its places to connect to
  const inGroup = new Set();
  groups().forEach(a => (a.bids || []).forEach(b => inGroup.add(b.name)));
  if (live && live.bids) live.bids.forEach(b => inGroup.add(b.name));
  const offers = state.events.filter(e => e.type === "offer" || e.type === "win");
  if (offers.length) state.merchants.forEach(m => { if (offers.some(e => e.text.indexOf(m.name) === 0)) inGroup.add(m.name); });
  const must = state.merchants.filter(m => inGroup.has(m.name));
  const rest = state.merchants.filter(m => !inGroup.has(m.name)).sort((a, b) => (b.active - a.active)).slice(0, Math.max(0, 360 - must.length));
  const list = must.concat(rest);
  const key = list.map(m => m.id).join();
  if (key === NET.key) { list.forEach(m => { const n = NET.byName[m.name]; if (n) n.on = m.active; }); return; }
  NET.key = key; NET.nodes = []; NET.byName = {};
  list.forEach(m => {
    const sp = NET.spot[m.id] || { x: 0, y: 1, z: 0 };
    const n = { name: m.name, area: m.area || "", on: m.active, ph: seeded(m.id + "ph")(), x: sp.x, y: sp.y, z: sp.z };
    NET.nodes.push(n); NET.byName[m.name] = n;
  });
  NET.areas = [...new Set(state.merchants.map(m => m.area).filter(Boolean))];
}
function netSync(A) {
  netBuild();
  // Groups from the log: each request opens a group; offers and raises after it are bids on it; a win closes it
  const sessions = [];
  const byG = {};
  [...state.events].reverse().forEach(e => {
    const cur2 = e.group ? byG[e.group] : sessions[sessions.length - 1];
    if (e.type === "request") { const party = +((e.text.match(/([0-9]+) people/) || [])[1] || 4); const s1 = { id: e.group || e.at, at: e.at, party, bids: {}, winner: "" }; sessions.push(s1); if (e.group) byG[e.group] = s1; return; }
    if (!cur2) return;
    if (e.type === "offer") { const n = Object.keys(NET.byName).find(x => e.text.indexOf(x + ":") === 0); const m = e.text.match(/([0-9]+)% off [+] ([0-9]+)x/); if (n && m) cur2.bids[n] = { value: +m[1] + 2 * (+m[2] - 1), out: false }; }
    if (e.type === "agent" && e.text.charAt(0) === "↑") { const n = Object.keys(cur2.bids).find(x => e.text.indexOf(x) === 2); const m = e.text.match(/([0-9]+)% [+] ([0-9]+)x/); if (n && m) cur2.bids[n].value = +m[1] + 2 * (+m[2] - 1); }
    if (e.type === "agent" && / passed at /.test(e.text)) { const n = Object.keys(cur2.bids).find(x => e.text.indexOf(x) === 0); if (n) cur2.bids[n].out = true; }
    if (e.type === "win") { const n = Object.keys(cur2.bids).find(x => e.text.indexOf(x) === 0); if (n) cur2.winner = n; }
  });
  const now = performance.now() / 1000, keep = {};
  const recent = NET.focus ? (A && A.bids && A.bids.length ? [{ id: A.id, party: A.party, bids: { one: 1 } }] : []) : sessions.filter(s => Object.keys(s.bids).length).slice(-6);
  recent.forEach((s, i) => {
    const isLive = !!(A && A.bids && i === recent.length - 1);
    const id = isLive ? "live:" + A.id : "log:" + s.id; keep[id] = 1;
    let g = NET.hubs[id];
    if (!g) { const r = seeded(id), a = (NET.slot = ((NET.slot || 0) + 1) % 6) * 1.047 + 0.3, d = 0.8; g = NET.hubs[id] = { born: now, spin: r() * 6, x: Math.cos(a) * d, y: (r() - 0.5) * 0.5, z: Math.sin(a) * d, pop: 0, sigs: {} }; }
    g.live = isLive; g.party = isLive ? A.party : s.party; g.day = isLive ? A.dayName : ""; g.time = isLive && A.bids[0] ? A.bids[0].time : "";
    if (isLive) {
      const lead = leader(A);
      g.bids = A.bids.map(b => ({ name: b.name, value: b.value, out: b.last === "passed" && !(lead && lead.n === b.n), lead: !!(lead && lead.n === b.n), label: b.name + "  " + fmtDeal(b), sig: b.value + "|" + b.last }));
      g.booked = A.status === "booked"; g.winner = g.booked && lead ? lead.name : "";
      g.bids.forEach(b => {
        if (g.sigs[b.name] != null && g.sigs[b.name] !== b.sig) {
          NET.pulses.push({ hub: id, name: b.name, t: 0, dir: 1 });
          g.bids.forEach(o => { if (o.name !== b.name && !o.out) NET.pulses.push({ hub: id, name: o.name, t: -0.9, dir: -1 }); });
          g.pop = 1;
        }
        g.sigs[b.name] = b.sig;
      });
    } else {
      const best = Math.max(...Object.values(s.bids).map(b => b.value));
      g.bids = Object.entries(s.bids).map(([name, b]) => ({ name, value: b.value, out: b.out, lead: s.winner ? name === s.winner : b.value === best }));
      g.booked = !!s.winner; g.winner = s.winner;
    }
  });
  Object.keys(NET.hubs).forEach(k => { if (!keep[k]) delete NET.hubs[k]; });
  NET.live = A && A.bids && A.bids.length ? A : null;
}
function netStart(canvas) {
  const ctx = canvas.getContext("2d");
  const size = () => { const r = canvas.getBoundingClientRect(), d = window.devicePixelRatio || 1; NET.w = r.width; NET.h = r.height; canvas.width = r.width * d; canvas.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
  size(); window.addEventListener("resize", size);
  // Drag to turn the sphere; it keeps turning slowly on its own
  let drag = null;
  canvas.style.cursor = "grab"; canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, ry: NET.ry || 0, rx: NET.rx || 0 }; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = "grabbing"; });
  canvas.addEventListener("pointermove", (e) => { if (!drag) return; NET.ry = drag.ry + (e.clientX - drag.x) * 0.008; NET.rx = Math.max(-1.2, Math.min(1.2, drag.rx - (e.clientY - drag.y) * 0.008)); if (CALM) { net3Draw(); netDraw(ctx); } });
  const end = () => { drag = null; canvas.style.cursor = "grab"; };
  canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end);
  cancelAnimationFrame(NET.raf);
  const frame = () => { if (!document.body.contains(canvas)) return; NET.t += CALM ? 0 : 1 / 60; net3Draw(); netDraw(ctx); NET.raf = requestAnimationFrame(frame); };
  frame();
}
function netDraw(ctx) {
  const { w, h, t } = NET; NET.bob = CALM ? 0 : Math.sin(t * 0.7) * 7;
  const cx = w / 2, cy = h / 2 + NET.bob, R = Math.min(w, h) * 0.4;
  ctx.clearRect(0, 0, w, h);
  const ay = t * 0.06 + (NET.ry || 0), ax = 0.3 + (NET.rx || 0), cyA = Math.cos(ay), syA = Math.sin(ay), cxA = Math.cos(ax), sxA = Math.sin(ax);
  const P = (x, y, z) => {
    const x1 = x * cyA + z * syA, z1 = -x * syA + z * cyA;
    const y2 = y * cxA - z1 * sxA, z2 = y * sxA + z1 * cxA;
    const f = 3.2 / (3.2 - z2);
    return { x: cx + x1 * R * f, y: cy + y2 * R * f, f, d: (z2 + 1) / 2 };
  };
  if (!NET3.ok) { ctx.strokeStyle = "rgba(245,241,232,.06)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R * 1.03, 0, 6.283); ctx.stroke(); }
  // Restaurants: separate lights, back to front (with the 3D ball on, the ones behind it are hidden)
  NET.nodes.map(n => [n, P(n.x * 1.06, n.y * 1.06, n.z * 1.06)]).sort((a, b) => a[1].d - b[1].d).forEach(([n, p]) => {
    const pu = CALM ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.7 + (n.ph || 0) * 6.283);
    const a = 0.18 + 0.82 * p.d, r = (n.on ? 2.2 + 0.9 * pu : 1.4) * p.f;
    if (n.on) { ctx.fillStyle = "rgba(217,59,36," + ((0.08 + 0.16 * pu) * a) + ")"; ctx.beginPath(); ctx.arc(p.x, p.y, r * (1.8 + 0.9 * pu), 0, 6.283); ctx.fill(); }
    ctx.fillStyle = n.on ? "rgba(255,120,92," + a + ")" : "rgba(154,149,140," + (0.45 * a) + ")"; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.fill();
  });
  // Hubs: one golden pass per group. The live group sits at the core, earlier groups around it, dimmer.
  const now = performance.now() / 1000;
  const hubs = Object.entries(NET.hubs).map(([id, g]) => {
    const tx = g.x, ty = g.y, tz = g.z; // every group's pass sits on its own spot; none in the middle
    if (g.px == null) { g.px = tx; g.py = ty; g.pz = tz; }
    const e = CALM ? 1 : 0.03; g.px += (tx - g.px) * e; g.py += (ty - g.py) * e; g.pz += (tz - g.pz) * e;
    g.pop = Math.max(0, g.pop - 0.015); g.id = id;
    g.size = 0.1 * (CALM ? 1 : Math.min(1, (now - g.born) / 0.8)) * (1 + 0.2 * g.pop);
    g.alpha = 0.9; g.p = P(g.px, g.py, g.pz);
    return g;
  });
  // Bids: a line from each competing restaurant to its group. Stronger offer = brighter, thicker; winner gold
  hubs.forEach(g => {
    const top = Math.max(1, ...g.bids.map(b => b.value));
    g.bids.forEach(b => {
      const n = NET.byName[b.name]; if (!n) return;
      const np = P(n.x * 1.06, n.y * 1.06, n.z * 1.06), k = b.value / top;
      const won = g.booked && b.name === g.winner;
      ctx.strokeStyle = won ? "rgba(255,194,26," + (0.95 * g.alpha) + ")" : b.out ? "rgba(154,149,140," + (0.25 * g.alpha) + ")" : b.lead ? "rgba(255,194,26," + (0.8 * g.alpha) + ")" : "rgba(255,214,120," + ((0.15 + 0.45 * k) * g.alpha) + ")";
      ctx.lineWidth = (won ? 2.6 : b.lead ? 2 : 0.8 + 1.2 * k) * (g.live ? 1 : 0.6);
      if (b.out) ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(np.x, np.y); ctx.lineTo(g.p.x, g.p.y); ctx.stroke(); ctx.setLineDash([]);
      if (g.live || won) { ctx.fillStyle = won || b.lead ? "#FFC21A" : "#F5F1E8"; ctx.beginPath(); ctx.arc(np.x, np.y, 3.6 * np.f, 0, 6.283); ctx.fill(); }
    });
  });
  // Messages: a raise travels up the line into the group, then out along the rivals' lines
  NET.pulses = NET.pulses.filter(m => m.t < 1);
  NET.pulses.forEach(m => {
    m.t += CALM ? 1 : 0.02; if (m.t < 0) return;
    const g = NET.hubs[m.hub], n = NET.byName[m.name]; if (!g || !g.p || !n) { m.t = 1; return; }
    const np = P(n.x * 1.06, n.y * 1.06, n.z * 1.06), e = m.dir > 0 ? m.t : 1 - m.t;
    const x = np.x + (g.p.x - np.x) * e, y = np.y + (g.p.y - np.y) * e;
    ctx.fillStyle = "rgba(255,194,26,.25)"; ctx.beginPath(); ctx.arc(x, y, 7, 0, 6.283); ctx.fill();
    ctx.fillStyle = "#FFC21A"; ctx.beginPath(); ctx.arc(x, y, 3, 0, 6.283); ctx.fill();
  });
  // The group as "your golden pass": a thick 3D card with rounded corners. Antique gold while the places
  // bid; bright gold with a sheen and the winner's name once the group books.
  const dpr = window.devicePixelRatio || 1;
  const outline = []; const cw = 1.2, ch = 0.76, cr = 0.16;
  [[cw - cr, -ch + cr, -Math.PI / 2], [cw - cr, ch - cr, 0], [-cw + cr, ch - cr, Math.PI / 2], [-cw + cr, -ch + cr, Math.PI]].forEach(([x, y, a0]) => { for (let i = 0; i <= 5; i++) { const a = a0 + i / 5 * Math.PI / 2; outline.push([x + Math.cos(a) * cr, y + Math.sin(a) * cr]); } });
  hubs.sort((a, b) => a.p.d - b.p.d).forEach(g => {
    const s = g.size * 1.15, A2 = g.alpha, gold = g.booked, th = 0.06;
    const X = g.p.x, Y = g.p.y, Spx = s * R * g.p.f;
    const yaw = Math.sin(t * 0.5 + g.spin) * 0.65, pitch = -0.12 + Math.sin(t * 0.33 + g.spin) * 0.1;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), spp = Math.sin(pitch);
    const L = (u, v, z) => { const x1 = u * cyw + z * syw, z1 = -u * syw + z * cyw, y2 = v * cp - z1 * spp, z2 = v * spp + z1 * cp; return P(g.px + x1 * s, g.py + y2 * s, g.pz + z2 * s); };
    const facing = Math.abs(cyw * cp), shade = 0.45 + 0.55 * facing;
    const front = outline.map(([u, v]) => L(u, v, th)), back = outline.map(([u, v]) => L(u, v, -th));
    const path = (pts) => { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath(); };
    const rgb = (r, gg, b, a) => "rgba(" + Math.round(r) + "," + Math.round(gg) + "," + Math.round(b) + "," + a + ")";
    // back, then the edge all the way round, then the face
    path(back); ctx.fillStyle = rgb(90, 62, 6, A2); ctx.fill();
    for (let i = 0; i < outline.length; i++) { const j = (i + 1) % outline.length; ctx.fillStyle = rgb(gold ? 190 : 120, gold ? 136 : 86, gold ? 14 : 10, A2); ctx.beginPath(); ctx.moveTo(front[i].x, front[i].y); ctx.lineTo(front[j].x, front[j].y); ctx.lineTo(back[j].x, back[j].y); ctx.lineTo(back[i].x, back[i].y); ctx.closePath(); ctx.fill(); }
    path(front); ctx.fillStyle = gold ? rgb(255 * shade, 194 * shade, 26 * shade, A2) : rgb(176 * shade, 128 * shade, 22 * shade, A2); ctx.fill();
    ctx.strokeStyle = gold ? rgb(255, 230, 150, A2) : rgb(220, 170, 60, 0.7 * A2); ctx.lineWidth = 1; ctx.stroke();
    // a sheen sweeps across once it's booked
    if (gold && !CALM) {
      const k = ((t * 0.45 + g.spin) % 1.6) - 0.3;
      ctx.save(); path(front); ctx.clip();
      const a1 = L(-cw + k * 2.4, -ch, th), a2 = L(-cw + k * 2.4 + 0.25, -ch, th), b2 = L(-cw + k * 2.4 - 0.15, ch, th), b1 = L(-cw + k * 2.4 - 0.4, ch, th);
      ctx.fillStyle = "rgba(255,255,255," + (0.35 * A2) + ")"; ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.lineTo(b2.x, b2.y); ctx.lineTo(b1.x, b1.y); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // Printed on the face, in the card's own plane (only when it faces us enough to read)
    if (facing > 0.4 && Spx > 14) {
      const o = L(0, 0, th + 0.002), ux = L(1, 0, th + 0.002), vy = L(0, 1, th + 0.002);
      ctx.save(); ctx.setTransform(dpr * (ux.x - o.x) / 100, dpr * (ux.y - o.y) / 100, dpr * (vy.x - o.x) / 100, dpr * (vy.y - o.y) / 100, dpr * o.x, dpr * o.y);
      const ink = gold ? "rgba(11,11,12," + A2 + ")" : "rgba(255,232,170," + (0.95 * A2) + ")";
      ctx.fillStyle = ink; ctx.textAlign = "left";
      ctx.font = "400 17px 'Anton', sans-serif"; ctx.fillText("PICKME", -104, -46);
      ctx.strokeStyle = ink; ctx.lineWidth = 1.5; ctx.strokeRect(70, -62, 28, 21); ctx.beginPath(); ctx.moveTo(70, -51.5); ctx.lineTo(98, -51.5); ctx.moveTo(84, -62); ctx.lineTo(84, -41); ctx.stroke();
      ctx.font = "400 31px 'Anton', sans-serif"; ctx.fillText("PARTY OF " + (g.party || ""), -104, 6);
      ctx.font = "500 14px 'DM Mono', monospace"; ctx.fillText([g.day, g.time].filter(Boolean).join(" ").toUpperCase() || "TONIGHT", -104, 36);
      if (gold && g.winner) { ctx.font = "800 15px 'Inter Tight', sans-serif"; ctx.fillText(g.winner.length > 22 ? g.winner.slice(0, 21) + "..." : g.winner, -104, 60); }
      else { ctx.font = "600 13px 'Inter Tight', sans-serif"; ctx.globalAlpha = 0.7; ctx.fillText(g.live ? "places are bidding" : "", -104, 60); ctx.globalAlpha = 1; }
      ctx.restore();
    }
    if (g.pop > 0.02) { ctx.strokeStyle = "rgba(255,194,26," + g.pop + ")"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(X, Y, Spx * 1.6 + (1 - g.pop) * 30, (Spx * 1.6 + (1 - g.pop) * 30) * 0.6, 0, 0, 6.283); ctx.stroke(); }
  });
  // Names and offers next to the live bidders
  const placed = [], live = hubs.find(g => g.live);
  if (live) live.bids.forEach(b => {
    const n = NET.byName[b.name]; if (!n || !b.label) return; const np = P(n.x * 1.06, n.y * 1.06, n.z * 1.06);
    ctx.font = (b.lead ? "800 13px" : "700 12px") + " 'Inter Tight', sans-serif"; ctx.textAlign = "left";
    const lw = ctx.measureText(b.label).width + 50; let lx = np.x + 10, ly = np.y + 4;
    if (lx + lw > w - 8) lx = np.x - 10 - lw + 50;
    for (let k = 0; k < 8 && placed.some(r => lx < r[0] + r[2] && lx + lw > r[0] && Math.abs(ly - r[1]) < 16); k++) ly += 16;
    placed.push([lx, ly, lw]);
    ctx.fillStyle = b.out ? "rgba(154,149,140,.6)" : b.lead ? "#FFC21A" : "#F5F1E8";
    ctx.fillText(b.label + (b.out ? "" : live.booked && b.lead ? "  booked" : b.lead ? "  best" : ""), lx, ly);
  });
  const liveN = live ? live.bids.filter(b => !b.out).length : 0;
  ctx.textAlign = "left"; ctx.font = "700 12px 'Inter Tight', sans-serif"; ctx.fillStyle = "#9A958C";
  ctx.fillText(state.merchants.length.toLocaleString("en-US") + " restaurants" + (NET.areas.length ? " in " + NET.areas.length + " neighborhoods" : ""), 12, 20);
  ctx.textAlign = "right"; ctx.fillText(hubs.length + (hubs.length === 1 ? " group" : " groups") + (liveN ? ", " + liveN + " agents bidding now" : ""), w - 12, 20);
}
function renderNet(A) {
  const box = $("netBox");
  if (!box.querySelector("#net")) { box.innerHTML = '<div class="netwrap" id="netWrap"><canvas id="net3d" aria-hidden="true"></canvas><canvas id="net" aria-label="Every restaurant as a light on a turning ball of cubes, with a golden pass for each group and lines to the places bidding for it"></canvas></div>'; netSync(A); netStart($("net")); }
  else netSync(A);
}

/* The 3D layer behind the sphere: a hovering ball of red embers that pulse at their own pace, with a few gold sparks
   and a soft glow. It turns and floats with the places and passes drawn on top. */
const NET3 = { ok: false };
// A WebGL scene with a ball of pulsing embers (used by the sphere and the group close-up)
function emberScene(cv, seed, k) {
  const T = window.THREE;
  let r;
  try { r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, premultipliedAlpha: false }); } catch (e) { return null; }
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); cv.style.visibility = "hidden"; });
  cv.addEventListener("webglcontextrestored", () => { cv.style.visibility = ""; });
  const pr = Math.min(2, window.devicePixelRatio || 1);
  r.setPixelRatio(pr); r.setClearColor(0x080707, 1); // opaque: added-up glow on a see-through canvas turns white on some graphics cards
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 0.1, 50);
  cam.position.set(0, 0, 3.2);
  const ball = new T.Group(); ball.rotation.order = "XYZ"; scene.add(ball);
  const rnd = seeded(seed);
  const VS = "attribute float phase; attribute float sz; uniform float t; uniform float pr; varying float vA; void main() { vec3 p = position * (1.0 + 0.03 * sin(t * 0.9 + phase * 3.0)); vec4 mv = modelViewMatrix * vec4(p, 1.0); float pulse = 0.5 + 0.5 * sin(t * 1.7 + phase * 6.2831); vA = pulse; gl_PointSize = sz * (0.65 + 0.7 * pulse) * pr * (3.2 / -mv.z); gl_Position = projectionMatrix * mv; }";
  const FS = "uniform vec3 col; varying float vA; void main() { float d = length(gl_PointCoord - vec2(0.5)); float a = smoothstep(0.5, 0.0, d); a = a * a; gl_FragColor = vec4(col * (0.5 + 0.8 * vA), a * (0.15 + 0.7 * vA)); }";
  const layer = (n, color, s0, s1, d0, d1) => {
    const pos = [], ph = [], sz = [];
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, rr = Math.sqrt(1 - u * u), d = d0 + Math.pow(rnd(), 1.6) * (d1 - d0);
      pos.push(Math.cos(th) * rr * d, u * d, Math.sin(th) * rr * d); ph.push(rnd()); sz.push(s0 + rnd() * (s1 - s0));
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("phase", new T.Float32BufferAttribute(ph, 1)); g.setAttribute("sz", new T.Float32BufferAttribute(sz, 1));
    const m = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, pr: { value: pr }, col: { value: new T.Color(color) } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    ball.add(new T.Points(g, m)); return m;
  };
  const mats = [layer(Math.round(2200 * k), 0xD93B24, 2, 5, 0.9, 1.0), layer(Math.round(420 * k), 0xFF6A48, 4, 8, 0.94, 1.0)];
  const gc = document.createElement("canvas"); gc.width = gc.height = 256; const gx = gc.getContext("2d"); const gr = gx.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(217,59,36,0.32)"); gr.addColorStop(0.5, "rgba(191,47,26,0.1)"); gr.addColorStop(1, "rgba(0,0,0,0)"); gx.fillStyle = gr; gx.fillRect(0, 0, 256, 256);
  const glow = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(gc), blending: T.AdditiveBlending, depthWrite: false })); glow.position.z = -1.2; scene.add(glow);
  return { r, scene, cam, ball, mats, glow };
}
function emberFree(X) { try { X.r.dispose(); X.r.forceContextLoss(); } catch (e) {} }
function net3Init() {
  const cv = $("net3d");
  if (!window.THREE || !cv || NET3.ok) return NET3.ok;
  // The 3D canvas is made once and reused: browsers only allow a few at a time and drop the oldest
  const E = emberScene(cv, "pickme-embers", 1);
  if (!E) return false;
  Object.assign(NET3, E, { ok: true, w: 0, h: 0 });
  $("netWrap").classList.add("three");
  return true;
}
function net3Size(w, h) {
  if (!NET3.ok || !w || !h) return;
  NET3.r.setSize(w, h, false);
  const R = Math.min(w, h) * 0.4;
  NET3.cam.aspect = w / h; NET3.cam.fov = 2 * Math.atan(h / (2 * R * 3.2)) * 180 / Math.PI; NET3.cam.updateProjectionMatrix();
  NET3.w = w; NET3.h = h; NET3.R = R;
}
function net3Draw() {
  if (!NET3.ok && !net3Init()) return;
  if (!document.body.contains(NET3.r.domElement)) { const slot = $("net3d"); if (!slot) return; slot.replaceWith(NET3.r.domElement); $("netWrap").classList.add("three"); NET3.w = 0; }
  if (NET3.w !== NET.w || NET3.h !== NET.h) net3Size(NET.w, NET.h);
  const t = NET.t, X = NET3;
  X.ball.rotation.y = t * 0.06 + (NET.ry || 0); X.ball.rotation.x = -(0.3 + (NET.rx || 0));
  const lift = -(NET.bob || 0) / (X.R || 200);
  X.ball.position.y = lift; X.glow.position.y = lift;
  const g = 4 + 0.35 * Math.sin(t * 1.1); X.glow.scale.set(g, g, 1);
  X.mats.forEach(m => { m.uniforms.t.value = t; });
  X.r.render(X.scene, X.cam);
}
window.addEventListener("three-ready", () => { if ($("net3d") && !NET3.ok) net3Init(); });

/* ---------- Close-up of one group's golden pass (group tab) ----------
   The pass in the middle, its places around it with their live deal. The winner moves in next to the pass and turns gold. */
const CU = { id: null, last: {}, pos: {}, to: {}, raf: 0 };
function cuStep() {
  let moving = false;
  Object.keys(CU.to).forEach(n => {
    const p = CU.pos[n], t = CU.to[n], el = $("cup" + n), ln = $("cul" + n);
    if (!p || !el || !ln) return;
    p.x += (t.x - p.x) * 0.12; p.y += (t.y - p.y) * 0.12;
    if (Math.abs(t.x - p.x) + Math.abs(t.y - p.y) > 0.05) moving = true; else { p.x = t.x; p.y = t.y; }
    el.style.left = p.x + "%"; el.style.top = p.y + "%"; ln.setAttribute("x2", p.x); ln.setAttribute("y2", p.y);
  });
  CU.raf = moving ? requestAnimationFrame(cuStep) : 0;
}
function renderClose(A) {
  const box = $("netBox");
  const bids = [...(A.bids || [])].sort((a, b) => a.n - b.n);
  if (CU.id !== A.id || !$("cu") || box.querySelectorAll(".cu-p").length !== bids.length) {
    CU.id = A.id; CU.last = {}; CU.pos = {}; CU.to = {};
    box.innerHTML = '<div class="cu" id="cu"><canvas id="cu3d" aria-hidden="true"></canvas><svg viewBox="0 0 100 100" preserveAspectRatio="none">' + bids.map(b => '<line id="cul' + b.n + '" x1="50" y1="50" x2="50" y2="50"></line>').join("") + '</svg>' +
      '<div class="cu-head"><span id="cuL"></span><span id="cuR"></span></div><div class="cu-pass" id="cuPass"></div>' +
      bids.map(b => '<div class="cu-p" id="cup' + b.n + '"><i></i><b></b><span></span><em></em></div>').join("") + '</div>';
  }
  const lead = leader(A), booked = A.status === "booked", k = bids.length;
  bids.forEach((b, i) => {
    const ang = -Math.PI / 2 + (i + 0.5) * 2 * Math.PI / Math.max(k, 1);
    const win = booked && lead && b.n === lead.n, out = !win && b.last === "passed", best = !booked && lead && b.n === lead.n;
    const r = win ? 0.6 : 1, x = 50 + Math.cos(ang) * 36 * r, y = 50 + Math.sin(ang) * 33 * r;
    if (!CU.pos[b.n]) CU.pos[b.n] = { x: x, y: y };
    CU.to[b.n] = { x: x, y: y };
    const el = $("cup" + b.n), ln = $("cul" + b.n), deal = fmtDeal(b);
    el.className = "cu-p" + (Math.cos(ang) < -0.01 ? " l" : "") + (win ? " win" : "") + (best ? " lead" : "") + (out ? " out" : "");
    ln.setAttribute("class", win ? "win" : best ? "lead" : out ? "out" : "");
    el.querySelector("b").textContent = b.name;
    el.querySelector("span").textContent = deal + (b.time ? " · " + b.time : "");
    el.querySelector("em").textContent = win ? "won" : out ? "passed" : best ? "best deal" : b.last === "raised" ? "raised" : "";
    if (CU.last[b.n] !== undefined && CU.last[b.n] !== deal) { el.classList.add("hit"); setTimeout(() => el.classList.remove("hit"), 900); }
    CU.last[b.n] = deal;
  });
  setHtml($("cuPass"), '<small>PICKME</small><b>PARTY OF ' + A.party + '</b><span>' + esc(DAYNAME[A.dayName] || A.dayName || "") + (booked && lead && lead.time ? " &middot; " + esc(lead.time) : "") + '</span>' + (booked && lead ? '<em>BOOKED &middot; ' + esc(lead.name) + '</em>' : ""));
  $("cuL").textContent = k ? (booked ? k + " places bid. One won." : A.status === "idle" ? k + " places bid. The group stopped." : k + " places bidding for this group") : "Waiting for offers";
  $("cuR").textContent = STATUS[A.status] || A.status || "";
  if (!CU.raf) CU.raf = requestAnimationFrame(cuStep);
  cu3Start();
}
// The close-up's background: the same pulsing embers, as a slow halo around the pass
const CU3 = { on: false };
function cu3Start() {
  let cv = $("cu3d");
  if (!window.THREE || !cv) return;
  // One canvas for every close-up: put the saved one back in place of the fresh placeholder
  if (CU3.cv && CU3.cv !== cv) { cv.replaceWith(CU3.cv); cv = CU3.cv; CU3.w = 0; }
  if (CU3.on) return;
  if (!CU3.r) { const E = emberScene(cv, "pickme-close", 0.55); if (!E) return; Object.assign(CU3, E, { cv, w: 0, h: 0, t: 0 }); }
  CU3.on = true;
  const loop = () => {
    if (!document.body.contains(CU3.cv)) { CU3.on = false; return; }
    const r = cv.getBoundingClientRect();
    if (r.width !== CU3.w || r.height !== CU3.h) { CU3.w = r.width; CU3.h = r.height; CU3.r.setSize(r.width, r.height, false); CU3.cam.aspect = r.width / r.height; CU3.cam.updateProjectionMatrix(); }
    CU3.t += CALM ? 0 : 1 / 60;
    const t = CU3.t;
    CU3.ball.rotation.y = t * 0.08; CU3.ball.rotation.x = 0.35 + 0.08 * Math.sin(t * 0.3);
    CU3.ball.position.y = 0.03 * Math.sin(t * 0.7); CU3.ball.scale.setScalar(1.05);
    CU3.mats.forEach(m => { m.uniforms.t.value = t; });
    const g = 3.4 + 0.3 * Math.sin(t * 1.1); CU3.glow.scale.set(g, g, 1);
    CU3.r.render(CU3.scene, CU3.cam);
    requestAnimationFrame(loop);
  };
  loop();
}
window.addEventListener("three-ready", () => { if ($("cu3d")) cu3Start(); });

/* ---------- Live trace (admin market view) ----------
   The negotiation as a sequence trace: one lane for the group (PickMe) and one per competing agent.
   Every row is a real logged message with its real time: the request, each offer, each raise broadcast
   to the rivals, each hold or drop-out with its reason, and the booking. New rows draw in; nothing bounces. */
let traceSeen = new Set();
function parseTrace(A, events, until) {
  if (!A || !A.bids) return [];
  const names = A.bids.map(b => b.name).sort((a, b) => b.length - a.length);
  const t0 = new Date(A.startedAt).getTime() - 5000;
  const who = (txt) => names.find(n => txt.indexOf(n) === 0) || null;
  const rows = [];
  const tagged = events.some(e => e.group === A.id);
  [...events].reverse().forEach(e => {
    const at = new Date(e.at).getTime();
    if (tagged ? e.group !== A.id : (e.group || at < t0 || (until && at > until))) return;
    const tx = e.text;
    if (e.type === "request") { const q = (tx.match(/"(.+?)"/) || [])[1] || "group request"; rows.push({ at, kind: "request", from: "PickMe", label: "request", note: q }); return; }
    if (e.type === "offer") { const n = who(tx); if (!n) return; const m = tx.slice(n.length).match(/([0-9]+)% off [+] ([0-9]+)x/); rows.push({ at, kind: "open", from: n, label: "offer " + (m ? m[1] + "% + " + m[2] + "x" : "") }); return; }
    if (e.type === "agent" && tx.charAt(0) === "↑") { const n = who(tx.slice(2)); if (!n) return; const m = tx.match(/([0-9]+)% [+] ([0-9]+)x/); rows.push({ at, kind: "raise", from: n, label: "raise " + (m ? m[1] + "% + " + m[2] + "x" : "") }); return; }
    if (e.type === "agent") {
      const n = who(tx); if (!n) return;
      const m = tx.match(/(held|passed) at ([0-9]+)% and ([0-9]+)x points: (.*)$/);
      if (m) rows.push({ at, kind: m[1] === "held" ? "hold" : "pass", from: n, label: (m[1] === "held" ? "hold " : "out at ") + m[2] + "% + " + m[3] + "x", note: m[4] });
      return;
    }
    if (e.type === "win") { const n = who(tx); if (n) rows.push({ at, kind: "book", from: "PickMe", to: n, label: "booked", note: (tx.match(/won (.+?) [(]/) || [])[1] || "" }); return; }
    if (e.type === "info" && /Bidding started/.test(tx)) rows.push({ at, kind: "mark", label: "bidding opened: agents can see each other's offers" });
  });
  // Attach the reason the live state has for raises (the log line only has the numbers)
  rows.sort((a, b) => a.at - b.at);
  A.bids.forEach(b => { if (b.last !== "raised" || !b.reason) return; const r = [...rows].reverse().find(x => x.kind === "raise" && x.from === b.name); if (r && !r.note) r.note = b.reason; });
  return rows;
}
function renderTrace(A, events, until) {
  const box = $("swarmBox");
  raceA = A;
  if (!box.querySelector("#traceWrap")) BARS.key = "";
  if (!box.querySelector("#traceWrap")) box.innerHTML = '<div class="racehead"><b id="swTitle"></b><span><span id="swStatus"></span> <span class="timer" id="raceTimer"></span></span></div><div class="tracebox"><div id="traceHead"></div><div class="tracewrap" id="traceWrap"></div></div><div class="tracefoot" id="traceFoot"></div><div id="swVerdict"></div>';
  const on = state.merchants.filter(m => m.active).length;
  $("swTitle").textContent = state.merchants.length.toLocaleString("en-US") + " places, " + on.toLocaleString("en-US") + " agents on" + (A && A.bids ? ", " + A.bids.length + " in this negotiation" : "");
  $("swStatus").textContent = A && A.bids ? (STATUS[A.status] || A.status) + ", group of " + A.party : "";
  $("raceTimer").textContent = elapsed(A);
  if (!A || !A.bids || !A.bids.length) { setHtml($("traceHead"), ""); setHtml($("traceWrap"), '<p class="empty">No negotiation running. When a group asks @PickMe, every message between the agents is traced here.</p>'); setHtml($("traceFoot"), ""); setHtml($("swVerdict"), ""); return; }
  const rows = parseTrace(A, events || state.events, until);
  const lead = leader(A);
  // Bars replaying live: one bar per agent, as tall as its deal. Bars grow as agents raise; "Replay" plays any group back.
  const num = (t) => { const m = (t || "").match(/([0-9]+)% [+] ([0-9]+)x/); return m ? { v: +m[1] + 2 * (+m[2] - 1), txt: m[1] + "% + " + m[2] + "x" } : null; };
  const names = [...A.bids].sort((a, b) => a.n - b.n).map(b => b.name);
  const pts = {}; names.forEach(n => pts[n] = []);
  // Replay time: long waits (like the group taking minutes to vote) are squeezed to 3 seconds
  const vt = new Map(); let clock = 0, prev = null;
  rows.forEach(r => { if (prev !== null) clock += Math.min(3000, Math.max(0, r.at - prev)); prev = r.at; vt.set(r, clock); });
  rows.forEach(r => { if (!pts[r.from]) return; const v = num(r.label); if (v) pts[r.from].push({ at: vt.get(r), v: v.v, txt: v.txt, kind: r.kind, note: r.note || "" }); });
  const all = rows.map(r => vt.get(r)), vals = names.flatMap(n => pts[n].map(p => p.v));
  const key = A.id + "|" + names.join("|");
  if (BARS.key !== key) {
    BARS.key = key; BARS.playing = false;
    setHtml($("traceHead"), "");
    setHtml($("traceWrap"), '<div class="bars">' + names.map((n, i) => '<div class="bcol" data-i="' + i + '"><p class="bq"></p><div class="btrack"><div class="bstart"></div><div class="bfill"></div></div><b class="bname">' + esc(n.length > 22 ? n.slice(0, 21) + "..." : n) + '</b><span class="bval"></span></div>').join("") + '</div>' +
      '<div class="bctl"><button type="button" class="btn ghost" id="bPlay">Replay</button><input type="range" id="bScrub" min="0" max="1000" value="1000" aria-label="Move through the negotiation"><span class="mono" id="bTime"></span></div>');
  }
  Object.assign(BARS, { names, pts, A, t0: Math.min(...all), t1: Math.max(...all, Math.min(...all) + 1000), vmin: Math.min(...vals, 999), vmax: Math.max(...vals, 0) });
  if (!BARS.playing) drawBars(BARS.t1);
  // Footer: real numbers from the trace
  const agentRows = rows.filter(r => r.kind === "raise" || r.kind === "hold" || r.kind === "pass" || r.kind === "open");
  const gaps = []; for (let i = 1; i < agentRows.length; i++) gaps.push(agentRows[i].at - agentRows[i - 1].at);
  const avg = gaps.length ? (gaps.reduce((a, b) => a + b, 0) / gaps.length / 1000).toFixed(1) + "s" : "-";
  setHtml($("traceFoot"), '<span><b>' + rows.length + '</b> messages</span><span><b>' + rows.filter(r => r.kind === "raise").length + '</b> raises</span><span><b>' + rows.filter(r => r.kind === "pass").length + '</b> dropped out</span><span><b>' + avg + '</b> between agent moves</span>');
  setHtml($("swVerdict"), lead ? '<p class="verdict ahead">' + (A.status === "booked" ? "Booked: " + esc(lead.name) + " with " + fmtDeal(lead) + "." : esc(lead.name) + " has the best offer: " + fmtDeal(lead) + ".") + '</p>' + (A.ask ? '<p class="ask" style="margin-top:4px">"' + esc(A.ask) + '"</p>' : "") : "");
}

// The bars at one moment of the negotiation (t = a time from the log)
const BARS = { key: "", playing: false };
function drawBars(t) {
  const B = BARS, A = B.A; if (!A) return;
  const lead = leader(A), done = t >= B.t1, span = Math.max(4, B.vmax - B.vmin + 4);
  document.querySelectorAll(".bcol").forEach(col => {
    const n = B.names[+col.dataset.i], P = B.pts[n] || [];
    const now = [...P].reverse().find(p => p.at <= t), first = P[0];
    const h = (v) => 12 + (v - (B.vmin - 2)) / span * 88;
    const isLead = done && lead && n === lead.name, out = !isLead && now && now.kind === "pass";
    col.className = "bcol" + (isLead ? " lead" : out ? " out" : "") + (now && t - now.at < 1800 && !done ? " moved" : "");
    col.querySelector(".bfill").style.height = now ? h(now.v) + "%" : "0%";
    col.querySelector(".bstart").style.height = first && now ? h(first.v) + "%" : "0%";
    col.querySelector(".bval").textContent = isLead ? fmtDeal(lead) : now ? (out ? "out" : now.txt) : "";
    let q = "";
    if (now) q = now.kind === "open" ? "I'll start at " + now.txt : now.kind === "raise" ? "I'll beat that." : now.kind === "pass" ? (/limit/.test(now.note) ? "I'm out. Past my owner's limit." : "I'm out.") : now.kind === "hold" ? (/best deal/.test(now.note) ? "I'm already the best deal." : "I'll hold.") : "";
    if (isLead) q = A.status === "booked" ? "We won the group." : "I'm the best deal.";
    col.querySelector(".bq").textContent = q ? "“" + q + "”" : "";
  });
  const sc = $("bScrub"); if (sc && !B.dragging) sc.value = Math.round((t - B.t0) / (B.t1 - B.t0) * 1000);
  const ms = (x) => { const s = Math.max(0, Math.round(x / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const tm = $("bTime"); if (tm) tm.textContent = ms(t - B.t0) + " / " + ms(B.t1 - B.t0);
}
function playBars() {
  const B = BARS; if (!B.A) return;
  B.playing = true; const btn = $("bPlay"); if (btn) btn.textContent = "Playing...";
  const dur = Math.min(9000, Math.max(4000, B.t1 - B.t0)), start = performance.now();
  const step = () => {
    if (!B.playing) return;
    const k = Math.min(1, (performance.now() - start) / dur);
    drawBars(B.t0 + k * (B.t1 - B.t0));
    if (k < 1) requestAnimationFrame(step); else { B.playing = false; if ($("bPlay")) $("bPlay").textContent = "Replay"; }
  };
  step();
}
document.addEventListener("input", (e) => { if (e.target && e.target.id === "bScrub") { BARS.playing = false; if ($("bPlay")) $("bPlay").textContent = "Replay"; drawBars(BARS.t0 + (+e.target.value / 1000) * (BARS.t1 - BARS.t0)); } });

/* ---------- Market view (admin) ---------- */
function renderMarket() {
  $("strip").hidden = page === "audit"; setHtml($("headAct"), "");
  setHtml($("where"), '<b>Overview</b><span>' + state.merchants.length.toLocaleString("en-US") + ' places, ' + state.merchants.filter(m => m.active).length.toLocaleString("en-US") + ' agents on</span>');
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
  const G = groupA();
  $("cols").classList.toggle("focus", !!G);
  $("cols").classList.toggle("mk", !G);
  if (G) document.body.classList.remove("places-open", "reason-open");
  NET.focus = !!G;
  if (G) {
    if (!$("gTitle")) $("colM").innerHTML = '<div class="gtitle" id="gTitle"></div><div id="netBox"></div><h2 class="big" style="margin-top:22px">The negotiation</h2><div id="swarmBox"></div>';
    const lead = leader(G);
    setHtml($("gTitle"), '<b>Party of ' + G.party + '</b><span>' + esc(G.ask || "") + ' &middot; ' + (STATUS[G.status] || G.status) + (G.status === "booked" && lead ? ' &middot; won by ' + esc(lead.name) : "") + '</span>');
    renderClose(G); renderTrace(G, AU ? AU.events : state.events, groupUntil(G));
    return;
  }
  if (!$("mBoard")) $("colM").innerHTML = '<h2 class="big">Deals, live</h2><div id="netBox"></div><h2 class="big" style="margin-top:22px">Agents negotiating, live trace</h2><div id="swarmBox"></div><div class="sec" id="mBoard"></div><div class="sec" id="mGroups"></div>';
  renderNet(live); renderTrace(live);
  setHtml($("mBoard"), '<h2>Top places</h2>' + board); setHtml($("mGroups"), '<h2>Groups</h2>' + bookingsHtml(market ? market.bookings : [], true));
  setHtml($("colR"), thinkingHtml(live, false) + feedHtml(state.events, "Every agent’s reasoning"));
}
function renderPlist() {
  const q = query.trim().toLowerCase();
  const list = state.merchants.filter(m => !q || (m.name + " " + (m.area || "") + " " + m.short + " " + (m.tags || []).join(" ")).toLowerCase().includes(q))
    .sort((a, b) => (b.active - a.active) || ((b.stats ? b.stats.offers : 0) - (a.stats ? a.stats.offers : 0)));
  setHtml($("plist"), list.slice(0, 150).map(m => '<button type="button" class="prow" data-pick="' + m.id + '"><span><i class="dot' + (m.active ? " on" : "") + '"></i>' + esc(m.name) + '<small>' + esc(m.area || m.short) + '</small></span><span class="d">' + (m.kind === "studio" ? m.rules.pointsMultiplier + "x" : m.rules.discountPct + "-" + (m.rules.maxDiscountPct ?? m.rules.discountPct) + "%") + '</span></button>').join("") +
    (list.length > 150 ? '<p class="hint">' + (list.length - 150) + ' more. Search to find them.</p>' : list.length ? "" : '<p class="hint">No match.</p>'));
}

/* ---------- Groups, demo views and the customer view ---------- */
let role = "pickme", groupId = null, AU = null, MIR = null;
const DAYNAME = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };
function groups() { return AU ? AU.auctions.filter(a => a.bids && a.bids.length) : []; }
function groupA() { return groupId ? groups().find(a => a.id === groupId) || null : null; }
function groupUntil(A) {
  const g = groups(), i = g.findIndex(a => a.id === A.id), newer = i > 0 ? g[i - 1] : null;
  return newer ? new Date(newer.startedAt).getTime() - 1000 : 0;
}
function renderGtabs() {
  const el = $("gtabs"), show = admin && role === "pickme" && view === "market" && page !== "audit";
  el.hidden = !show; if (!show) return;
  setHtml(el, '<span class="simctl"><button type="button" class="btn ghost placesbtn" id="placesBtn" aria-expanded="' + document.body.classList.contains("places-open") + '">Places (' + state.merchants.length.toLocaleString("en-US") + ')</button><button type="button" class="btn ghost placesbtn" id="reasonBtn" aria-expanded="' + document.body.classList.contains("reason-open") + '">Agent reasoning</button>' + (AU && AU.sim && AU.sim.running ? '<span class="simnote">Simulating...</span>' : '<button type="button" class="btn gold" id="simStart">Simulate a busy night</button>') +
    (AU && AU.sim && AU.sim.groups ? '<button type="button" class="btn ghost" id="simClear">Clear</button>' : "") + '</span>' +
    '<button type="button" class="gtab" data-group="" aria-selected="' + !groupId + '">All groups</button>' + groups().map(a => {
    const lead = leader(a), st = a.status === "booked" ? "won" : a.status === "idle" ? "" : "live";
    return '<button type="button" class="gtab" data-group="' + a.id + '" aria-selected="' + (groupId === a.id) + '"><i class="' + st + '"></i>' + a.party + ' &middot; ' + esc(a.dayName) + (a.bids[0] ? " " + esc(a.bids[0].time) : "") +
      (st === "won" && lead ? '<small>' + esc(lead.name) + '</small>' : st === "live" ? '<small>' + (STATUS[a.status] || "") + '</small>' : "") + (a.sim ? '<em class="simtag">SIMULATED</em>' : "") + '</button>';
  }).join(""));
}
function setGroup(id) {
  groupId = id || null;
  NET.hubs = {}; NET.pulses = []; traceSeen = new Set();
  $("colM").innerHTML = ""; delete $("colM").dataset.h;
  render();
}
function setRole(r) {
  role = r;
  document.querySelectorAll("[data-role]").forEach(b => b.setAttribute("aria-pressed", b.dataset.role === r));
  $("cust").hidden = r !== "customer";
  if (r === "pickme") return go("market");
  if (r === "owner") {
    const A = groupA() || groups()[0], lead = A && leader(A);
    const m = (lead && state.merchants.find(x => x.name === lead.name)) || state.merchants.find(x => x.active);
    return go("place", m && m.id);
  }
  render();
}
// The group chat, rebuilt from the group's auction and the log: what the friends saw on their phones
function threadHtml(A) {
  const g = groups(), i = g.findIndex(a => a.id === A.id), until = groupUntil(A), t0 = new Date(A.startedAt).getTime() - 90000;
  const src = AU ? AU.events : state.events, tagged = src.some(e => e.group === A.id);
  const ev = src.filter(e => { const at = new Date(e.at).getTime(); return tagged ? e.group === A.id : !e.group && at >= t0 && (!until || at <= until); });
  const find = (re) => ev.find(e => re.test(e.text));
  const out = (t) => '<div class="cv-b cv-out">' + esc(t) + '</div>';
  const pm = (t) => '<div class="cv-b cv-in">' + esc(t) + '</div>';
  let h = '<div class="cv-who">Friend</div>' + out((A.ask || "").replace(/^"|"$/g, "")) + '<div class="cv-who">PickMe</div>' + pm("On it...");
  const where = find(/Asked the group where/), picked = find(/^Group picked /), funnel = find(/^Checked [0-9]+ places/), yes = find(/^Group said yes/);
  if (where) {
    const n = (where.text.match(/^([0-9]+) of/) || [])[1];
    h += pm((n ? n + " spots" : "Lots of places") + " fit. Where?") + (picked ? out(picked.text.replace(/^Group picked /, "").replace(/ [(]best rated[)]/, "")) : "");
  } else if (funnel) {
    const m = funnel.text.match(/Checked ([0-9]+) places: ([0-9]+) fit the group, ([0-9]+) had tables/);
    h += pm((m ? m[1] + " checked → " + m[2] + " fit → " + m[3] + " open" : "Places lined up") + " Reply yes and they fight for you.") + (yes ? out("yes") : "");
  }
  h += '<div class="cv-gap"></div>';
  [...A.bids].sort((a, b) => a.n - b.n).forEach(b => {
    h += '<div class="cv-card"><small>#' + b.n + ' &middot; ' + esc(b.time) + '</small><b>' + esc(b.name) + '</b><span>' + (b.startDiscount ? b.startDiscount + "% off + " : "") + b.startPoints + 'x points</span></div>';
  });
  if (A.status !== "collecting") h += pm("They're bidding...");
  if (A.status === "voting" || A.status === "booked") {
    const lead = leader(A);
    h += '<div class="cv-card cv-fin"><small>FINAL OFFERS</small>' + [...A.bids].sort((a, b) => a.n - b.n).map(b => '<div class="' + (lead && b.n === lead.n ? "top" : "") + '"><span>' + b.n + " " + esc(b.name.length > 18 ? b.name.slice(0, 17) + "..." : b.name) + '</span><span>' + fmtDeal(b) + '</span></div>').join("") + '</div>';
    Object.values(A.votes || {}).forEach(v => { h += out(String(v)); });
  }
  if (A.status === "booked") { const w = leader(A); if (w) h += '<div class="cv-card cv-tk"><small>PICKME &middot; RESERVED</small><b>You&#39;re in.</b><span>' + esc(w.name) + ', ' + esc(A.dayName) + ' ' + esc(w.time) + '</span></div>'; }
  return h;
}
function mirrorHtml(M) {
  let h = "", last = "";
  (M.lines || []).forEach(l => {
    const me = l.who !== "PickMe";
    if (l.who !== last) h += '<div class="cv-who"' + (me ? ' style="align-self:flex-end;margin-right:12px"' : "") + '>' + esc(l.who) + '</div>';
    last = l.who;
    if (l.image) h += '<img class="cv-img" src="' + esc(l.image) + '" alt="">';
    if (l.text && (!l.image || l.text.length < 200)) h += '<div class="cv-b ' + (me ? "cv-out" : "cv-in") + '">' + esc(l.text) + '</div>';
  });
  return h || '<p style="color:#8E8E93;font-size:13px;text-align:center;margin-top:40px">Paired. New messages show up here.</p>';
}
function pairBox() {
  if (MIR && MIR.paired) return '<div class="cv-pair"><span>Live from your phone</span><button type="button" class="btn ghost" id="pairStop">Stop</button></div>';
  return '<div class="cv-pair"><span>Text &quot;@PickMe pair&quot; in your group, then type the code</span><input id="pairCode" inputmode="numeric" maxlength="4" placeholder="0000" autocomplete="off"><button type="button" class="btn gold" id="pairGo">Pair</button></div>';
}
function renderCustomer() {
  const g = groups(), mirrorOn = MIR && MIR.paired, own = mirrorOn ? (MIR.liveId && g.find(a => a.id === MIR.liveId)) || (live && !live.sim ? live : null) : null, A = own || groupA() || g.find(a => !a.sim) || g[0] || live; // paired: always the paired chat's own group, never a simulated one
  setHtml($("where"), "<b>Customer</b><span>What the group sees</span>");
  setHtml($("headAct"), "");
  const inp = $("pairCode"), typed = inp ? inp.value : "", focused = inp && document.activeElement === inp;
  const keep = () => { const n = $("pairCode"); if (n && typed) n.value = typed; if (n && focused) n.focus(); };
  const mirror = MIR && MIR.paired;
  if (!A || !A.bids || !A.bids.length) {
    if (mirror) { setHtml($("cust"), '<div class="cv-phone"><div class="cv-screen"><div class="cv-top">The group <span class="cv-live">LIVE</span><small>' + (MIR.people || 0) + ' people &middot; iMessage</small></div><div class="cv-thread" id="thread">' + mirrorHtml(MIR) + '</div></div></div><div class="cv-side">' + pairBox() + '</div>'); }
    else setHtml($("cust"), '<div class="cv-side" style="grid-column:1/3"><p class="cv-cap">No group yet. Tag @PickMe in a group chat, then come back.</p>' + pairBox() + '</div>');
    keep(); const th0 = $("thread"); if (th0) th0.scrollTop = th0.scrollHeight; return;
  }
  const w = leader(A), booked = A.status === "booked";
  const ticket = '<div class="cv-tkt"><div class="cv-tkl"><small>PICKME &middot; ' + (booked ? "RESERVED" : "LIVE") + '</small><h3>' + (booked ? "YOU&#39;RE IN." : "THEY&#39;RE FIGHTING FOR YOU.") + '</h3>' +
    '<p>' + (booked && w ? esc(w.name) : "Party of " + A.party) + '</p><p style="font-weight:700;font-size:18px;opacity:.85">' + esc(DAYNAME[A.dayName] || A.dayName) + (booked && w && w.perk ? " &middot; " + esc(w.perk) : "") + '</p></div>' +
    '<div class="cv-tkr"><b>' + (booked ? "WON" : "LIVE") + '</b><span>' + (booked ? "the bidding" : "bidding now") + '</span></div></div>';
  const top = mirror ? 'The group <span class="cv-live">LIVE</span><small>' + (MIR.people || 0) + ' people &middot; iMessage</small>' : 'The group<small>' + (A.party) + ' people &middot; iMessage</small>';
  setHtml($("cust"), '<div class="cv-phone"><div class="cv-screen"><div class="cv-top">' + top + '</div><div class="cv-thread" id="thread">' + (mirror ? mirrorHtml(MIR) : threadHtml(A)) + '</div></div></div><div class="cv-side">' + ticket + '<p class="cv-cap">' + (A.sim ? "Simulated group. No real booking was made." : booked ? (state.bookingMode === "live" ? "Booked through Bilt. Nobody had to call." : "Demo booking. No real reservation was made.") : "Places are outbidding each other for this group right now.") + '</p>' + pairBox() + '</div>');
  keep();
  const th = $("thread"); if (th) th.scrollTop = th.scrollHeight;
}

async function pairNow() {
  const n = $("pairCode"), code = n ? n.value.trim() : "";
  if (!/^[0-9]{4}$/.test(code)) { toast("Type the 4-digit code PickMe texted"); return; }
  try { await api("/api/mirror/pair", { method: "POST", body: JSON.stringify({ code }) }); n.value = ""; toast("Paired. Your chat shows up in the phone."); MIR = await api("/api/mirror").catch(() => MIR); render(); }
  catch (e) { toast(e.message); }
}

/* ---------- Audit log ---------- */
let page = "main", audit = null, auditFilter = "all", auditQuery = "";
const KIND = (e) => e.type === "agent" ? (e.text.charAt(0) === "↑" ? "raise" : "decision") : e.type;
const KIND_LABEL = { request: "Group asked", offer: "Offer sent", raise: "Raised", decision: "Held or passed", win: "Booked", whop: "Whop", info: "Info", change: "Setting changed" };
const FILTERS = [["all", "All"], ["request", "Group requests"], ["bids", "Offers and raises"], ["win", "Bookings"], ["change", "Setting changes"], ["other", "Other"]];
function inFilter(e) {
  const k = KIND(e);
  if (auditFilter === "all") return true;
  if (auditFilter === "bids") return k === "offer" || k === "raise" || k === "decision";
  if (auditFilter === "other") return k === "info" || k === "whop";
  return k === auditFilter;
}
function renderAudit() {
  const box = $("audit");
  if (!box.querySelector(".filters")) {
    box.innerHTML = '<h2 class="big">Audit log</h2><p class="hint">Everything that happened, newest first: what groups asked, every offer and raise with the agent’s reason, bookings, and every setting change.</p>' +
      '<div class="filters">' + FILTERS.map(f => '<button type="button" data-filter="' + f[0] + '" aria-pressed="' + (auditFilter === f[0]) + '">' + f[1] + '</button>').join("") +
      '<input type="search" id="auditSearch" placeholder="Search the log" aria-label="Search the log" value="' + esc(auditQuery) + '"></div><div id="auditRows"></div>';
  }
  box.querySelectorAll("[data-filter]").forEach(b => b.setAttribute("aria-pressed", b.dataset.filter === auditFilter));
  const q = auditQuery.trim().toLowerCase();
  const list = (audit ? audit.events : []).filter(inFilter).filter(e => !q || (e.text + " " + (e.place || "")).toLowerCase().includes(q));
  const showPlace = admin && view === "market";
  setHtml($("auditRows"), list.length ? '<table><thead><tr><th>Time</th><th>What</th>' + (showPlace ? "<th>Place</th>" : "") + '<th>Details</th></tr></thead><tbody>' + list.map(e => {
    const k = KIND(e), d = new Date(e.at);
    return '<tr><td class="t">' + d.toLocaleDateString([], { month: "short", day: "numeric" }) + " " + d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" }) + '</td><td><span class="tag ' + k + '">' + (KIND_LABEL[k] || k) + '</span></td>' +
      (showPlace ? '<td>' + esc(e.place || "") + '</td>' : "") + '<td>' + esc(e.text) + '</td></tr>';
  }).join("") + '</tbody></table><p class="hint" style="margin-top:8px">' + plural(list.length, "entry", "entries") + '. The log keeps the latest 500.</p>' : '<p class="empty">Nothing here yet.</p>');
}
function setPage(p) {
  page = p;
  document.querySelectorAll("[data-page]").forEach(b => b.setAttribute("aria-selected", b.dataset.page === p));
  $("audit").hidden = p !== "audit"; $("cols").hidden = p === "audit"; $("strip").hidden = p === "audit" || !(admin && view === "market");
  load();
}

/* ---------- Load loop ---------- */
function render() {
  const custOn = admin && role === "customer";
  $("cust").hidden = !custOn; $("cols").hidden = custOn || page === "audit"; $("demo").hidden = !admin;
  document.querySelector(".tabs").hidden = custOn;
  if (custOn) { $("strip").hidden = true; $("gtabs").hidden = true; $("audit").hidden = true; $("backBtn").hidden = true; renderCustomer(); return; }
  renderGtabs();
  if (!(admin && view === "market")) { $("cols").classList.remove("focus", "mk"); NET.focus = false; document.body.classList.remove("places-open", "reason-open"); }
  $("cols").classList.toggle("two", !(admin && view === "market"));
  const A = L();
  const on = !!(A && A.bids && A.bids.length && A.status !== "booked" && A.status !== "idle");
  $("liveDot").classList.toggle("on", on); $("liveDot").hidden = !on;
  $("backBtn").hidden = !(admin && view === "place");
  if (page === "audit") { if (admin && view === "market") setHtml($("where"), "<b>Overview</b>"); else if (cur()) setHtml($("where"), "<b>" + esc(cur().name) + "</b>"); renderAudit(); return; }
  if (admin && view === "market") renderMarket(); else renderPlace();
}
function go(v, id) {
  view = v; if (id) selectedId = id;
  if (page === "audit") { page = "main"; document.querySelectorAll("[data-page]").forEach(b => b.setAttribute("aria-selected", b.dataset.page === "main")); $("audit").hidden = true; $("cols").hidden = false; }
  rulesSig = ""; prevBids = {}; seenFeed = null; lastWins = null; raceA = null;
  ["strip", "colL", "colM", "colR", "headAct"].forEach(x => { $(x).innerHTML = ""; delete $(x).dataset.h; delete $(x).dataset.sig; });
  load();
}
async function load() {
  try {
    const keepRules = pending ? Object.fromEntries(state.merchants.map(x => [x.id, x.rules])) : null;
    state = await api("/api/state");
    if (keepRules) state.merchants.forEach(x => { if (keepRules[x.id]) x.rules = keepRules[x.id]; });
    online(true);
    try { $("howto").hidden = !!localStorage.getItem("pickme_howto") || !!(state.me && state.me.admin); } catch (_) {}
    $("signin").classList.remove("show");
    admin = !!(state.me && state.me.admin);
    document.querySelectorAll(".admin-only").forEach(el => el.hidden = !admin);
    if (!admin) view = "place";
    else if (!load.started) { view = "market"; }
    load.started = true;
    if (!selectedId || !state.merchants.some(m => m.id === selectedId)) selectedId = state.merchants.length && !admin ? state.merchants[0].id : selectedId;
    $("mode").innerHTML = state.bookingMode === "live" ? "Bookings <b>live on Bilt</b>" : "Bookings <b>demo mode</b>"; $("mode").classList.toggle("live", state.bookingMode === "live");
    $("me").innerHTML = state.me && state.me.email ? esc(state.me.name || state.me.email) + ' &middot; <a href="/auth/logout">Sign out</a>' : "";
    if (page === "audit") { audit = await api("/api/audit" + (admin && view === "place" && selectedId ? "?id=" + encodeURIComponent(selectedId) : "")).catch(() => null); render(); return; }
    if (admin && (view === "market" || role === "customer")) { [market, live, AU, MIR] = await Promise.all([api("/api/results").catch(() => null), api("/api/live").catch(() => null), api("/api/auctions").catch(() => AU), role === "customer" ? api("/api/mirror").catch(() => MIR) : MIR]); }
    else if (admin) { [mine, live] = await Promise.all([api("/api/mine?id=" + encodeURIComponent(selectedId || "")).catch(() => null), api("/api/live").catch(() => null)]); }
    else { mine = await api("/api/mine").catch(() => null); }
    render();
  } catch (e) {
    if (/sign in|key/i.test(e.message)) { $("signin").classList.add("show"); return; }
    if (/fetch|network|Failed|load/i.test(e.message)) { online(false); return; }
    $("mode").textContent = e.message;
  }
}

/* ---------- Changes ---------- */
// Deal edits feel instant: the page updates before the server answers, the changed line flashes,
// "Saved" confirms it, and Undo puts the old value back. If the save fails, it rolls back.
let pending = 0;
const BULLET = { minParty: "who", discountPct: "open", pointsMultiplier: "open", maxDiscountPct: "max", maxPointsMultiplier: "max", slowNights: "slow", days: "slow", perk: "perk" };
function localRules(r, patch) {
  const n = { ...r, ...patch };
  const lim = { discountPct: [0, 50], maxDiscountPct: [0, 60], pointsMultiplier: [1, 10], maxPointsMultiplier: [1, 10], minParty: [2, 20], capPerNight: [1, 10] };
  for (const k in lim) if (typeof n[k] === "number") n[k] = Math.min(lim[k][1], Math.max(lim[k][0], n[k]));
  n.maxDiscountPct = Math.max(n.maxDiscountPct ?? n.discountPct, n.discountPct);
  n.maxPointsMultiplier = Math.max(n.maxPointsMultiplier ?? n.pointsMultiplier, n.pointsMultiplier);
  return n;
}
function saveState(t) { const el = $("saveState"); if (el) { el.textContent = t; el.className = "saved" + (t ? " on" : ""); } }
async function saveRules(patch, msg, isUndo) {
  const m = cur(); if (!m) return;
  const before = { ...m.rules };
  m.rules = localRules(m.rules, patch);
  pending++; render(); saveState("Saving");
  const keys = [...new Set(Object.keys(patch).map(k => BULLET[k]).filter(Boolean))];
  keys.forEach(k => { const li = document.querySelector('ul.deal li[data-k="' + k + '"]'); if (li && !CALM) { li.classList.remove("chg"); void li.offsetWidth; li.classList.add("chg"); } });
  try {
    const out = await api("/api/merchants/" + m.id, { method: "PATCH", body: JSON.stringify({ rules: patch }) });
    pending--; Object.assign(m, out); saveState("Saved"); setTimeout(() => saveState(""), 1800);
    const undo = {}; Object.keys(patch).forEach(k => undo[k] = before[k]);
    toast(msg || "Saved", isUndo ? null : { label: "Undo", run: () => saveRules(undo, "Undone", true) });
    render();
  } catch (e) {
    pending--; m.rules = before; render(); saveState(""); toast("Couldn't save: " + e.message);
  }
}
document.addEventListener("click", async (ev) => {
  const el = ev.target;
  const pg = el.closest("[data-page]"); if (pg) return setPage(pg.dataset.page);
  const fl = el.closest("[data-filter]"); if (fl) { auditFilter = fl.dataset.filter; return renderAudit(); }
  if (el.closest("#bPlay")) return playBars();
  if (el.closest("#simStart")) { const r = await api("/api/sim/start", { method: "POST", body: "{}" }).catch(e => ({ note: e.message })); toast(r.started ? "Simulating a busy night. Made-up groups, no real bookings." : (r.note || "Couldn't start")); groupId = null; return load(); }
  if (el.closest("#reasonBtn")) { popTop(); document.body.classList.remove("places-open"); const o = document.body.classList.toggle("reason-open"); syncPop(); return; }
  if (document.body.classList.contains("reason-open") && !el.closest("#colR")) { document.body.classList.remove("reason-open"); syncPop(); }
  if (el.closest("#placesBtn")) { popTop(); document.body.classList.remove("reason-open"); syncPop(); const o = document.body.classList.toggle("places-open"); el.closest("#placesBtn").setAttribute("aria-expanded", o); if (o) { const q = $("placeSearch"); if (q) q.focus(); } return; }
  if (document.body.classList.contains("places-open") && !el.closest("#colL")) { document.body.classList.remove("places-open"); const pb = $("placesBtn"); if (pb) pb.setAttribute("aria-expanded", "false"); }
  if (el.closest("#pairGo")) return pairNow();
  if (el.closest("#pairFriends")) { const b = el.closest("#pairFriends"); b.disabled = true; const r = await api("/api/mirror/friends", { method: "POST", body: "{}" }).catch(e => ({ did: e.message })); b.disabled = false; toast(r.did || "Done"); return load(); }
  if (el.closest("#pairStop")) { await api("/api/mirror/stop", { method: "POST", body: "{}" }).catch(() => null); MIR = null; toast("Stopped. That chat isn't shown or recorded anymore."); return load(); }
  if (el.closest("#simClear")) { await api("/api/sim/clear", { method: "POST", body: "{}" }).catch(() => null); toast("Simulation cleared"); groupId = null; NET.hubs = {}; return load(); }
  const rl = el.closest("[data-role]"); if (rl) return setRole(rl.dataset.role);
  const gt = el.closest("[data-group]:not(.days):not(.seg)"); if (gt) return setGroup(gt.dataset.group); // day buttons and the raise switch also carry data-group
  const pick = el.closest("[data-pick]"); if (pick) { role = "owner"; document.querySelectorAll("[data-role]").forEach(b => b.setAttribute("aria-pressed", b.dataset.role === "owner")); return go("place", pick.dataset.pick); }
  if (el.closest("#backBtn")) return setRole("pickme");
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
document.addEventListener("input", (ev) => { if (ev.target.id === "placeSearch") { query = ev.target.value; renderPlist(); } if (ev.target.id === "auditSearch") { auditQuery = ev.target.value; renderAudit(); } });
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Enter" && ev.target && ev.target.id === "pairCode") { ev.preventDefault(); pairNow(); return; }
  if (ev.key === "Escape") { closeCheckout(); document.body.classList.remove("places-open", "reason-open"); syncPop(); const pb = $("placesBtn"); if (pb) pb.setAttribute("aria-expanded", "false"); }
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
$("howtoX").addEventListener("click", () => { $("howto").hidden = true; try { localStorage.setItem("pickme_howto", "1"); } catch (_) {} });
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

// Poll faster while an auction is running, so the race glides
async function loop() { await load(); const A = L(); const hot = A && A.bids && A.bids.length && (A.status === "bidding" || A.status === "collecting"); setTimeout(loop, hot ? 1500 : 3000); }
loop();
</script>
<script>${dockScript}</script>
</body>
</html>`;
