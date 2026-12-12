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

const C = { ink: "#22172F", ink2: "#5B5B66", mist: "#F2F2F7", card: "#FFFFFF", line: "#E5E5EA", blue: "#0A84FF", gold: "#F4B400", sage: "#2E8B6A" };
const W = 1080, H = 810;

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

const U = "Anton";
const brand = () => h("div", { alignItems: "center", gap: 12, fontSize: 26, fontWeight: 800, color: C.ink, fontFamily: U }, "PickMe");
const chip = (text: string, bg: string, color: string) => h("div", { background: bg, color, borderRadius: 999, padding: "8px 18px", fontSize: 24, fontWeight: 500 }, text);

const OFFER_H = 700; // offer cards are a little shorter, so there's no empty band in the middle
function offerCard(d: Extract<CardData, { kind: "offer" }>) {
  return h("div", { width: W, height: OFFER_H, background: C.mist, padding: 56, flexDirection: "column", fontFamily: "Inter Tight" },
    h("div", { justifyContent: "space-between", alignItems: "center" }, brand(), chip(`${d.dayName} ${d.time} for ${d.party}`, C.card, C.ink2)),
    h("div", { flexDirection: "column", gap: 40, background: C.card, borderRadius: 28, padding: 48, marginTop: 32, flexGrow: 1, border: `2px solid ${C.line}` },
      h("div", { flexDirection: "column" },
      h("div", { alignItems: "center", gap: 18 },
        h("div", { width: 64, height: 64, borderRadius: 32, background: C.ink, color: "white", fontSize: 32, fontWeight: 800, alignItems: "center", justifyContent: "center" }, `${d.n}`),
        h("div", { flexDirection: "column" },
          h("div", { fontSize: 44, fontWeight: 800, color: C.ink, letterSpacing: -1, fontFamily: U }, d.name),
          h("div", { fontSize: 26, color: C.ink2 }, d.short))),
      d.pitch ? h("div", { fontSize: 34, color: C.ink, marginTop: 28, lineHeight: 1.25, maxWidth: 860 }, d.pitch) : null),
      h("div", { flexDirection: "column" },
      h("div", { alignItems: "flex-end", gap: 26 },
        h("div", { fontSize: 150, fontWeight: 800, color: C.blue, letterSpacing: -5, lineHeight: 0.9, fontFamily: U }, `${d.discount}%`),
        h("div", { flexDirection: "column", paddingBottom: 8 },
          h("div", { fontSize: 40, fontWeight: 800, color: C.ink }, "off the bill"),
          h("div", { fontSize: 28, color: C.ink2, maxWidth: 520 }, `+ ${d.perk}`))),
      h("div", { gap: 12, marginTop: 28, flexWrap: "wrap" },
        chip(`${d.points}x Bilt points`, C.gold, C.ink),
        ...(d.good ?? []).slice(0, 2).map((g) => chip(g, "#E3F4EC", C.sage))))));
}

function boardCard(d: Extract<CardData, { kind: "board" }>) {
  return h("div", { width: W, height: H, background: C.ink, padding: 56, flexDirection: "column", fontFamily: "Inter Tight", color: "white" },
    h("div", { justifyContent: "space-between", alignItems: "center" },
      h("div", { fontSize: 26, fontWeight: 800, fontFamily: U }, "PickMe"),
      h("div", { fontSize: 26, color: "#CFC8DB" }, `${d.dayName} for ${d.party}`)),
    h("div", { fontSize: 54, fontWeight: 800, letterSpacing: -1.5, marginTop: 24, fontFamily: U }, "Final offers"),
    h("div", { flexDirection: "column", gap: 18, marginTop: 28, flexGrow: 1 },
      ...d.rows.slice(0, 4).map((r, i) => h("div", { background: i === 0 ? C.gold : "#33284A", color: i === 0 ? C.ink : "white", borderRadius: 20, padding: "22px 30px", alignItems: "center", justifyContent: "space-between" },
        h("div", { alignItems: "center", gap: 20 },
          h("div", { fontSize: 34, fontWeight: 800, width: 50 }, `#${r.n}`),
          h("div", { flexDirection: "column" },
            h("div", { fontSize: 36, fontWeight: 800 }, r.name),
            h("div", { fontSize: 22, opacity: 0.8 }, `+ ${r.perk}`))),
        h("div", { flexDirection: "column", alignItems: "flex-end" },
          h("div", { fontSize: 38, fontWeight: 800, fontFamily: U }, `${r.discount}% off`),
          h("div", { fontSize: 22, opacity: 0.85 }, `${r.points}x points${r.raised ? ", raised" : ""}`))))),
    h("div", { justifyContent: "space-between", fontSize: 26, color: "#CFC8DB", marginTop: 20 },
      h("div", {}, d.stat), h("div", { color: "white", fontWeight: 800 }, "Reply with a number to vote")));
}

function bookedCard(d: Extract<CardData, { kind: "booked" }>) {
  return h("div", { width: W, height: H, background: C.gold, padding: 56, flexDirection: "column", justifyContent: "space-between", fontFamily: "Inter Tight", color: C.ink },
    h("div", { justifyContent: "space-between", alignItems: "center" }, h("div", { fontSize: 26, fontWeight: 800, fontFamily: U }, "PickMe"), chip(d.demo ? "Demo booking" : "Booked through Bilt", C.ink, "white")),
    h("div", { flexDirection: "column" },
      h("div", { fontSize: 112, fontWeight: 800, letterSpacing: -4, lineHeight: 1, fontFamily: U }, "You're booked."),
      h("div", { fontSize: 56, fontWeight: 800, marginTop: 40, fontFamily: U }, d.name),
      h("div", { fontSize: 38, marginTop: 8 }, `${d.dayName} ${d.time}, table for ${d.party}`),
      h("div", { fontSize: 30, marginTop: 6, color: "#5A4400" }, d.address)),
    h("div", { gap: 14, flexWrap: "wrap" },
      chip(`${d.discount}% off`, C.ink, "white"), chip(d.perk, C.card, C.ink), chip(`${d.points}x Bilt points`, C.card, C.ink)));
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
