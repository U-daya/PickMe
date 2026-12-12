// "How it works" as a scroll-driven 3D scene on the home page, in the style of premium 3D product sites:
// one glossy object, a huge tone-on-tone word behind it, and the whole background changing color per step.
//
// The object is a triangular pyramid (four faces, one per step) rendered with three.js like a studio product
// shot: a brushed graphite metal body, polished aluminum edges, and a glowing glass screen set into each face
// showing that step's UI (drawn to a canvas in the site's fonts). Color comes from light, not paint: a soft
// glow behind the object and a rim light that change per step, on a dark studio backdrop. It turns to a new face at each
// scroll step while a bubble rides a thin circle and points at it.
// Why three.js here: CSS 3D can't do reflections, soft shadows or rounded edges, which is what makes it look
// like a real object. No 3D model file is needed (the shape is built in code), so it stays light.
// GSAP ScrollTrigger pins the section and drives one number; everything else is drawn from it.
// The page starts as a plain list; JavaScript only switches to 3D once WebGL and the libraries are ready,
// so reduced motion, old phones or a blocked CDN all get the readable list.

export const howCss = /* css */ `
  .how3d { --r: min(36vmin, 320px); --left: max(28px, calc(50vw - 600px)); position: relative; width: 100%; margin: 0; padding: 0; border-top: 0; background: var(--mist); color: var(--ink); }
  .how3d .stage { position: relative; }
  .how3d .gl, .how3d .ring, .how3d .lines, .how3d .dot, .how3d .bubble, .how3d .bigword, .how3d .progress { display: none; }

  /* Plain list (default, reduced motion, no WebGL) */
  .how3d .stage { padding: 60px 0; }
  .how3d .copy { max-width: 1100px; margin: 0 auto; padding: 0 28px; }
  .how3d h2 { font-size: clamp(30px, 3.4vw, 44px); line-height: 1.05; letter-spacing: -0.02em; margin: 0 0 26px; }
  .how3d .steps-txt { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 26px; }
  .how3d .st h3 { font-size: 22px; letter-spacing: -0.01em; margin: 0 0 8px; }
  .how3d .st p { margin: 0; color: inherit; opacity: .78; font-size: 17px; }
  .how3d .st .n { font-weight: 800; color: var(--blue); font-variant-numeric: tabular-nums; }
  .how3d .st .cta { margin-top: 18px; }
  .how3d .faces { max-width: 1100px; margin: 36px auto 0; padding: 0 28px; display: flex; flex-wrap: wrap; justify-content: center; gap: 16px; }
  .how3d .face { position: relative; width: 240px; height: 208px; clip-path: polygon(50% 0%, 100% 100%, 0% 100%); background: #FFFFFF; color: var(--ink); font-size: 10px; }
  .how3d .face.gold { background: var(--gold); } .how3d .face.dark { background: #2A1E39; color: white; }
  .how3d .f-in { position: absolute; left: 0; right: 0; top: 44%; bottom: 7%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .45em; text-align: center; padding: 10px 2em; }
  .how3d .lbl { font-size: .9em; opacity: .7; }
  .how3d .msg { padding: .45em .9em; border-radius: 1.1em; font-size: 1em; background: #0A6CDB; color: white; }
  .how3d .big { font-family: var(--display); font-weight: 800; font-size: 2.6em; line-height: .95; }
  .how3d .chip { font-size: .9em; padding: .25em .8em; border-radius: 99px; background: var(--gold); color: var(--ink); font-weight: 600; }
  .how3d .chip.ink { background: var(--ink); color: white; }

  /* 3D mode */
  .how3d.live { background: #0D0B10; color: #FFFFFF; }
  .how3d.live .stage { height: 100vh; min-height: 640px; overflow: hidden; padding: 0; }
  .how3d.live .st .n { color: #9CC9FF; }
  .how3d.live .cta { background: #FFFFFF; color: var(--ink); }
  .how3d.live .cta.quiet { background: transparent; color: #FFFFFF; border-color: rgba(255,255,255,.35); }
  .how3d.live .faces { display: none; }
  .how3d.live .gl { display: block; position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1; }
  .how3d.live .bigword { display: block; position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 0; font-family: var(--display); font-weight: 800; font-size: clamp(80px, 17vw, 270px); letter-spacing: -0.03em; line-height: 1; white-space: nowrap; color: currentColor; opacity: .06; pointer-events: none; transition: opacity .3s; }
  .how3d.live .ring { display: block; position: absolute; left: 50%; top: 50%; width: calc(var(--r) * 2); height: calc(var(--r) * 2); margin: calc(var(--r) * -1) 0 0 calc(var(--r) * -1); border: 1.5px solid currentColor; opacity: .18; border-radius: 50%; pointer-events: none; z-index: 2; }
  .how3d.live .lines { display: block; position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; z-index: 3; }
  .how3d.live .lines line { stroke: currentColor; stroke-width: 1.5; stroke-dasharray: 3 5; }
  .how3d.live .dot { display: block; position: absolute; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: currentColor; left: 0; top: 0; z-index: 3; will-change: transform; }
  .how3d.live .bubble { display: block; position: absolute; left: 0; top: 0; max-width: 250px; padding: 12px 16px; background: #FFFFFF; border-radius: 14px; box-shadow: 0 12px 34px -12px rgba(18,11,26,.45), 0 2px 6px -2px rgba(18,11,26,.18); font-size: 16px; font-weight: 500; line-height: 1.3; color: var(--ink); z-index: 4; will-change: transform, opacity; }
  .how3d.live .bubble span { display: block; transition: opacity .25s ease-out; }
  .how3d.live .copy { position: absolute; left: var(--left); top: 50%; transform: translateY(-50%); width: min(340px, calc(50vw - var(--r) - 36px - var(--left))); z-index: 4; margin: 0; padding: 0; max-width: none; }
  .how3d.live .steps-txt { display: block; position: relative; min-height: 280px; }
  .how3d.live .st { position: absolute; inset: 0 0 auto 0; opacity: 0; transform: translateY(10px); transition: opacity .14s ease-in, transform .2s ease-in; pointer-events: none; }
  .how3d.live .st.on { opacity: 1; transform: none; pointer-events: auto; transition: opacity .32s ease-out .16s, transform .5s cubic-bezier(.2,.8,.2,1) .16s; }
  .how3d.live .progress { display: flex; gap: 6px; margin-top: 22px; }
  .how3d.live .progress.done { visibility: hidden; }
  .how3d.live .progress i { width: 26px; height: 4px; border-radius: 99px; background: currentColor; opacity: .22; transition: opacity .3s; }
  .how3d.live .progress i.on { opacity: 1; }

  @media (max-width: 1080px) { .how3d { --r: min(32vmin, 270px); } .how3d.live h2 { font-size: 36px; } }
  @media (max-width: 760px) {
    .how3d { --r: min(41vw, 190px); }
    .how3d.live .copy { left: 22px; right: 22px; width: auto; top: 72px; transform: none; }
    .how3d.live h2 { font-size: 28px; margin-bottom: 10px; }
    .how3d.live .steps-txt { min-height: 118px; }
    .how3d.live .st h3 { font-size: 18px; margin-bottom: 4px; } .how3d.live .st p { font-size: 15px; }
    .how3d.live .st .cta { padding: 10px 14px; font-size: 14px; margin: 10px 6px 0 0; }
    .how3d.live .st[data-st="4"] p { font-size: 14px; }
    .how3d.live .progress { display: none; }
    .how3d.live .ring { top: 64%; }
    .how3d.live .bigword { top: 64%; font-size: 30vw; }
    .how3d.live .bubble { max-width: none; font-size: 15px; }
  }
`;

const face = (cls: string, inner: string) => `<div class="face ${cls}"><div class="f-in">${inner}</div></div>`;

export const howHtml = /* html */ `
  <section id="how" class="how3d" aria-labelledby="how-h">
    <div class="stage">
      <div class="bigword" id="hw-word" aria-hidden="true">ASK.</div>
      <canvas class="gl" id="hw-gl" aria-hidden="true"></canvas>
      <div class="ring" aria-hidden="true"></div>
      <svg class="lines" aria-hidden="true"><line id="hw-line" x1="0" y1="0" x2="0" y2="0"/></svg>
      <div class="dot" id="hw-dot" aria-hidden="true"></div>

      <div class="copy">
        <h2 id="how-h">How it works</h2>
        <div class="steps-txt">
          <div class="st on" data-st="0"><h3><span class="n">1.</span> Ask the group</h3><p>"dinner tuesday, 6 of us", "drinks friday for 4", or "spin saturday, 3 of us".</p></div>
          <div class="st" data-st="1"><h3><span class="n">2.</span> Restaurants offer</h3><p>Each restaurant's agent checks its real open tables on Bilt and sends its owner's deal, matched to what your group likes.</p></div>
          <div class="st" data-st="2"><h3><span class="n">3.</span> Agents outbid each other</h3><p>They see rival offers and raise their discount or Bilt points, round by round, never past the limits each owner set.</p></div>
          <div class="st" data-st="3"><h3><span class="n">4.</span> Vote and go</h3><p>Everyone replies with a number. Majority wins, PickMe books it through Bilt, and reminds you on the day.</p></div>
          <div class="st" data-st="4"><h3>Restaurants compete for your group chat.</h3><p>PickMe is just another contact in the group chat you already have. No app to download.</p>
            <a class="cta" href="/dashboard">See the restaurant side</a><a class="cta quiet" href="/live">Watch a live auction</a></div>
        </div>
        <div class="progress" aria-hidden="true"><i class="on"></i><i></i><i></i><i></i></div>
      </div>

      <div class="faces" aria-hidden="true">
        ${face("", `<div class="lbl">Dinner crew</div><div class="msg">dinner tuesday?</div>`)}
        ${face("", `<div>Catch NY</div><div class="big" style="color:var(--blue)">Deal!</div><div class="chip">+ Bilt points</div>`)}
        ${face("dark", `<div class="lbl">Outbidding</div><div class="chip">Serafina leads</div>`)}
        ${face("gold", `<div class="big" style="font-size:1.7em">You're booked.</div><div class="chip ink">Deal locked in</div>`)}
      </div>

      <div class="bubble" id="hw-bubble" aria-hidden="true"><span id="hw-bubble-t">Text your group like normal</span></div>
    </div>
  </section>`;

// Loaded as a module after GSAP. three.js comes from the import map on the page.
export const howModule = /* js */ `
import * as THREE from "three";

const sec = document.getElementById("how");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function webglOK() { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }
if (sec && !reduce && window.gsap && window.ScrollTrigger && webglOK()) start();

async function start() {
  gsap.registerPlugin(ScrollTrigger);
  try { await Promise.all([document.fonts.load('800 100px "Unbounded"'), document.fonts.load('600 40px "Sora"'), document.fonts.load('500 40px "Sora"'), document.fonts.load('700 40px "Sora"')]); } catch (e) {}
  sec.classList.add("live");

  const stage = sec.querySelector(".stage"), canvas = document.getElementById("hw-gl");
  const ring = sec.querySelector(".ring"), word = document.getElementById("hw-word");
  const bubble = document.getElementById("hw-bubble"), bubbleT = document.getElementById("hw-bubble-t");
  const dot = document.getElementById("hw-dot"), line = document.getElementById("hw-line");
  const steps = [...sec.querySelectorAll(".st")], bars = [...sec.querySelectorAll(".progress i")];
  const TEXT = ["Text your group like normal", "Restaurants send real deals from open tables on Bilt", "Their agents outbid each other with discounts and points", "Vote with a number. It's booked."];
  const WORDS = ["ASK.", "OFFER.", "OUTBID.", "BOOKED.", "BOOKED."];
  const GLOW = [new THREE.Color("#0A84FF"), new THREE.Color("#F4B400"), new THREE.Color("#30D158"), new THREE.Color("#F4B400")]; // light color per step
  const ANG = [-48, -16, 16, 48];

  // ---- Renderer, light and ground ----
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping; // photographic response, like a camera
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  // A small photo studio for reflections: dark room, big softboxes. This is what puts real light streaks
  // on the metal and glass (a generic room map looks flat).
  function studio() {
    const env = new THREE.Scene(); env.background = new THREE.Color(0x0A0A0C);
    const box = (w, h, x, y, z, power) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(power), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
    };
    box(7, 3.2, -5, 4.5, 4.5, 5);   // main softbox, top left, in front
    box(1.6, 9, 6.5, 0.5, 1.5, 3);  // tall strip light on the right
    box(9, 1.2, 0, 7, -3, 2);       // overhead strip behind
    box(3, 3, 0, 1, 9, 0.8);        // faint fill behind the camera
    box(14, 14, 0, -9, 0, 0.12);    // floor bounce
    const t = pmrem.fromScene(env, 0).texture; env.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); return t;
  }
  scene.environment = studio();
  scene.environmentIntensity = 0.9;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-3, 5, 4); scene.add(key);   // softbox, front left
  const rim = new THREE.DirectionalLight(0x0A84FF, 3.2); rim.position.set(3.5, 2, -4); scene.add(rim);  // colored rim from behind
  const fill = new THREE.DirectionalLight(0xffffff, 0.35); fill.position.set(4, -1, 3); scene.add(fill);
  // Colored light spill on the backdrop behind the object
  const gc = document.createElement("canvas"); gc.width = gc.height = 256;
  const gg = gc.getContext("2d"), gr = gg.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  gg.fillStyle = gr; gg.fillRect(0, 0, 256, 256);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), color: GLOW[0], transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.set(0.2, 0.1, -3.5); scene.add(glow);
  // Soft contact shadow: a blurred pool under the object, like a studio product shot
  const sc = document.createElement("canvas"); sc.width = sc.height = 256;
  const sg = sc.getContext("2d"), grd = sg.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, "rgba(0,0,0,0.9)"); grd.addColorStop(0.45, "rgba(0,0,0,0.4)"); grd.addColorStop(1, "rgba(0,0,0,0)");
  sg.fillStyle = grd; sg.fillRect(0, 0, 256, 256);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, opacity: 0.5 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -1.3; ground.scale.set(1, 0.55, 1);
  scene.add(ground);

  // ---- Face artwork, drawn in the site's fonts ----
  const FW = 1024, FH = Math.round(1024 * Math.sqrt(3) / 2);
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function pill(g, text, cx, cy, font, bg, fg, padX, h) {
    g.font = font; const w = g.measureText(text).width + padX * 2;
    g.fillStyle = bg; rr(g, cx - w / 2, cy - h / 2, w, h, h / 2); g.fill();
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, cx, cy + 2);
  }
  function txt(g, text, cx, cy, font, fg) { g.font = font; g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, cx, cy); }
  function art(kind) {
    const c = document.createElement("canvas"); c.width = FW; c.height = FH; const g = c.getContext("2d");
    const y = (f) => FH * f, ink = "#22172F";
    // No numbers anywhere: each face reads at a glance
    if (kind === 0) {
      g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, FW, FH);
      txt(g, "Dinner crew", 512, y(.5), '500 34px "Sora"', "#5B5B66");
      pill(g, "dinner tuesday?", 512, y(.62), '600 44px "Sora"', "#0A6CDB", "#FFFFFF", 42, 84);
      pill(g, "PickMe: on it", 512, y(.75), '500 34px "Sora"', "#E9E9EB", ink, 34, 68);
    } else if (kind === 1) {
      g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, FW, FH);
      txt(g, "Catch NY", 512, y(.48), '600 38px "Sora"', "#5B5B66");
      txt(g, "Deal!", 512, y(.62), '800 132px "Unbounded"', "#0A84FF");
      txt(g, "free sushi platter", 512, y(.75), '600 38px "Sora"', ink);
      pill(g, "+ Bilt points", 512, y(.85), '600 32px "Sora"', "#F4B400", ink, 30, 62);
    } else if (kind === 2) {
      g.fillStyle = "#2A1E39"; g.fillRect(0, 0, FW, FH);
      txt(g, "Outbidding", 512, y(.49), '600 36px "Sora"', "#C7C7CC");
      // Three restaurants racing: the bar lengths tell the story
      [["Serafina", 0.96, true], ["Catch NY", 0.78, false], ["Standard Grill", 0.46, false]].forEach(([n, f, lead], i) => {
        const cy = y(.6 + i * .1), w = 470, x0 = 512 - w / 2;
        g.font = '600 28px "Sora"'; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = lead ? "#F4B400" : "#FFFFFF";
        g.fillText(n, x0, cy - 18);
        g.fillStyle = "rgba(255,255,255,.14)"; rr(g, x0, cy + 6, w, 16, 8); g.fill();
        g.fillStyle = lead ? "#F4B400" : "#0A84FF"; rr(g, x0, cy + 6, w * f, 16, 8); g.fill();
      });
    } else {
      g.fillStyle = "#F4B400"; g.fillRect(0, 0, FW, FH);
      txt(g, "You're", 512, y(.53), '800 96px "Unbounded"', ink);
      txt(g, "booked.", 512, y(.65), '800 96px "Unbounded"', ink);
      txt(g, "Serafina, Tuesday", 512, y(.76), '600 38px "Sora"', ink);
      pill(g, "Deal locked in", 512, y(.86), '600 32px "Sora"', ink, "#FFFFFF", 30, 62);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
  }

  // ---- The pyramid: four faces, rounded edges, lacquer finish ----
  const L = 2.0, k = L / (2 * Math.SQRT2);
  // Brushed graphite: fine directional streaks in the roughness, so highlights stretch like real brushed metal
  const bc = document.createElement("canvas"); bc.width = 512; bc.height = 512; const bg2 = bc.getContext("2d");
  bg2.fillStyle = "#808080"; bg2.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) { const yy = Math.random() * 512, v = 100 + Math.random() * 60; bg2.fillStyle = "rgb(" + v + "," + v + "," + v + ")"; bg2.fillRect(0, yy, 512, Math.random() < 0.85 ? 1 : 2); }
  const brushed = new THREE.CanvasTexture(bc); brushed.wrapS = brushed.wrapT = THREE.RepeatWrapping; brushed.repeat.set(3, 3);
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x24262C, metalness: 1, roughness: 0.24, roughnessMap: brushed, clearcoat: 0.4, clearcoatRoughness: 0.18, envMapIntensity: 2.4 });
  const V = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((p) => new THREE.Vector3(...p).multiplyScalar(k));
  const obj = new THREE.Group(); scene.add(obj);
  const Q = [];
  for (let j = 0; j < 4; j++) {
    const ids = [0, 1, 2, 3].filter((i) => i !== j);
    const n = V[j].clone().negate().normalize();
    let A = V[ids[0]], B = V[ids[1]], C = V[ids[2]];
    if (new THREE.Vector3().crossVectors(B.clone().sub(A), C.clone().sub(A)).dot(n) < 0) [B, C] = [C, B];
    // A = tip, B = bottom-left, C = bottom-right when the face looks at you
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([...A.toArray(), ...B.toArray(), ...C.toArray()], 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute([0.5, 1, 0, 0, 1, 0], 2));
    geo.computeVertexNormals();
    const plate = new THREE.Mesh(geo, bodyMat); obj.add(plate);
    // The screen: the same triangle shrunk around its center and lifted a hair off the metal
    const cen = A.clone().add(B).add(C).divideScalar(3), lift = n.clone().multiplyScalar(0.006);
    const shrink = (v) => v.clone().sub(cen).multiplyScalar(0.86).add(cen).add(lift);
    const sgeo = new THREE.BufferGeometry();
    sgeo.setAttribute("position", new THREE.Float32BufferAttribute([...shrink(A).toArray(), ...shrink(B).toArray(), ...shrink(C).toArray()], 3));
    sgeo.setAttribute("uv", new THREE.Float32BufferAttribute([0.5, 1, 0, 0, 1, 0], 2));
    sgeo.computeVertexNormals();
    const tex = art(j);
    // Screen pixels at true color (a lit display ignores the room light), under a glass layer that catches reflections
    const screen = new THREE.Mesh(sgeo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    obj.add(screen);
    const glass = new THREE.Mesh(sgeo, new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.2, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2, depthWrite: false }));
    glass.position.copy(n).multiplyScalar(0.002); obj.add(glass);
    // The turn that shows this face to the camera, tip up
    const centroid = A.clone().add(B).add(C).divideScalar(3);
    const up = A.clone().sub(centroid).normalize();
    const right = new THREE.Vector3().crossVectors(up, n).normalize();
    const m = new THREE.Matrix4().makeBasis(right, up, n).transpose();
    Q.push(new THREE.Quaternion().setFromRotationMatrix(m));
  }
  for (let i = 1; i < 4; i++) if (Q[i].dot(Q[i - 1]) < 0) Q[i].set(-Q[i].x, -Q[i].y, -Q[i].z, -Q[i].w);
  const edgeMat = new THREE.MeshPhysicalMaterial({ color: 0xBFC3CC, metalness: 1, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04 }); // satin aluminum
  const er = 0.034;
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
    const d = V[b].clone().sub(V[a]);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(er, er, d.length(), 24, 1, true), edgeMat);
    cyl.position.copy(V[a]).addScaledVector(d, 0.5);
    cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    obj.add(cyl);
  }
  V.forEach((v) => { const s = new THREE.Mesh(new THREE.SphereGeometry(er, 24, 16), edgeMat); s.position.copy(v); obj.add(s); });

  // ---- Layout ----
  let W = 1, H = 1, mobile = false, pxPerUnit = 100, objCenter = [0, 0];
  const DIST = 8.2;
  function resize() {
    W = stage.clientWidth; H = stage.clientHeight; mobile = W <= 760;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.6 : 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const d = mobile ? DIST * 2.05 : DIST;
    const visH = 2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const shift = mobile ? 0.14 * visH : 0; // on phones the object sits lower, under the text
    camera.position.set(0, 0.35 + shift, d); camera.lookAt(0, shift, 0);
    camera.updateProjectionMatrix();
    pxPerUnit = H / visH;
    const c = new THREE.Vector3(0, 0, 0).project(camera);
    objCenter = [(c.x + 1) / 2 * W, (1 - c.y) / 2 * H];
    needs = true;
  }

  // ---- One number drives everything ----
  function stepPos(u) {
    const k2 = Math.floor(u), f = u - k2;
    if (k2 >= 4) return 4;
    let t = Math.min(1, Math.max(0, (f - 0.42) / 0.58));
    t = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    return k2 + t;
  }
  const tiltQ = new THREE.Quaternion(), q = new THREE.Quaternion(), pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let s = 0, shown = -1, textShown = -1, wordShown = -1, needs = true;
  const lerp = (a, b, t) => a + (b - a) * t;

  function apply(u) {
    s = stepPos(u);
    const so = Math.min(3, s), i0 = Math.min(2, Math.floor(so)), fr = so - i0;
    q.slerpQuaternions(Q[i0], Q[i0 + 1], fr);
    const bob = Math.sin(fr * Math.PI);
    // Rests at a slight three-quarter angle so two faces show, like a product shot
    tiltQ.setFromEuler(new THREE.Euler(0.24 + 0.12 * bob + pointer.y * 0.12, -0.52 + pointer.x * 0.18, 0));
    obj.quaternion.copy(tiltQ).multiply(q);
    obj.position.y = 0.06 * bob;

    // The light changes color with the step: glow behind the object and the rim on its edges
    const bi = Math.min(2, Math.floor(so)), bf = Math.min(1, Math.max(0, (so - bi - 0.2) / 0.6));
    glow.material.color.copy(GLOW[bi]).lerp(GLOW[Math.min(3, bi + 1)], bf);
    rim.color.copy(glow.material.color);
    ground.material.opacity = 0.85 * (1 - 0.25 * bob); // lighter while it lifts mid-turn

    const step = Math.min(4, Math.round(s));
    if (step !== shown) {
      steps.forEach((el, i) => el.classList.toggle("on", i === step));
      bars.forEach((b, i) => b.classList.toggle("on", i <= step && step < 4));
      bars[0].parentNode.classList.toggle("done", step >= 4);
      shown = step;
    }
    if (step !== wordShown) { word.style.opacity = 0; setTimeout(() => { word.textContent = WORDS[step]; word.style.opacity = ""; }, 160); wordShown = step; }

    // Bubble rides the circle and points at the object
    const rect = stage.getBoundingClientRect(), rb = ring.getBoundingClientRect();
    const cx = rb.left - rect.left + rb.width / 2, cy = rb.top - rect.top + rb.height / 2, R = rb.width / 2;
    const bs = Math.min(3, s), j0 = Math.floor(bs), jf = bs - j0;
    const ang = (ANG[j0] + (ANG[Math.min(3, j0 + 1)] - ANG[j0]) * jf) * Math.PI / 180;
    const px = cx + R * Math.cos(ang), py = cy + R * Math.sin(ang);
    const fade = s > 3 ? Math.max(0, 1 - (s - 3) * 1.6) : 1;
    dot.style.transform = "translate(" + px + "px," + py + "px)"; dot.style.opacity = fade;
    const near = pxPerUnit * 1.0;
    line.setAttribute("x1", px); line.setAttribute("y1", py);
    line.setAttribute("x2", objCenter[0] + near * Math.cos(ang)); line.setAttribute("y2", objCenter[1] + near * Math.sin(ang));
    line.style.opacity = fade;
    const ti = Math.min(3, Math.round(bs));
    if (ti !== textShown) { bubbleT.style.opacity = 0; setTimeout(() => { bubbleT.textContent = TEXT[ti]; bubbleT.style.opacity = 1; }, 180); textShown = ti; }
    const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
    const bx = mobile ? Math.max(14, Math.min(rect.width - bw - 14, cx - bw / 2)) : Math.min(rect.width - bw - 16, px + 22);
    const by = mobile ? Math.min(rect.height - bh - 18, cy + R + 14) : py - bh / 2;
    bubble.style.transform = "translate(" + bx + "px," + by + "px)"; bubble.style.opacity = fade;
    needs = true;
  }

  // Draw only when something changed
  const state = { u: 0 };
  function frame() {
    pointer.x += (pointer.tx - pointer.x) * 0.08; pointer.y += (pointer.ty - pointer.y) * 0.08;
    if (Math.abs(pointer.tx - pointer.x) > 0.001 || Math.abs(pointer.ty - pointer.y) > 0.001) apply(state.u);
    if (needs) { renderer.render(scene, camera); needs = false; }
    requestAnimationFrame(frame);
  }
  if (window.matchMedia("(hover: hover)").matches) stage.addEventListener("pointermove", (e) => { const r = stage.getBoundingClientRect(); pointer.tx = (e.clientX - r.left) / r.width - 0.5; pointer.ty = (e.clientY - r.top) / r.height - 0.5; });

  resize(); apply(0); frame();
  const UNITS = 4.4;
  gsap.to(state, {
    u: UNITS, ease: "none", onUpdate: () => apply(state.u),
    scrollTrigger: {
      trigger: sec, start: "top top", end: () => "+=" + Math.round(window.innerHeight * 4.2),
      pin: stage, scrub: 0.7, anticipatePin: 1, invalidateOnRefresh: true,
      snap: /[?&]nosnap/.test(location.search) ? false : { snapTo: [0.2 / UNITS, 1.2 / UNITS, 2.2 / UNITS, 3.2 / UNITS, 1], duration: { min: 0.2, max: 0.6 }, delay: 0.1, ease: "power2.out", inertia: false },
    },
  });
  window.addEventListener("resize", () => { resize(); apply(state.u); });
}
`;
