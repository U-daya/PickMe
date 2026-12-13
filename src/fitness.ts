// Group workouts: "spin saturday, 4 of us" finds classes nearby on Bilt with enough open spots,
// and the group votes like dinner. Bilt's MCP books one seat per member, so PickMe books the organizer's seat
// (live mode) and sends everyone else the class to book in their Bilt app.
import { callTool } from "./bilt/client.js";
import type { PlanRequest } from "./parse.js";
import { listMerchants } from "./merchants.js";

export type FitClass = { n: number; id: string; studioId: string; studio: string; name: string; time: string; rawStart: string; spots: number | null; points: number | null; instructor?: string };

function payload(res: any): any {
  if (res?.structuredContent) return res.structuredContent;
  const text = (res?.content ?? []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("\n");
  try { return JSON.parse(text); } catch { return { raw: text }; }
}

// Walk any JSON and collect objects that look like classes. The tool's exact shape isn't documented,
// so this reads the common field names instead of one fixed path.
function findObjects(x: any, test: (o: any) => boolean, out: any[] = []): any[] {
  if (Array.isArray(x)) x.forEach((v) => findObjects(v, test, out));
  else if (x && typeof x === "object") { if (test(x)) out.push(x); else Object.values(x).forEach((v) => findObjects(v, test, out)); }
  return out;
}
const pick = (o: any, keys: string[]) => { for (const k of keys) if (o?.[k] != null && o[k] !== "") return o[k]; return undefined; };

function fmtTime(iso: string) {
  const m = iso.match(/T?(\d{2}):(\d{2})/);
  if (!m) return iso;
  const h = +m[1], ap = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${m[2]} ${ap}`;
}

async function studiosNearby(query: string) {
  if (process.env.TEST_FAKE_BILT === "1") return [{ id: "fake-studio-1", name: "Rhythm Ride" }, { id: "fake-studio-2", name: "Hudson Barre" }, { id: "fake-studio-3", name: "Cadence Cycle" }];
  const p = payload(await callTool("omnisearch", { query, location_name: "Meatpacking District, New York", categories: ["FITNESS"], page_size: 5 }));
  return (p?.data?.merchants ?? findObjects(p, (o) => !!o.merchant_catalog_id)).slice(0, 4)
    .map((m: any) => ({ id: m.merchant_catalog_id, name: m.name ?? "Studio" }));
}

async function classesAt(studio: { id: string; name: string }, req: PlanRequest) {
  if (process.env.TEST_FAKE_BILT === "1") return [
    { id: `${studio.id}-a`, studioId: studio.id, studio: studio.name, name: studio.name.includes("Barre") ? "Full Body Barre" : "Rhythm 45", time: "9:00 AM", rawStart: `${req.date}T09:00:00`, spots: 9, points: 1800 },
    { id: `${studio.id}-b`, studioId: studio.id, studio: studio.name, name: studio.name.includes("Barre") ? "Barre Burn" : "Power Climb", time: "10:30 AM", rawStart: `${req.date}T10:30:00`, spots: 3, points: 1800 },
  ];
  const [h] = req.preferredTime.split(":").map(Number);
  const pad = (n: number) => String(Math.max(5, Math.min(22, n))).padStart(2, "0");
  // A window about an hour each side of the asked time, but never in the past for today
  const p = payload(await callTool("get_classes_at_location", {
    merchant_catalog_id: studio.id,
    start_date_time: `${req.date}T${pad(h - 1)}:00:00`,
    end_date_time: `${req.date}T${pad(h + 2)}:00:00`,
    classes_limit: 6,
  }));
  return findObjects(p, (o) => !!pick(o, ["bilt_class_id", "class_id"])).map((o) => {
    const start = String(pick(o, ["start_date_time", "start_time", "startTime", "starts_at", "start"]) ?? "");
    const spots = pick(o, ["available_spots", "spots_available", "open_spots", "remaining_spots", "spots_left", "availability"]);
    const points = pick(o, ["points_price", "price_points", "points", "point_cost"]);
    return {
      id: String(pick(o, ["bilt_class_id", "class_id"])), studioId: studio.id, studio: studio.name,
      name: String(pick(o, ["class_name", "name", "title", "class_type"]) ?? "Class"),
      instructor: pick(o, ["instructor_name", "instructor", "coach"]),
      time: fmtTime(start), rawStart: start,
      spots: Number.isFinite(+spots) ? +spots : null, points: Number.isFinite(+points) ? +points : null,
    };
  });
}

const SYNONYMS: Record<string, string[]> = { spin: ["spin", "cycling", "cycle"], cycling: ["spin", "cycling", "cycle"], "barry's": ["hiit", "barry"], barrys: ["hiit", "barry"], bootcamp: ["hiit", "bootcamp"] };
const HOME = ["Meatpacking", "West Village", "Chelsea"];

// Studios on PickMe that fit: right kind of class, the area they named (or nearby first), slow nights first
async function shortlistStudios(req: PlanRequest) {
  const all = (await listMerchants()).filter((m) => m.kind === "studio" && m.active);
  const words = SYNONYMS[req.query ?? ""] ?? [req.query ?? ""];
  const kind = all.filter((m) => req.query === "workout class" || words.some((w) => `${(m.tags ?? []).join(" ")} ${m.name} ${m.short}`.toLowerCase().includes(w)));
  let fit = req.area ? kind.filter((m) => `${m.area ?? ""} ${m.address}`.toLowerCase().includes(req.area!.toLowerCase())) : kind;
  if (!fit.length) fit = kind;
  const score = (m: (typeof all)[number]) => ((m.rules.slowNights ?? []).includes(req.dayName) ? 5 : 0) + (!req.area && HOME.some((h) => (m.area ?? "").includes(h)) ? 4 : 0) + Math.random() * 3;
  return { total: all.length, fit: fit.length, list: fit.sort((a, b) => score(b) - score(a)).slice(0, 10).map((m) => ({ id: m.id, name: m.name })) };
}

export type FitFunnel = { total: number; fit: number; open: number };

export async function findGroupClasses(req: PlanRequest, query: string): Promise<{ classes: FitClass[]; funnel: FitFunnel }> {
  const toMin = (t: string) => { const m = t.match(/(\d{2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : 0; };
  const want = toMin(`T${req.preferredTime}`);
  const picked = new Map<string, FitClass>();
  const take = (list: FitClass[]) => {
    // One class per studio (the closest to the asked time with room for the whole group), so every studio bids once
    for (const c of list.filter((c) => c.spots == null || c.spots >= req.party).sort((a, b) => Math.abs(toMin(a.rawStart) - want) - Math.abs(toMin(b.rawStart) - want)))
      if (!picked.has(c.studioId)) { picked.set(c.studioId, c); break; }
  };
  const short = process.env.TEST_FAKE_BILT === "1" ? { total: 0, fit: 0, list: [] as { id: string; name: string }[] } : await shortlistStudios(req);
  const studios = short.list.length ? short.list : await studiosNearby(query); // nothing imported yet: search Bilt live
  // Check classes a few studios at a time (Bilt allows 60 calls a minute) until 4 studios have room
  for (let i = 0; i < studios.length && picked.size < 4; i += 4) {
    const lists = await Promise.all(studios.slice(i, i + 4).map((s: any) => classesAt(s, req).catch((e) => { console.error(`[fitness] ${s.name}: ${e.message}`); return [] as FitClass[]; })));
    lists.forEach((l) => take(l as FitClass[]));
  }
  const classes = [...picked.values()].slice(0, 4).map((c, i) => ({ ...c, n: i + 1 }));
  return { classes, funnel: { total: short.total || studios.length, fit: short.fit || studios.length, open: picked.size } };
}

export async function bookOneSeat(c: FitClass) {
  return payload(await callTool("book_fitness_class", { bilt_class_id: c.id, payment_method: "PAY_WITH_POINTS" }));
}

export function classText(c: FitClass, party: number, deal?: { perk: string; points: number }) {
  return [
    `#${c.n}  ${c.studio}`,
    `${c.name} · ${c.time}${c.spots != null ? ` · ${c.spots} spots` : ""}`,
    ...(deal ? [`${deal.points}x points + ${deal.perk}`] : []),
  ].join("\n");
}
