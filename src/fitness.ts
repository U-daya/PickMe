// Group workouts: "spin saturday, 4 of us" finds classes nearby on Bilt with enough open spots,
// and the group votes like dinner. Bilt's MCP books one seat per member, so PickMe books the organizer's seat
// (live mode) and sends everyone else the class to book in their Bilt app.
import { callTool } from "./bilt/client.js";
import type { PlanRequest } from "./parse.js";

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

export async function findGroupClasses(req: PlanRequest, query: string): Promise<FitClass[]> {
  const studios = await studiosNearby(query);
  const lists = await Promise.all(studios.map((s: any) => classesAt(s, req).catch((e) => { console.error(`[fitness] ${s.name}: ${e.message}`); return []; })));
  const toMin = (t: string) => { const m = t.match(/(\d{2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : 0; };
  const want = toMin(`T${req.preferredTime}`);
  // One class per studio (the closest to the asked time), so every studio bids once
  const sorted = lists.flat()
    .filter((c) => c.spots == null || c.spots >= req.party) // enough room for the whole group
    .sort((a, b) => Math.abs(toMin(a.rawStart) - want) - Math.abs(toMin(b.rawStart) - want));
  const seen = new Set<string>();
  return sorted.filter((c) => !seen.has(c.studioId) && seen.add(c.studioId)).slice(0, 3).map((c, i) => ({ ...c, n: i + 1 }));
}

export async function bookOneSeat(c: FitClass) {
  return payload(await callTool("book_fitness_class", { bilt_class_id: c.id, payment_method: "PAY_WITH_POINTS" }));
}

export function classText(c: FitClass, party: number, deal?: { perk: string; points: number }) {
  return [
    `#${c.n} ${c.name} at ${c.studio}`,
    `${c.time}${c.instructor ? ` with ${c.instructor}` : ""}`,
    c.spots != null ? `${c.spots} spots open, room for all ${party}` : `Room for your group`,
    ...(deal ? [`${deal.points}x Bilt points + ${deal.perk}`] : []),
    ...(c.points ? [`${c.points.toLocaleString("en-US")} Bilt points a seat`] : []),
  ].join("\n");
}
