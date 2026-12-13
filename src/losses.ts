// Why a restaurant lost a group: saved for every place that bid but wasn't picked.
// The dashboard turns these into plain advice ("2 of your 3 losses were by 3% or less").
import { getJSON, setJSON } from "./store.js";
import type { Offer } from "./offers.js";
import type { PlanRequest } from "./parse.js";
import { dealValue, limits } from "./negotiate.js";

export type Loss = {
  at: string; merchantId: string; winner: string; party: number; dayName: string; time: string;
  mine: { discount: number; points: number }; theirs: { discount: number; points: number };
  gap: number;         // how far behind the winner, in deal points (1 = 1% off)
  atLimit: boolean;    // the agent was already at the most it was allowed to offer that night
  heldBack: boolean;   // not a slow night, so the agent kept some room
};

const KEY = "losses";
export const listLosses = () => getJSON<Loss[]>(KEY, []);

export async function recordLosses(offers: Offer[], winnerN: number, req: PlanRequest) {
  const win = offers.find((o) => o.n === winnerN);
  if (!win) return;
  const list = await listLosses();
  for (const o of offers) {
    if (o.n === winnerN) continue;
    const lim = limits(o, req);
    const r = o.merchant.rules;
    const maxD = r.maxDiscountPct ?? r.discountPct, maxP = r.maxPointsMultiplier ?? r.pointsMultiplier;
    list.unshift({
      at: new Date().toISOString(), merchantId: o.merchant.id, winner: win.merchant.name,
      party: req.party, dayName: req.dayName, time: o.slot.time,
      mine: { discount: o.discountPct, points: o.pointsMultiplier }, theirs: { discount: win.discountPct, points: win.pointsMultiplier },
      gap: Math.max(0, dealValue(win) - dealValue(o)),
      atLimit: o.discountPct >= lim.discount && o.pointsMultiplier >= lim.points,
      heldBack: !lim.slow && (lim.discount < maxD || lim.points < maxP),
    });
  }
  await setJSON(KEY, list.slice(0, 500));
}
