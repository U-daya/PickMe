// Studio agents: each studio's owner sets a perk and how far its agent may raise Bilt points.
// A studio's class becomes an "offer" in the same shape restaurants use, so studios run through the
// same auction engine (negotiate.ts) with the same owner limits. Points only: studios don't discount.
import { getJSON } from "./store.js";
import { listMerchants } from "./merchants.js";
import type { Offer } from "./offers.js";
import type { FitClass } from "./fitness.js";

export type StudioRules = { perk: string; pointsMultiplier: number; maxPointsMultiplier: number; slowNights: string[] };

const DEFAULT: StudioRules = { perk: "free smoothies after class", pointsMultiplier: 2, maxPointsMultiplier: 5, slowNights: ["Mon", "Tue", "Wed", "Thu"] };
// Made-up demo studios, used only by the offline tests (TEST_FAKE_BILT=1)
const DEMO: Record<string, StudioRules> = {
  "fake-studio-1": { perk: "free shoe rental", pointsMultiplier: 2, maxPointsMultiplier: 6, slowNights: ["Mon", "Tue", "Wed", "Sat"] },
  "fake-studio-2": { perk: "free smoothies after class", pointsMultiplier: 3, maxPointsMultiplier: 5, slowNights: ["Mon", "Tue", "Sun"] },
  "fake-studio-3": { perk: "a free guest pass", pointsMultiplier: 2, maxPointsMultiplier: 4, slowNights: ["Sat", "Sun"] },
};

// Owners' saved rules live under "studios" (studio id -> rules); anything unsaved gets the default
export async function studioRules(id: string): Promise<StudioRules> {
  if (process.env.TEST_FAKE_BILT === "1" && DEMO[id]) return DEMO[id];
  const m = (await listMerchants()).find((x) => x.id === id && x.kind === "studio"); // imported studio: its own deal
  if (m) return { perk: m.rules.perk, pointsMultiplier: m.rules.pointsMultiplier, maxPointsMultiplier: m.rules.maxPointsMultiplier ?? m.rules.pointsMultiplier + 2, slowNights: m.rules.slowNights ?? [] };
  const saved = await getJSON<Record<string, Partial<StudioRules>>>("studios", {});
  return { ...DEFAULT, ...(saved[id] ?? {}) };
}

export async function classOffers(classes: FitClass[]): Promise<Offer[]> {
  return Promise.all(classes.map(async (c) => {
    const r = await studioRules(c.studioId);
    return {
      n: c.n,
      merchant: {
        id: c.studioId, kind: "studio", name: c.studio, short: c.name, address: "", active: true,
        rules: { days: [], minParty: 1, discountPct: 0, maxDiscountPct: 0, perk: r.perk, pointsMultiplier: r.pointsMultiplier, maxPointsMultiplier: r.maxPointsMultiplier, capPerNight: 99, bidWith: "points", slowNights: r.slowNights },
      },
      slot: { time: c.time, rawTime: c.rawStart.slice(11, 19) || "09:00:00", rawDate: c.rawStart.slice(0, 10), platform: "bilt_fitness", bookableInApp: true },
      discountPct: 0, perk: r.perk, pointsMultiplier: r.pointsMultiplier, startDiscount: 0, startPoints: r.pointsMultiplier,
    } as Offer;
  }));
}
