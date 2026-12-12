// Restaurant agents compete: each active merchant checks real Bilt availability
// and builds an offer from its own rules.
import { getSlots, type Slot } from "./bilt/dining.js";
import type { PlanRequest } from "./parse.js";
import { listMerchants, type Merchant } from "./merchants.js";
import { winsOn } from "./caps.js";
import { fit, type Combined } from "./prefs.js";

export type Offer = {
  n: number; merchant: Merchant; slot: Slot; discountPct: number; perk: string; pointsMultiplier: number;
  fit?: { good: string[]; warn: string[] }; // how it matches the group's preferences
  startDiscount?: number; startPoints?: number; // the opening offer, before any bidding
};

export type { Merchant };

const toMin = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };

function bestSlot(slots: Slot[], preferred: string): Slot | undefined {
  if (!slots.length) return undefined;
  // Prefer slots we can book in-app, then closest to the preferred time
  return [...slots].sort((a, b) =>
    Number(b.bookableInApp) - Number(a.bookableInApp) ||
    Math.abs(toMin(a.rawTime) - toMin(preferred)) - Math.abs(toMin(b.rawTime) - toMin(preferred)))[0];
}

export const mainPrice = (o: Pick<Offer, "merchant" | "discountPct">) =>
  o.merchant.profile?.entreePrice ? Math.round(o.merchant.profile.entreePrice * (1 - o.discountPct / 100)) : null;

export async function collectOffers(req: PlanRequest, prefs?: Combined): Promise<{ offers: Offer[]; declined: string[] }> {
  const merchants = (await listMerchants()).filter((m) => m.active);
  const declined: string[] = [];
  const results = await Promise.all(merchants.map(async (m) => {
    if (!m.rules.days.includes(req.dayName)) { declined.push(`${m.name}: not offering ${req.dayName}`); return null; }
    const f = prefs?.people ? fit(m, prefs, mainPrice({ merchant: m, discountPct: m.rules.discountPct })) : null;
    if (f?.skip) { declined.push(`${m.name}: the group said no to ${m.tags?.[0] ?? m.short}`); return null; }
    if (req.party < m.rules.minParty) { declined.push(`${m.name}: needs ${m.rules.minParty}+ people`); return null; }
    if ((await winsOn(m.id, req.date)) >= m.rules.capPerNight) { declined.push(`${m.name}: already has ${m.rules.capPerNight} groups that night`); return null; }
    try {
      const [from, to] = req.occasion === "lunch" || req.occasion === "brunch" ? ["11:00", "15:00"] : req.occasion === "drinks" ? ["20:00", "23:00"] : ["17:00", "22:00"];
      const slots = await getSlots(m.id, req.date, req.party, from, to);
      const slot = bestSlot(slots, req.preferredTime);
      if (!slot) { declined.push(`${m.name}: no open tables`); return null; }
      return {
        merchant: m, slot, discountPct: m.rules.discountPct, perk: m.rules.perk, pointsMultiplier: m.rules.pointsMultiplier,
        startDiscount: m.rules.discountPct, startPoints: m.rules.pointsMultiplier,
        ...(f ? { fit: { good: f.good, warn: f.warn }, score: f.score } : {}),
      };
    } catch (e: any) {
      console.error(`[offer] ${m.name} failed: ${e.message}`);
      declined.push(`${m.name}: error ${e.message}`);
      return null;
    }
  }));
  // Best fit for the group first, then the best deal
  const value = (o: any) => o.discountPct + 2 * (o.pointsMultiplier - 1);
  const offers = (results.filter(Boolean) as any[])
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || value(b) - value(a))
    .map(({ score, ...o }, i) => ({ ...o, n: i + 1 }) as Offer);
  return { offers, declined };
}

export function offerText(o: Offer, party: number, pitch?: string | null, askToBook = true) {
  return [
    `#${o.n} ${o.merchant.name} (${o.merchant.short})`,
    ...(pitch ? [pitch] : []),
    `${o.slot.time} for ${party}`,
    `${o.discountPct}% off + ${o.perk}`,
    ...(mainPrice(o) ? [`Mains about $${mainPrice(o)} after the discount`] : []),
    `${o.pointsMultiplier}x Bilt points`,
    ...(o.fit?.good.length ? [`Good for your group: ${o.fit.good.join(", ")}`] : []),
    ...(o.fit?.warn.length ? [`Heads up: ${o.fit.warn.join(", ")}`] : []),
    ...(askToBook ? [`Reply ${o.n} to book`] : []),
  ].join("\n");
}
