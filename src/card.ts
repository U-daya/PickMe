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

const OFFER_H = 810; // offer cards are a little shorter than the others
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

// Plain, big, readable: one name, one deal, nothing else
const nameSize = (name: string, big = 92) => name.length > 24 ? Math.round(big * .62) : name.length > 16 ? Math.round(big * .78) : big;
const chip = (text: string) => h("div", { background: C.gold, color: C.ink, fontFamily: A, fontSize: 34, padding: "4px 16px", borderRadius: 10 }, text);

function offerCard(d: Extract<CardData, { kind: "offer" }>) {
  return h("div", { width: W, height: OFFER_H, background: C.ink, padding: 64, flexDirection: "column", fontFamily: I, color: C.paper },
    h("div", { justifyContent: "space-between", alignItems: "center" }, chip(`#${d.n}`), h("div", { fontSize: 34, fontWeight: 700, color: C.muted }, d.time)),
    h("div", { fontFamily: A, fontSize: nameSize(d.name), lineHeight: 1.02, marginTop: 40, textTransform: "uppercase", maxWidth: 950 }, d.name),
    h("div", { flexDirection: "column", marginTop: "auto" },
      h("div", { fontFamily: A, fontSize: 170, lineHeight: .95, color: C.gold }, `${d.discount}% OFF`),
      h("div", { fontSize: 38, fontWeight: 700, marginTop: 14 }, `+ ${d.perk}`),
      h("div", { fontSize: 38, fontWeight: 700, color: C.muted, marginTop: 6 }, `${d.points}x Bilt points`)));
}

function boardCard(d: Extract<CardData, { kind: "board" }>) {
  const rows = [...d.rows].slice(0, 4);
  return h("div", { width: W, height: H, background: C.ink, padding: 64, flexDirection: "column", fontFamily: I, color: C.paper },
    h("div", { fontFamily: A, fontSize: 96, lineHeight: 1 }, "FINAL OFFERS"),
    h("div", { flexDirection: "column", marginTop: 40, gap: 16 },
      ...rows.map((r, i) => h("div", { alignItems: "center", justifyContent: "space-between", padding: "22px 28px", borderRadius: 18,
          background: i === 0 ? C.gold : C.tile, color: i === 0 ? C.ink : C.paper },
        h("div", { alignItems: "center", gap: 22 },
          h("div", { fontFamily: A, fontSize: 44, width: 56 }, `${r.n}`),
          h("div", { fontSize: r.name.length > 22 ? 30 : 38, fontWeight: 800, maxWidth: 560 }, r.name)),
        h("div", { fontFamily: A, fontSize: 48 }, `${r.discount}% · ${r.points}X`))))));
}

// The golden ticket, flat: notches are circles in the background color
function bookedCard(d: Extract<CardData, { kind: "booked" }>) {
  const TWd = 900, THd = 460;
  const notch = (side: "left" | "right") => h("div", { position: "absolute", top: THd / 2 - 38, [side]: -38, width: 76, height: 76, borderRadius: 38, background: C.red });
  return h("div", { width: W, height: H, background: C.red, alignItems: "center", justifyContent: "center", fontFamily: I },
    h("div", { width: TWd, height: THd, borderRadius: 26, position: "relative", padding: "50px 60px", color: C.foilInk, transform: "rotate(-5deg)",
        backgroundImage: "linear-gradient(135deg, #F2C452 0%, #D49A22 55%, #B07A12 100%)", boxShadow: "0 40px 60px -30px rgba(60,10,0,.6)" },
      notch("left"), notch("right"),
      h("div", { flexDirection: "column", width: 600 },
        h("div", { fontFamily: A, fontSize: 132, lineHeight: 1 }, "YOU'RE IN."),
        h("div", { fontSize: nameSize(d.name, 46), fontWeight: 800, marginTop: 30 }, d.name),
        h("div", { fontSize: 40, fontWeight: 700, marginTop: 8 }, `${d.dayName} ${d.time}`)),
      h("div", { position: "absolute", left: 660, top: 36, bottom: 36, width: 0, borderLeft: "4px dashed rgba(42,23,2,.45)" }),
      h("div", { position: "absolute", left: 694, top: 0, bottom: 0, alignItems: "center", fontFamily: A, fontSize: 92 }, d.demo ? "DEMO" : "WON")));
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
