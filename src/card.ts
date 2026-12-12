// Offer cards as images for iMessage: a clean card per offer, the final leaderboard, and the booking.
// Satori lays out the card as SVG and resvg (WebAssembly, no native code) turns it into a PNG.
// If anything here fails, the bot just sends plain text, so cards can never break the chat.
import satori from "satori";
import { Resvg, initWasm } from "@resvg/resvg-wasm";
import fs from "node:fs";
import { createRequire } from "node:module";
import { CARD_FONTS } from "./font-data.js";
import { getJSON, setJSON } from "./store.js";

export type CardData =
  | { kind: "offer"; n: number; name: string; short: string; time: string; party: number; dayName: string; discount: number; perk: string; points: number; good?: string[]; pitch?: string | null }
  | { kind: "board"; dayName: string; party: number; rows: { n: number; name: string; discount: number; points: number; perk: string; raised: boolean }[]; stat: string }
  | { kind: "booked"; name: string; time: string; dayName: string; party: number; discount: number; perk: string; points: number; address: string; demo: boolean };

const OFFER_H = 760; // offer cards are a little shorter than the others
const C = { ink: "#0B0B0C", tile: "#19191B", line: "#2A2A2D", paper: "#F5F1E8", muted: "#9A958C", gold: "#FFC21A", red: "#D93B24", redDeep: "#C7341F", foilInk: "#2A1702", open: "#32D74B" };
const W = 1080, H = 810;
const A = "Anton", M = "DM Mono", I = "Inter Tight";

// Tiny helper so the card reads like markup without JSX
const h = (type: string, style: Record<string, any>, ...children: any[]): any =>
  ({ type, props: { style: { display: "flex", boxSizing: "border-box", ...style }, children: children.flat().filter((c) => c !== null && c !== undefined && c !== false) } });

let wasmReady: Promise<void> | null = null;
function loadWasm() {
  wasmReady ??= (async () => {
    let bytes: Uint8Array | null = null;
    try { bytes = fs.readFileSync(createRequire(import.meta.url).resolve("@resvg/resvg-wasm/index_bg.wasm")); } catch { /* not on disk in this build */ }
    if (!bytes) { // fall back to the same file from the public npm CDN
      const res = await fetch("https://cdn.jsdelivr.net/npm/@resvg/resvg-wasm@2.6.2/index_bg.wasm");
      if (!res.ok) throw new Error(`couldn't load resvg wasm (${res.status})`);
      bytes = new Uint8Array(await res.arrayBuffer());
    }
    await initWasm(bytes);
  })().catch((e) => { wasmReady = null; throw e; });
  return wasmReady;
}

// Split-flap tiles for a place name, sized to fit the card
function flap(name: string, maxW: number, maxTile = 56) {
  const chars = name.toUpperCase().slice(0, 22).split("");
  const tw = Math.min(maxTile, Math.floor((maxW - 4 * chars.length) / chars.length)), th = Math.round(tw * 1.38);
  return h("div", { gap: 4 }, ...chars.map((ch) => h("div", { width: tw, height: th, background: C.tile, borderRadius: 4, alignItems: "center", justifyContent: "center", color: C.gold, fontFamily: M, fontWeight: 500, fontSize: Math.round(tw * .74), position: "relative" },
    ch === " " ? "" : ch, h("div", { position: "absolute", left: 0, right: 0, top: th / 2, height: 2, background: C.ink }))));
}
const top = (left: string, right: string) => h("div", { justifyContent: "space-between", alignItems: "center", width: "100%" },
  h("div", { fontFamily: A, fontSize: 30, color: C.paper, letterSpacing: 1 }, left),
  h("div", { fontFamily: M, fontSize: 22, color: C.muted, letterSpacing: 2 }, right.toUpperCase()));

function offerCard(d: Extract<CardData, { kind: "offer" }>) {
  return h("div", { width: W, height: OFFER_H, background: C.ink, padding: 56, flexDirection: "column", fontFamily: I, color: C.paper },
    top("PICKME", `#${d.n} · ${d.dayName} ${d.time} · ${d.party}`),
    h("div", { flexDirection: "column", marginTop: 44 },
      flap(d.name, W - 112),
      h("div", { fontSize: 26, color: C.muted, marginTop: 14 }, d.short),
      d.pitch ? h("div", { fontSize: 32, color: C.paper, marginTop: 22, lineHeight: 1.25, maxWidth: 900 }, d.pitch) : null),
    h("div", { flexDirection: "column", marginTop: "auto" },
      h("div", { fontFamily: A, fontSize: 132, lineHeight: 1, color: C.paper }, `${d.discount}% OFF`),
      h("div", { fontSize: 30, color: "#D8D3C9", marginTop: 8 }, `+ ${d.perk}`),
      h("div", { gap: 26, marginTop: 18, fontFamily: M, fontSize: 24, letterSpacing: 1 },
        h("div", { color: C.gold }, `${d.points}X BILT POINTS`),
        ...(d.good ?? []).slice(0, 2).map((g) => h("div", { color: C.open }, g.toUpperCase())))));
}

function boardCard(d: Extract<CardData, { kind: "board" }>) {
  return h("div", { width: W, height: H, background: C.ink, padding: 56, flexDirection: "column", fontFamily: I, color: C.paper },
    top("PICKME", `${d.dayName} · ${d.party} people`),
    h("div", { fontFamily: A, fontSize: 86, lineHeight: 1, marginTop: 26, color: C.paper }, "FINAL OFFERS"),
    h("div", { flexDirection: "column", marginTop: 26, borderTop: `2px solid ${C.line}` },
      ...d.rows.slice(0, 4).map((r, i) => h("div", { alignItems: "center", justifyContent: "space-between", padding: "18px 0", borderBottom: `2px solid ${C.line}` },
        h("div", { alignItems: "center", gap: 18 },
          h("div", { fontFamily: M, fontSize: 26, color: C.muted, width: 46 }, `#${r.n}`),
          flap(r.name, 520, 34)),
        h("div", { flexDirection: "column", alignItems: "flex-end" },
          h("div", { fontFamily: M, fontSize: 30, color: i === 0 ? C.gold : C.paper }, `${r.discount}% · ${r.points}X`),
          h("div", { fontFamily: M, fontSize: 18, color: r.raised ? C.open : C.muted, letterSpacing: 1 }, r.raised ? "RAISED" : "HELD"))))),
    h("div", { justifyContent: "space-between", marginTop: "auto", fontFamily: M, fontSize: 22, color: C.muted },
      h("div", {}, d.stat.toUpperCase()), h("div", { color: C.paper }, "REPLY WITH A NUMBER")));
}

// The golden ticket, flat: notches are circles in the background color
function bookedCard(d: Extract<CardData, { kind: "booked" }>) {
  const TWd = 900, THd = 500;
  const notch = (side: "left" | "right") => h("div", { position: "absolute", top: THd / 2 - 38, [side]: -38, width: 76, height: 76, borderRadius: 38, background: C.red });
  return h("div", { width: W, height: H, background: C.red, alignItems: "center", justifyContent: "center", fontFamily: I, position: "relative" },
    h("div", { position: "absolute", top: 120, left: 0, right: 0, justifyContent: "center", fontFamily: A, fontSize: 210, lineHeight: 1, color: C.redDeep }, "YOU'RE IN."),
    h("div", { width: TWd, height: THd, borderRadius: 26, position: "relative", padding: "46px 54px", color: C.foilInk, transform: "rotate(-6deg)",
        backgroundImage: "linear-gradient(135deg, #F2C452 0%, #D49A22 55%, #B07A12 100%)", boxShadow: "0 40px 60px -30px rgba(60,10,0,.6)" },
      notch("left"), notch("right"),
      h("div", { flexDirection: "column", width: 560 },
        h("div", { fontFamily: A, fontSize: 30, letterSpacing: 1 }, d.demo ? "PICKME · DEMO BOOKING" : "PICKME · RESERVED"),
        h("div", { fontFamily: A, fontSize: 124, lineHeight: 1, marginTop: 26 }, "YOU'RE IN."),
        h("div", { fontSize: 34, fontWeight: 800, marginTop: 24 }, `${d.name} · ${d.dayName}`),
        h("div", { fontSize: 28, fontWeight: 500, marginTop: 6 }, d.perk.charAt(0).toUpperCase() + d.perk.slice(1))),
      h("div", { position: "absolute", left: 640, top: 36, bottom: 36, width: 0, borderLeft: "4px dashed rgba(42,23,2,.45)" }),
      h("div", { position: "absolute", left: 676, top: 150, flexDirection: "column" },
        h("div", { fontFamily: A, fontSize: 96, lineHeight: 1 }, "WON"),
        h("div", { fontSize: 28, fontWeight: 800, marginTop: 8 }, "the bidding"))));
}

export async function renderCard(d: CardData): Promise<Uint8Array> {
  await loadWasm();
  const tree = d.kind === "offer" ? offerCard(d) : d.kind === "board" ? boardCard(d) : bookedCard(d);
  const font = (b64: string) => Buffer.from(b64, "base64");
  const height = d.kind === "offer" ? OFFER_H : H;
  const svg = await satori(tree, { width: W, height, fonts: [
    { name: "Inter Tight", data: font(CARD_FONTS["inter-tight-500"]), weight: 500, style: "normal" },
    { name: "Inter Tight", data: font(CARD_FONTS["inter-tight-800"]), weight: 800, style: "normal" },
    { name: "Anton", data: font(CARD_FONTS["anton-400"]), weight: 400, style: "normal" },
    { name: "DM Mono", data: font(CARD_FONTS["dm-mono-500"]), weight: 500, style: "normal" },
  ] });
  return new Resvg(svg, { fitTo: { mode: "width", value: W } }).render().asPng();
}

// Cards are saved under a short id; Sendblue fetches the PNG from /card/<id>.png
export async function saveCard(d: CardData): Promise<string | null> {
  const base = (process.env.PUBLIC_URL ?? process.env.URL ?? "").replace(/\/$/, "");
  if (!base || process.env.OFFER_CARDS === "off") return null;
  const id = Math.random().toString(36).slice(2, 12);
  await setJSON(`card_${id}`, d);
  return `${base}/card/${id}.png`;
}
export const loadCard = (id: string) => getJSON<CardData | null>(`card_${id.replace(/[^a-z0-9]/g, "")}`, null);
