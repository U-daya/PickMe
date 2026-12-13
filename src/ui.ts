// Shared look for every page: the self-hosted fonts and the pinned "Click here to try PickMe" bar.
import { WEB_FONTS } from "./font-data.js";

// Fonts are served from /fonts/<name>.woff2 (see app.ts), so no Google Fonts request
export const fontCss = /* css */ `
  @font-face { font-family: "Anton"; font-weight: 400; font-display: swap; src: url(/fonts/anton-400.woff2) format("woff2"); }
  @font-face { font-family: "Inter Tight"; font-weight: 500; font-display: swap; src: url(/fonts/inter-tight-500.woff2) format("woff2"); }
  @font-face { font-family: "Inter Tight"; font-weight: 700; font-display: swap; src: url(/fonts/inter-tight-700.woff2) format("woff2"); }
  @font-face { font-family: "Inter Tight"; font-weight: 800; font-display: swap; src: url(/fonts/inter-tight-800.woff2) format("woff2"); }
  @font-face { font-family: "DM Mono"; font-weight: 400; font-display: swap; src: url(/fonts/dm-mono-400.woff2) format("woff2"); }
  @font-face { font-family: "DM Mono"; font-weight: 500; font-display: swap; src: url(/fonts/dm-mono-500.woff2) format("woff2"); }
`;
export const fontPreload = `<link rel="preload" href="/fonts/anton-400.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/inter-tight-500.woff2" as="font" type="font/woff2" crossorigin>`;
export const fontFile = (name: string) => WEB_FONTS[name] ? Buffer.from(WEB_FONTS[name], "base64") : null;

// The iMessage compose bar, pinned bottom middle on every page.
// Phone: opens Messages to PickMe with "dinner tuesday?" typed. Laptop: a sheet with a QR code.
export const dockCss = /* css */ `
  .dock { position: fixed; left: 50%; bottom: max(18px, env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: 90; display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 30px; background: rgba(20, 20, 22, .62); backdrop-filter: blur(18px) saturate(1.4); -webkit-backdrop-filter: blur(18px) saturate(1.4); box-shadow: 0 12px 30px -12px rgba(0, 0, 0, .55); text-decoration: none; font-family: "Inter Tight", system-ui, sans-serif; }
  .dock .plus { width: 36px; height: 36px; border-radius: 50%; background: rgba(255, 255, 255, .16); display: grid; place-items: center; flex-shrink: 0; }
  .dock .field { width: min(420px, calc(100vw - 110px)); height: 38px; border: 1px solid rgba(255, 255, 255, .42); border-radius: 19px; display: flex; align-items: center; justify-content: space-between; padding: 0 4px 0 15px; color: #FFFFFF; font-size: 17px; font-weight: 500; background: rgba(255, 255, 255, .06); }
  .dock .send { width: 30px; height: 30px; border-radius: 50%; background: #0A84FF; display: grid; place-items: center; flex-shrink: 0; }
  .dock:hover .send { background: #2B95FF; }
  .dock:focus-visible { outline: 3px solid #0A84FF; outline-offset: 3px; }
  .qr-sheet { position: fixed; inset: 0; z-index: 100; display: none; place-items: center; background: rgba(0, 0, 0, .55); font-family: "Inter Tight", system-ui, sans-serif; }
  .qr-sheet.open { display: grid; }
  .qr-card { background: #FFFFFF; color: #111; border-radius: 22px; padding: 26px 28px 22px; width: min(340px, calc(100vw - 40px)); text-align: center; }
  .qr-card img { width: 220px; height: 220px; display: block; margin: 6px auto 14px; }
  .qr-card h2 { font: 400 30px/1 "Anton", sans-serif; text-transform: uppercase; margin: 0 0 6px; letter-spacing: .01em; }
  .qr-card p { margin: 0 0 4px; font-size: 15px; color: #444; }
  .qr-card .num { font-weight: 700; color: #111; font-size: 17px; margin-top: 8px; }
  .qr-card button { margin-top: 16px; font: inherit; font-weight: 700; border: 0; background: #F2F2F7; border-radius: 12px; padding: 10px 18px; cursor: pointer; }
`;

export const dockHtml = /* html */ `
  <a class="dock" id="try-dock" href="/try" aria-label="Click here to try PickMe">
    <span class="plus" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 2v12M2 8h12" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg></span>
    <span class="field"><span>Click here to try PickMe</span><span class="send" aria-hidden="true"><svg width="14" height="16" viewBox="0 0 14 16"><path d="M7 14V2M2 7l5-5 5 5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span>
  </a>
  <div class="qr-sheet" id="qr-sheet" role="dialog" aria-modal="true" aria-labelledby="qr-h">
    <div class="qr-card">
      <h2 id="qr-h">Try PickMe</h2>
      <p>Scan with your phone's camera. It opens Messages with your first plan typed.</p>
      <img src="/public/qr.svg" alt="QR code that opens a text to PickMe">
      <p>Or text PickMe at</p><p class="num" id="qr-num"></p>
      <button type="button" id="qr-close">Close</button>
    </div>
  </div>`;

export const dockScript = /* js */ `
(function () {
  var dock = document.getElementById("try-dock"), sheet = document.getElementById("qr-sheet");
  if (!dock) return;
  var phone = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  fetch("/public/try").then(function (r) { return r.json(); }).then(function (t) {
    if (!t || !t.number) return;
    document.getElementById("qr-num").textContent = t.pretty || t.number;
    if (phone) dock.href = /Android/i.test(navigator.userAgent) ? t.smsAndroid : t.smsIos;
  }).catch(function () {});
  dock.addEventListener("click", function (e) {
    if (phone) return; // phones follow the sms: link
    e.preventDefault(); sheet.classList.add("open"); document.getElementById("qr-close").focus();
  });
  function close() { sheet.classList.remove("open"); dock.focus(); }
  document.getElementById("qr-close").addEventListener("click", close);
  sheet.addEventListener("click", function (e) { if (e.target === sheet) close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && sheet.classList.contains("open")) close(); });
})();
`;

// What the bar links to. The number comes from SENDBLUE_FROM_NUMBER.
export function tryLinks() {
  const raw = (process.env.SENDBLUE_FROM_NUMBER ?? "").trim();
  const number = raw ? (raw.startsWith("+") ? raw : "+" + raw.replace(/\D/g, "")) : "";
  const body = encodeURIComponent("@PickMe dinner tuesday?");
  const d = number.replace(/\D/g, "");
  const pretty = d.length === 11 && d.startsWith("1") ? `(${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7)}` : number;
  return { number, pretty, smsIos: `sms:${number}&body=${body}`, smsAndroid: `sms:${number}?body=${body}` };
}

// The logo: the P of PICKME is an auction bidding paddle (round face with a number, a wooden handle with a taped grip).
// The face colour is --paddle (red by default).
export const logoSvg = `<svg class="paddle" viewBox="0 0 24 40" aria-hidden="true"><rect x="1.5" y="12" width="7" height="28" rx="2" fill="#C8961E"/><rect x="1.5" y="31" width="7" height="9" rx="2" fill="#2A1702"/><path d="M1.5 31.5h7M1.5 34.5h7M1.5 37.5h7" stroke="#C8961E" stroke-width=".7"/><path d="M1.5 3a3 3 0 0 1 3-3H12a11.5 11.5 0 0 1 0 23H4.5a3 3 0 0 1-3-3Z" fill="var(--paddle, #D93B24)"/><path d="M4 2.5H12a9 9 0 0 1 0 18H4Z" fill="none" stroke="#FFC21A" stroke-width=".9" opacity=".7"/><text x="12.2" y="17.2" text-anchor="middle" font-family="Anton, sans-serif" font-size="13" fill="#FFC21A">1</text></svg>`;
