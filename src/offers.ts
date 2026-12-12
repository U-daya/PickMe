// Restaurant agents compete: each active merchant checks real Bilt availability
// and builds an offer from its own rules.
import { getSlots, type Slot } from "./bilt/dining.js";
import type { PlanRequest } from "./parse.js";
import { listMerchants, type Merchant } from "./merchants.js";
import { winsOn } from "./caps.js";

export type Offer = { n: number; merchant: Merchant; slot: Slot; discountPct: number; perk: string; pointsMultiplier: number };

export type { Merchant };

const toMin = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };

function bestSlot(slots: Slot[], preferred: string): Slot | undefined {
  if (!slots.length) return undefined;
  // Prefer slots we can book in-app, then closest to the preferred time
  return [...slots].sort((a, b) =>
    Number(b.bookableInApp) - Number(a.bookableInApp) ||
    Math.abs(toMin(a.rawTime) - toMin(preferred)) - Math.abs(toMin(b.rawTime) - toMin(preferred)))[0];
}

export async function collectOffers(req: PlanRequest): Promise<{ offers: Offer[]; declined: string[] }> {
  const merchants = (await listMerchants()).filter((m) => m.active);
  const declined: string[] = [];
  const results = await Promise.all(merchants.map(async (m) => {
    if (!m.rules.days.includes(req.dayName)) { declined.push(`${m.name}: not offering ${req.dayName}`); return null; }
    if (req.party < m.rules.minParty) { declined.push(`${m.name}: needs ${m.rules.minParty}+ people`); return null; }
    if ((await winsOn(m.id, req.date)) >= m.rules.capPerNight) { declined.push(`${m.name}: already has ${m.rules.capPerNight} groups that night`); return null; }
    try {
      const slots = await getSlots(m.id, req.date, req.party, "17:00", "22:00");
      const slot = bestSlot(slots, req.preferredTime);
      if (!slot) { declined.push(`${m.name}: no open tables`); return null; }
      return { merchant: m, slot, discountPct: m.rules.discountPct, perk: m.rules.perk, pointsMultiplier: m.rules.pointsMultiplier };
    } catch (e: any) {
      console.error(`[offer] ${m.name} failed: ${e.message}`);
      declined.push(`${m.name}: error ${e.message}`);
      return null;
    }
  }));
  const offers = results.filter(Boolean)
    .sort((a, b) => b!.discountPct - a!.discountPct)
    .map((o, i) => ({ ...o!, n: i + 1 }));
  return { offers, declined };
}

export function offerText(o: Offer, party: number, pitch?: string | null) {
  return [
    `#${o.n} ${o.merchant.name} (${o.merchant.short})`,
    ...(pitch ? [pitch] : []),
    `${o.slot.time} for ${party}`,
    `${o.discountPct}% off + ${o.perk}`,
    ...(o.merchant.profile?.entreePrice ? [`Mains about $${Math.round(o.merchant.profile.entreePrice * (1 - o.discountPct / 100))} after the discount`] : []),
    `${o.pointsMultiplier}x Bilt points`,
    `Reply ${o.n} to book`,
  ].join("\n");
}
