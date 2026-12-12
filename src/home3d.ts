// The home page's moving parts, loaded as one module after GSAP:
// - the golden ticket in the hero (three.js): studio-lit gold foil, tilts toward the mouse, turns a little on scroll
// - "How it works": the same ticket flips over at each scroll step and shows that step on its face
// - the live board: split-flap place names, bids changing, groups claiming tables, countdowns
// Everything checks for reduced motion and WebGL first; without them the page stays still and readable.
export const homeModule = /* js */ `
import * as THREE from "three";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function webglOK() { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }
const GL = webglOK();

await Promise.all(['400 100px "Anton"', '700 40px "Inter Tight"', '500 40px "Inter Tight"'].map((f) => document.fonts.load(f).catch(() => {})));

// ---------- The ticket's face, drawn like engraved gold foil ----------
const TW = 3.4, TH = 1.9;
const CW = 2048, CH = Math.round(2048 * TH / TW);
function face(kind) {
  const c = document.createElement("canvas"); c.width = CW; c.height = CH; const g = c.getContext("2d");
  const lg = g.createLinearGradient(0, 0, CW, CH); lg.addColorStop(0, "#F2C452"); lg.addColorStop(.5, "#D49A22"); lg.addColorStop(1, "#B07A12");
  g.fillStyle = lg; g.fillRect(0, 0, CW, CH);
  for (let i = 0; i < 1100; i++) { g.fillStyle = "rgba(" + (Math.random() < .5 ? "255,230,160" : "120,80,10") + "," + (Math.random() * .05).toFixed(3) + ")"; g.fillRect(0, Math.random() * CH, CW, 1 + Math.random() * 2); }
  g.strokeStyle = "rgba(60,35,5,.5)"; g.setLineDash([14, 14]); g.lineWidth = 5; g.beginPath(); g.moveTo(CW * .68, 60); g.lineTo(CW * .68, CH - 60); g.stroke(); g.setLineDash([]);
  const T = (text, x, y, font) => { g.font = font; g.textBaseline = "alphabetic"; g.fillStyle = "rgba(255,238,190,.38)"; g.fillText(text, x + 3, y + 3); g.fillStyle = "#2A1702"; g.fillText(text, x, y); };
  const L = { hero: ["RESERVED", "YOU'RE IN.", "Tuesday  ·  Dessert on the house", "WON", "the bidding"],
    ask: ["THE ASK", "DINNER TUESDAY?", "Sent to the group chat", "ASKED", "the group"],
    bids: ["LIVE BIDS", "", "", "BIDDING", "for you"],
    offer: ["NEW OFFER", "SABLE WANTS YOU.", "Dessert for the table  ·  Bilt points", "OFFER", "just in"] }[kind];
  T("PICKME  ·  " + L[0], 110, 200, '400 64px "Anton"');
  if (kind === "bids") {
    [["SABLE", .92], ["NONNA VEE", .74], ["HOLLIS BAR", .5]].forEach(([n, f], i) => {
      const y = 360 + i * 210; T(n, 110, y, '400 104px "Anton"');
      g.fillStyle = "rgba(42,23,2,.22)"; g.fillRect(110, y + 40, 1200, 26); g.fillStyle = "#2A1702"; g.fillRect(110, y + 40, 1200 * f, 26);
    });
  } else {
    T(L[1], 100, 560, (kind === "hero" ? "400 260px" : "400 180px") + ' "Anton"');
    T(L[2], 110, 710, '700 64px "Inter Tight"');
  }
  T(L[3], CW * .74, 430, '400 150px "Anton"');
  T(L[4], CW * .745, 520, '700 50px "Inter Tight"');
  return c;
}

// ---------- A small photo studio for reflections ----------
function studio(renderer, floorColor) {
  const pm = new THREE.PMREMGenerator(renderer), env = new THREE.Scene(); env.background = new THREE.Color(0x1a0a06);
  const box = (w, h, x, y, z, p, col = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(p), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  box(7, 3, -5, 4.5, 4.5, 6); box(1.6, 9, 6.5, .5, 1.5, 3); box(9, 1.2, 0, 7, -3, 2); box(14, 14, 0, -9, 0, .6, floorColor);
  return pm.fromScene(env, 0).texture;
}

// ---------- The ticket: notched gold body with a printed face on each side ----------
function ticketShape() {
  const w = TW, h = TH, r = .16, n = .24, s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, -n); s.absarc(w / 2, 0, n, -Math.PI / 2, Math.PI / 2, true); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, n); s.absarc(-w / 2, 0, n, Math.PI / 2, -Math.PI / 2, true); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}
function makeTicket(renderer) {
  const group = new THREE.Group(), shape = ticketShape(), D = .06, B = .025;
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: true, bevelThickness: B, bevelSize: B, bevelSegments: 6, curveSegments: 32 }).center(),
    new THREE.MeshPhysicalMaterial({ color: 0xB8861A, metalness: 1, roughness: .2 }));
  group.add(body);
  const tex = (canvas) => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.repeat.set(1 / TW, 1 / TH); t.offset.set(.5, .5); return t; };
  const faceMat = () => new THREE.MeshPhysicalMaterial({ metalness: .3, roughness: .4, clearcoat: .7, clearcoatRoughness: .12, polygonOffset: true, polygonOffsetFactor: -2 });
  const front = new THREE.Mesh(new THREE.ShapeGeometry(shape, 32), faceMat()); front.position.z = D / 2 + B + .002;
  const back = new THREE.Mesh(new THREE.ShapeGeometry(shape, 32), faceMat()); back.rotation.y = Math.PI; back.position.z = -(D / 2 + B + .002);
  group.add(front, back);
  const cache = {};
  const set = (mesh, kind) => { if (mesh.userData.kind === kind) return; cache[kind] ??= tex(face(kind)); mesh.material.map = cache[kind]; mesh.material.needsUpdate = true; mesh.userData.kind = kind; };
  return { group, setFront: (k) => set(front, k), setBack: (k) => set(back, k) };
}
function softShadow(color) {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, color); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.scale.set(1, .35, 1); return m;
}
function stage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.environment = studio(renderer, 0xE5432C);
  const camera = new THREE.PerspectiveCamera(26, 1, .1, 100);
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, w < 760 ? 1.6 : 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  return { renderer, scene, camera, size };
}

// ---------- Hero ----------
const heroCanvas = document.getElementById("hero-gl");
if (heroCanvas && GL) {
  document.documentElement.classList.add("gl");
  const S = stage(heroCanvas), t = makeTicket(S.renderer); t.setFront("hero"); t.setBack("hero");
  S.scene.add(t.group); const sh = softShadow("rgba(60,10,0,.55)"); sh.position.y = -1.7; S.scene.add(sh);
  const mobile = () => innerWidth <= 760;
  function place() {
    S.size();
    // On phones the ticket sits higher and smaller, above the chat bubbles
    // Phones: smaller, and lifted into the top third so it sits above the chat bubbles
    const z = mobile() ? 20 : 9, lift = mobile() ? -0.18 * 2 * z * Math.tan(13 * Math.PI / 180) : 0;
    S.camera.position.set(0, lift, z); S.camera.lookAt(0, lift, 0);
    t.group.position.set(mobile() ? 0 : .55, mobile() ? 0 : .1, 0); sh.position.set(t.group.position.x, t.group.position.y - 1.75, 0);
  }
  const p = { x: 0, y: 0, tx: 0, ty: 0 }; let scrollT = 0, dirty = true;
  addEventListener("pointermove", (e) => { if (reduce) return; p.tx = e.clientX / innerWidth - .5; p.ty = e.clientY / innerHeight - .5; });
  addEventListener("scroll", () => { scrollT = Math.min(1, scrollY / innerHeight); dirty = true; }, { passive: true });
  addEventListener("resize", () => { place(); dirty = true; });
  place();
  (function frame() {
    p.x += (p.tx - p.x) * .07; p.y += (p.ty - p.y) * .07;
    const moving = Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > .0005;
    if (moving || dirty) {
      t.group.rotation.set(-.28 + p.y * .25 + (reduce ? 0 : scrollT * .25), -.42 + p.x * .45 + (reduce ? 0 : scrollT * .6), .12);
      if (heroCanvas.getBoundingClientRect().bottom > 0) S.renderer.render(S.scene, S.camera);
      dirty = false;
    }
    requestAnimationFrame(frame);
  })();
}

// ---------- How it works: the ticket flips once per step ----------
const how = document.getElementById("how");
if (how && GL && !reduce && window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  how.classList.add("live");
  const canvas = document.getElementById("how-gl"), S = stage(canvas), t = makeTicket(S.renderer);
  S.scene.add(t.group); const sh = softShadow("rgba(60,10,0,.5)"); sh.position.y = -1.75; S.scene.add(sh);
  const KINDS = ["ask", "offer", "bids", "hero"]; // matches the four step texts
  const steps = [...how.querySelectorAll(".step")], bars = [...how.querySelectorAll(".progress i")];
  const note = document.getElementById("how-note"), noteT = document.getElementById("how-note-t");
  const NOTES = ["Text your group like normal.", "Places send real deals from open tables on Bilt.", "Their agents outbid each other with discounts and points.", "Vote with one reply. It's booked."];
  const mobile = () => innerWidth <= 760;
  function place() {
    S.size();
    // Phones: the ticket sits just under the middle, below the step text and above the bubble
    const z = mobile() ? 20 : 9.5, drop = mobile() ? 0.09 * 2 * z * Math.tan(13 * Math.PI / 180) : 0;
    S.camera.position.set(0, drop, z); S.camera.lookAt(0, drop, 0); t.group.position.set(mobile() ? 0 : .9, 0, 0); sh.position.x = t.group.position.x;
  }
  place(); addEventListener("resize", () => { place(); render(state.u); });
  function stepPos(u) { const k = Math.floor(u), f = u - k; if (k >= 3) return 3; let x = Math.min(1, Math.max(0, (f - .42) / .58)); x = x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; return k + x; }
  let shown = -1, noted = -1;
  function render(u) {
    const s = stepPos(u), bob = Math.sin((s % 1) * Math.PI);
    // Even steps show on the front, odd steps on the back; each side gets its next step while it faces away
    t.setFront(KINDS[Math.min(2, 2 * Math.round(s / 2))]);
    t.setBack(KINDS[Math.min(3, Math.max(1, 2 * Math.round((s - 1) / 2) + 1))]);
    t.group.rotation.set(-.22 - .12 * bob, -.35 + Math.PI * s, .08 - .06 * bob);
    t.group.position.y = .12 * bob;
    const step = Math.min(3, Math.round(s)), done = u > 3.6;
    const show = done ? 4 : step;
    if (show !== shown) { steps.forEach((el, i) => el.classList.toggle("on", i === show)); bars.forEach((b, i) => b.classList.toggle("on", i <= step)); shown = show; }
    if (step !== noted) { note.classList.remove("shown"); setTimeout(() => { noteT.textContent = NOTES[step]; note.classList.add("shown"); }, 160); noted = step; }
    note.style.opacity = done ? 0 : 1;
    S.renderer.render(S.scene, S.camera);
  }
  const state = { u: 0 }; render(0);
  gsap.to(state, { u: 4, ease: "none", onUpdate: () => render(state.u),
    scrollTrigger: { trigger: how, start: "top top", end: () => "+=" + Math.round(innerHeight * 3.8), pin: how.querySelector(".how-stage"), scrub: .7, anticipatePin: 1, invalidateOnRefresh: true,
      snap: /[?&]nosnap/.test(location.search) ? false : { snapTo: [.2 / 4, 1.2 / 4, 2.2 / 4, 3.2 / 4, 1], duration: { min: .2, max: .6 }, delay: .1, ease: "power2.out", inertia: false } } });
}

// ---------- The live board ----------
const board = document.getElementById("board");
if (board && !reduce) {
  const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ&";
  const PLACES = { DINNER: ["SABLE", "NONNA VEE", "MARROW ROOM", "LITTLE SAINT"], DRINKS: ["HOLLIS BAR", "NIGHTJAR", "THE LOW ROOM"], BRUNCH: ["LITTLE SAINT", "EARLY BIRD"], SPIN: ["RHYTHM RIDE", "CADENCE"], BARRE: ["HUDSON BARRE", "TUCK STUDIO"] };
  const BIDS = { DINNER: ["25% OFF + DESSERT", "RENT CREDIT", "CHEF'S TABLE", "5X BILT POINTS", "20% OFF"], DRINKS: ["FIRST ROUND FREE", "3X BILT POINTS", "RENT CREDIT"], BRUNCH: ["FREE MIMOSAS", "20% OFF"], SPIN: ["5X BILT POINTS", "FREE SMOOTHIES"], BARRE: ["FREE SMOOTHIES", "3X BILT POINTS"] };
  const CREWS = ["JESS'S CREW", "THE ROOMMATES", "BIRTHDAY GIRLS", "OFFICE FRIENDS", "THE GROUP CHAT", "SUNDAY CLUB", "BOOK CLUB"];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  function flipText(el, text) {
    const tiles = [...el.querySelectorAll("s")];
    const want = text.padEnd(tiles.length, " ").slice(0, tiles.length).split("");
    tiles.forEach((tile, i) => {
      let n = 0; const end = 5 + i;
      const tick = setInterval(() => { tile.classList.remove("flip"); void tile.offsetWidth; tile.classList.add("flip");
        tile.textContent = n >= end ? (want[i] === " " ? "\\u00a0" : want[i]) : LETTERS[Math.floor(Math.random() * LETTERS.length)];
        if (n++ >= end) clearInterval(tick); }, 55);
    });
  }
  function flash(el, text, cls) { el.classList.remove("bump"); void el.offsetWidth; el.textContent = text; el.className = "st " + cls + " bump"; }
  const rows = [...board.querySelectorAll(".row[data-plan]")];
  // Countdowns on open rows
  setInterval(() => rows.forEach((r) => { const st = r.querySelector(".st"); if (!st.classList.contains("open")) return;
    let left = +r.dataset.left - 1; if (left <= 0) { flash(st, "CLAIMED BY " + pick(CREWS), "gone"); return; }
    r.dataset.left = left; st.textContent = "OPEN · " + String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0") + " LEFT"; }), 1000);
  // Every few seconds something happens
  setInterval(() => {
    const r = pick(rows), plan = r.dataset.plan, st = r.querySelector(".st"), bid = r.querySelector(".bid");
    if (st.classList.contains("hot")) {
      if (Math.random() < .5) { bid.textContent = pick(BIDS[plan]); bid.classList.remove("bump"); void bid.offsetWidth; bid.classList.add("bump"); flash(st, (2 + Math.floor(Math.random() * 3)) + " GROUPS BIDDING", "hot"); }
      else flash(st, "CLAIMED BY " + pick(CREWS), "gone");
    } else if (st.classList.contains("gone")) {
      // A claimed table rolls off and a new place comes up for bids
      flipText(r.querySelector(".flap"), pick(PLACES[plan])); bid.textContent = pick(BIDS[plan]);
      if (Math.random() < .5) flash(st, "2 GROUPS BIDDING", "hot"); else { r.dataset.left = 300 + Math.floor(Math.random() * 600); flash(st, "OPEN", "open"); }
    }
  }, 2600);
}

// ---------- Hero chat bubbles appear one by one ----------
document.documentElement.classList.add("ready");
`;
