// The live auction the dashboard and the /live screen show: one group request at a time,
// each restaurant's current bid, what it did last and why.
import { getJSON, setJSON } from "./store.js";
import type { Offer } from "./offers.js";
import { dealValue } from "./negotiate.js";

export type LiveBid = {
  n: number; name: string; short: string; time: string;
  discount: number; points: number; perk: string; value: number;
  startDiscount: number; startPoints: number;
  last: "opened" | "raised" | "held" | "passed"; reason?: string; slow?: boolean;
};
export type LiveState = {
  id: string; ask: string; dayName: string; party: number; occasion: string;
  status: "collecting" | "bidding" | "voting" | "booked" | "idle";
  round: number; bids: LiveBid[]; raises: number; startedAt: string; endedAt?: string; winner?: number;
  votes?: Record<string, number>; needed?: number;
  sim?: boolean; // made up by "Simulate a busy night"; never booked for real
};

const KEY = "live_auction";
const HISTORY = "auctions"; // the last 20 groups, so each one can be opened on its own in the dashboard
export const getLive = () => getJSON<LiveState | null>(KEY, null);
export const getAuctions = () => getJSON<LiveState[]>(HISTORY, []);
async function keep(s: LiveState) {
  const list = (await getAuctions()).filter((x) => x.id !== s.id);
  list.unshift(s);
  await setJSON(HISTORY, list.slice(0, 20));
}
export async function setLive(s: LiveState) { await setJSON(KEY, s); await keep(s); }
export async function patchLive(id: string, fn: (s: LiveState) => void) {
  const s = await getLive();
  if (!s || s.id !== id) return;
  fn(s);
  await setLive(s);
}

export function toBid(o: Offer, last: LiveBid["last"] = "opened", reason?: string): LiveBid {
  return {
    n: o.n, name: o.merchant.name, short: o.merchant.short, time: o.slot.time,
    discount: o.discountPct, points: o.pointsMultiplier, perk: o.perk, value: dealValue(o),
    startDiscount: o.startDiscount ?? o.discountPct, startPoints: o.startPoints ?? o.pointsMultiplier, last, reason,
  };
}

// Update a group that may no longer be the newest one (simulated groups run side by side)
export async function patchAuction(id: string, fn: (s: LiveState) => void) {
  const list = await getAuctions();
  const s = list.find((x) => x.id === id);
  if (!s) return;
  fn(s);
  await setJSON(HISTORY, list);
  const live = await getLive();
  if (live && live.id === id) await setJSON(KEY, s);
}
export async function clearSimAuctions() {
  const list = (await getAuctions()).filter((x) => !x.sim);
  await setJSON(HISTORY, list);
  const live = await getLive();
  if (live?.sim) await setJSON(KEY, list[0] ?? null);
}
