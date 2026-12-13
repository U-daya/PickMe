// "Simulate a busy night" (demo mode): made-up groups ask at the same time across the real places on PickMe,
// and the places' agents bid with each owner's real limits. No Bilt calls, no AI calls, no bookings, no texts.
// Everything it writes is marked sim, so "Clear" removes it all.
import { listMerchants, type Merchant } from "./merchants.js";
import { logEvent, clearSimEvents } from "./events.js";
import { getAuctions, setLive, patchAuction, clearSimAuctions, type LiveBid, type LiveState } from "./live.js";
import { getJSON, setJSON } from "./store.js";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAYWORD: Record<string, string> = { Mon: "monday", Tue: "tuesday", Wed: "wednesday", Thu: "thursday", Fri: "friday", Sat: "saturday", Sun: "sunday" };
const TIMES = ["6:30 PM", "7:00 PM", "7:30 PM", "8:00 PM", "8:30 PM", "9:00 PM"];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const value = (b: { discount: number; points: number }) => b.discount + 2 * (b.points - 1);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Action = { t: number; run: () => Promise<void> };

function planGroup(gi: number, places: Merchant[], start: number): Action[] {
  const id = `sim-${Date.now().toString(36)}-${gi}`;
  const party = pick([3, 4, 4, 5, 6, 6, 8]), day = pick(DAYS);
  const food = places.map((m) => (m.tags ?? []).find((t) => !["bar", "restaurant", "american"].includes(t))).find(Boolean);
  const ask = `@PickMe ${food ? food + " " : ""}dinner ${DAYWORD[day]}, ${party} of us`;
  const bids: (LiveBid & { maxD: number; maxP: number; how: string; id: string })[] = places.map((m, i) => ({
    n: i + 1, id: m.id, name: m.name, short: m.short, time: pick(TIMES), perk: m.rules.perk,
    discount: m.rules.discountPct, points: m.rules.pointsMultiplier, value: 0, startDiscount: m.rules.discountPct, startPoints: m.rules.pointsMultiplier,
    last: "opened", maxD: m.rules.maxDiscountPct ?? m.rules.discountPct, maxP: m.rules.maxPointsMultiplier ?? m.rules.pointsMultiplier, how: m.rules.bidWith ?? "discount",
  }));
  bids.forEach((b) => (b.value = value(b)));
  const tag = { group: id, sim: true };
  const strip = (): LiveBid[] => bids.map(({ maxD, maxP, how, id: _, ...b }) => ({ ...b }));
  const acts: Action[] = [];
  let t = start;
  const at = (dt: number, run: () => Promise<void>) => { t += dt; acts.push({ t, run }); };
  at(0, async () => {
    await logEvent({ type: "request", text: `Group asked: "${ask}" (${day}, ${party} people, simulated)`, ...tag });
    await setLive({ id, ask, dayName: day, party, occasion: "dinner", status: "collecting", round: 0, bids: [], raises: 0, startedAt: new Date().toISOString(), sim: true });
  });
  bids.forEach((b) => at(900 + Math.random() * 600, async () => {
    await logEvent({ type: "offer", merchantId: b.id, text: `${b.name}: ${b.discount}% off + ${b.points}x, ${b.time}`, ...tag });
    await patchAuction(id, (s) => { s.bids.push(strip().find((x) => x.n === b.n)!); });
  }));
  at(1200, async () => {
    await logEvent({ type: "info", text: "Bidding started", ...tag });
    await patchAuction(id, (s) => { s.status = "bidding"; s.round = 1; });
  });
  // Rounds: weakest first; anyone behind raises within its owner's limits or drops out
  let raises = 0;
  for (let round = 1; round <= 3; round++) {
    let moved = false;
    const order = [...bids].filter((b) => b.last !== "passed").sort((a, b) => a.value - b.value);
    for (const b of order) {
      if (b.last === "passed") continue;
      const best = Math.max(...bids.filter((x) => x.n !== b.n && x.last !== "passed").map(value), -1);
      if (best < 0) break;
      const snap = { d: b.discount, p: b.points };
      if (value(b) > best) {
        b.last = "held"; b.reason = "I'm already the best deal on the table.";
        at(700 + Math.random() * 500, async () => {
          await logEvent({ type: "agent", merchantId: b.id, text: `${b.name}'s agent held at ${snap.d}% and ${snap.p}x points: ${b.reason}`, ...tag });
          await patchAuction(id, (s) => { const x = s.bids.find((y) => y.n === b.n); if (x) { x.last = "held"; x.reason = b.reason; } });
        });
        continue;
      }
      const canD = b.how !== "points" && b.discount < b.maxD, canP = b.how !== "discount" && b.points < b.maxP;
      if (!canD && !canP) {
        b.last = "passed"; b.reason = `This deal is past my owner's limits.`;
        at(700 + Math.random() * 500, async () => {
          await logEvent({ type: "agent", merchantId: b.id, text: `${b.name}'s agent passed at ${snap.d}% and ${snap.p}x points: ${b.reason}`, ...tag });
          await patchAuction(id, (s) => { const x = s.bids.find((y) => y.n === b.n); if (x) { x.last = "passed"; x.reason = b.reason; } });
        });
        continue;
      }
      if (canD && (!canP || Math.random() < 0.6)) b.discount = Math.min(b.maxD, b.discount + 1 + Math.floor(Math.random() * 3));
      else b.points += 1;
      b.value = value(b); b.last = "raised"; b.reason = "A rival offered more, and I still have room under my limit."; raises++; moved = true;
      const now = { d: b.discount, p: b.points, v: b.value, r: raises };
      at(800 + Math.random() * 700, async () => {
        await logEvent({ type: "agent", merchantId: b.id, text: `↑ ${b.name}: ${now.d}% + ${now.p}x`, ...tag });
        await patchAuction(id, (s) => { const x = s.bids.find((y) => y.n === b.n); if (x) { x.discount = now.d; x.points = now.p; x.value = now.v; x.last = "raised"; x.reason = b.reason; } s.raises = now.r; s.round = round; });
      });
    }
    if (!moved) break;
  }
  const win = [...bids].filter((b) => b.last !== "passed").sort((a, b) => b.value - a.value)[0] ?? bids[0];
  at(1200, async () => { await patchAuction(id, (s) => { s.status = "voting"; s.endedAt = new Date().toISOString(); }); });
  for (let v = 0; v < Math.ceil(party / 2); v++) at(500, async () => { await patchAuction(id, (s) => { s.votes = { ...(s.votes ?? {}), ["sim" + v]: win.n }; s.needed = Math.floor(party / 2) + 1; }); });
  at(700, async () => {
    await logEvent({ type: "win", merchantId: win.id, text: `${win.name} won ${day} ${win.time} for ${party} (simulated)`, ...tag });
    await patchAuction(id, (s) => { s.status = "booked"; s.winner = win.n; });
  });
  return acts;
}

export async function simulateNight(groups = 8) {
  if (await getJSON<boolean>("sim_running", false)) return { started: false, note: "Already running" };
  const places = (await listMerchants()).filter((m) => m.active && (m.kind ?? "restaurant") === "restaurant");
  if (places.length < 3) return { started: false, note: "Add places first" };
  // Each group gets 3 or 4 different places, near each other when possible, never shared with another group
  const used = new Set<string>(), byArea = new Map<string, Merchant[]>();
  places.forEach((m) => { const a = m.area ?? "NYC"; byArea.set(a, [...(byArea.get(a) ?? []), m]); });
  const areas = [...byArea.keys()].sort(() => Math.random() - 0.5);
  let acts: Action[] = [];
  for (let g = 0; g < groups; g++) {
    const pool = (byArea.get(areas[g % areas.length]) ?? places).filter((m) => !used.has(m.id));
    const from = pool.length >= 3 ? pool : places.filter((m) => !used.has(m.id));
    const chosen = from.sort(() => Math.random() - 0.5).slice(0, 3 + (Math.random() < 0.5 ? 1 : 0));
    if (chosen.length < 2) break;
    chosen.forEach((m) => used.add(m.id));
    acts = acts.concat(planGroup(g, chosen, g * 4500));
  }
  acts.sort((a, b) => a.t - b.t);
  await setJSON("sim_running", true);
  // One timeline, run in order, so simultaneous groups never overwrite each other's writes
  (async () => {
    const t0 = Date.now();
    try {
      for (const a of acts) {
        if (!(await getJSON<boolean>("sim_running", false))) break;
        const wait = t0 + a.t - Date.now(); if (wait > 0) await sleep(wait);
        await a.run().catch((e) => console.error("[sim]", e.message));
      }
    } finally { await setJSON("sim_running", false); }
  })();
  return { started: true, groups: Math.min(groups, acts.filter((a) => a.t >= 0).length ? groups : 0) };
}

export async function clearSimulation() {
  await setJSON("sim_running", false);
  await clearSimAuctions();
  await clearSimEvents();
}

export const simStatus = async () => ({ running: await getJSON<boolean>("sim_running", false), groups: (await getAuctions()).filter((a) => a.sim).length });
