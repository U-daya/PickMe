// Restaurants that can compete, with the rules their owners set.
import { getJSON, setJSON } from "./store.js";
import type { Profile } from "./string.js";
// Bundled into the server build, so Netlify has it without reading files from disk
import seed from "../data/merchants.json" with { type: "json" };

export type Rules = {
  days: string[];
  minParty: number;
  discountPct: number;
  maxDiscountPct?: number; // the most the agent may offer when rivals compete
  perk: string;
  pointsMultiplier: number;
  capPerNight: number;
  bidWith?: "discount" | "points" | "both"; // what the agent may raise when rivals compete
  maxPointsMultiplier?: number; // the most Bilt points multiplier the agent may offer
  slowNights?: string[]; // nights the agent bids harder; other nights it holds back
};

export type Merchant = {
  kind?: "restaurant" | "studio"; // studios bid for group workouts the same way
  id: string; // Bilt merchant_catalog_id
  name: string;
  short: string;
  address: string;
  area?: string; // neighborhood, from the Bilt search it was imported with
  liked?: boolean; // Bilt ranked it "similar to places this member books"
  active: boolean; // only active (paying) restaurants can send offers
  rules: Rules;
  whop?: { email?: string; membershipId?: string; status?: string; updatedAt?: string };
  stats?: { offers: number; wins: number };
  profile?: Profile; // learned from the restaurant's own website through String
  tags?: string[]; // what the kitchen serves, used to match group preferences
  ratings?: number[]; // 1 to 5 from groups after dinner
};

const KEY = "merchants";

export async function listMerchants(): Promise<Merchant[]> {
  let list = await getJSON<Merchant[] | null>(KEY, null);
  if (!list) {
    list = JSON.parse(JSON.stringify(seed)) as Merchant[];
    await setJSON(KEY, list);
  }
  // Restaurants saved before "maximum discount" existed get the starting list's value (or 5 points above their deal)
  const seeded = new Map((seed as Merchant[]).map((m) => [m.id, m.rules.maxDiscountPct]));
  const seedRules = new Map((seed as Merchant[]).map((m) => [m.id, m.rules]));
  const seedTags = new Map((seed as Merchant[]).map((m) => [m.id, m.tags]));
  return list.map((m) => ({
    ...m,
    rules: {
      ...m.rules,
      maxDiscountPct: m.rules.maxDiscountPct ?? seeded.get(m.id) ?? Math.min(50, m.rules.discountPct + 5),
      bidWith: m.rules.bidWith ?? seedRules.get(m.id)?.bidWith ?? "discount",
      maxPointsMultiplier: Math.max(m.rules.pointsMultiplier, m.rules.maxPointsMultiplier ?? seedRules.get(m.id)?.maxPointsMultiplier ?? m.rules.pointsMultiplier + 2),
      slowNights: m.rules.slowNights ?? seedRules.get(m.id)?.slowNights ?? ["Mon", "Tue", "Wed", "Sun"],
    },
    tags: m.tags ?? seedTags.get(m.id) ?? [],
    stats: m.stats ?? { offers: 0, wins: 0 },
  }));
}

export async function saveMerchants(list: Merchant[]) {
  await setJSON(KEY, list);
}

export async function updateMerchant(id: string, fn: (m: Merchant) => void): Promise<Merchant | null> {
  const list = await listMerchants();
  const m = list.find((x) => x.id === id);
  if (!m) return null;
  fn(m);
  await saveMerchants(list);
  return m;
}

export async function addMerchant(m: Merchant) {
  const list = await listMerchants();
  if (list.some((x) => x.id === m.id)) return list.find((x) => x.id === m.id)!;
  list.push(m);
  await saveMerchants(list);
  return m;
}

export async function bumpStat(id: string, stat: "offers" | "wins") {
  await updateMerchant(id, (m) => {
    m.stats = m.stats ?? { offers: 0, wins: 0 };
    m.stats[stat] += 1;
  });
}

export const DEFAULT_RULES: Rules = {
  days: ["Mon", "Tue", "Wed", "Thu"],
  minParty: 4,
  discountPct: 10,
  maxDiscountPct: 20,
  perk: "a free appetizer for the table",
  pointsMultiplier: 2,
  capPerNight: 2,
  bidWith: "discount",
  maxPointsMultiplier: 4,
  slowNights: ["Mon", "Tue", "Wed", "Sun"],
};
