// Restaurants that can compete, with the rules their owners set.
import { getJSON, setJSON } from "./store.js";
import type { Profile } from "./string.js";
// Bundled into the server build, so Netlify has it without reading files from disk
import seed from "../data/merchants.json" with { type: "json" };

export type Rules = {
  days: string[];
  minParty: number;
  discountPct: number;
  perk: string;
  pointsMultiplier: number;
  capPerNight: number;
};

export type Merchant = {
  id: string; // Bilt merchant_catalog_id
  name: string;
  short: string;
  address: string;
  active: boolean; // only active (paying) restaurants can send offers
  rules: Rules;
  whop?: { email?: string; membershipId?: string; status?: string; updatedAt?: string };
  stats?: { offers: number; wins: number };
  profile?: Profile; // learned from the restaurant's own website through String
};

const KEY = "merchants";

export async function listMerchants(): Promise<Merchant[]> {
  let list = await getJSON<Merchant[] | null>(KEY, null);
  if (!list) {
    list = JSON.parse(JSON.stringify(seed)) as Merchant[];
    await setJSON(KEY, list);
  }
  return list.map((m) => ({ ...m, stats: m.stats ?? { offers: 0, wins: 0 } }));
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
  perk: "a free appetizer for the table",
  pointsMultiplier: 2,
  capPerNight: 2,
};
