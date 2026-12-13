// Fills PickMe with real Bilt restaurants: searches Meatpacking and nearby neighborhoods on the Bilt Member MCP
// and adds up to `target` of them, each with its own (made-up, owner-editable) deal so the bidding is varied.
import { searchRestaurants } from "./bilt/dining.js";
import { listMerchants, saveMerchants, DEFAULT_RULES, type Merchant } from "./merchants.js";
import { logEvent } from "./events.js";

const AREAS = ["Meatpacking District, New York", "West Village, New York", "Chelsea, New York", "Greenwich Village, New York", "SoHo, New York", "Flatiron, New York"];
const QUERIES = ["restaurants", "italian", "sushi japanese", "steakhouse", "cocktail bar", "wine bar", "brunch", "mexican", "korean", "french bistro", "seafood", "pizza"];

const PERKS = ["a free appetizer for the table", "dessert on the house", "a round of drinks", "free bottle of wine", "chef's tasting bites", "free mocktails", "priority seating", "a welcome glass of bubbly"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Same restaurant always gets the same deal (stable across re-imports)
function seeded(id: string) {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
}

function rulesFor(id: string): Merchant["rules"] {
  const r = seeded(id);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const discountPct = 5 + Math.floor(r() * 4) * 5; // 5..20
  const pointsMultiplier = 1 + Math.floor(r() * 3); // 1..3
  const slow = DAYS.filter((d) => ["Mon", "Tue", "Wed", "Sun"].includes(d) && r() < 0.7);
  return {
    ...DEFAULT_RULES,
    days: DAYS.filter((d) => r() < 0.85 || slow.includes(d)),
    minParty: pick([2, 3, 4, 4, 5]),
    discountPct, maxDiscountPct: discountPct + 5 + Math.floor(r() * 3) * 5,
    perk: pick(PERKS),
    pointsMultiplier, maxPointsMultiplier: pointsMultiplier + 1 + Math.floor(r() * 3),
    capPerNight: pick([1, 2, 2, 3]),
    bidWith: pick(["discount", "points", "both", "both"] as const),
    slowNights: slow.length ? slow : ["Tue"],
  };
}

const TAG_WORDS = ["italian", "pasta", "pizza", "sushi", "japanese", "ramen", "korean", "chinese", "thai", "indian", "mexican", "tacos", "french", "spanish", "tapas", "greek", "mediterranean", "middle eastern", "steak", "steakhouse", "seafood", "oysters", "burgers", "american", "vegan", "vegetarian", "gluten", "brunch", "cocktail", "cocktails", "wine", "bar", "rooftop", "bakery", "cafe"];
function tagsFrom(text: string) {
  const t = text.toLowerCase();
  return TAG_WORDS.filter((w) => t.includes(w)).slice(0, 8);
}

export async function importRestaurants(target = 100): Promise<{ added: number; total: number; searches: number }> {
  const list = await listMerchants();
  const have = new Set(list.map((m) => m.id));
  let added = 0, searches = 0;
  outer: for (const area of AREAS) {
    for (const q of QUERIES) {
      if (list.filter((m) => (m.kind ?? "restaurant") === "restaurant").length >= target) break outer;
      if (searches >= 50) break outer; // stays well under Bilt's 60 calls a minute
      searches++;
      let found: Awaited<ReturnType<typeof searchRestaurants>> = [];
      try { found = await searchRestaurants(q, area, 25); } catch (e: any) { console.error("[import]", area, q, e.message); continue; }
      for (const r of found) {
        if (!r.id || have.has(r.id)) continue;
        have.add(r.id);
        const tags = tagsFrom(`${r.name} ${r.description ?? ""} ${q === "restaurants" ? "" : q}`);
        list.push({
          kind: "restaurant", id: r.id, name: r.name, short: (r.description ?? tags[0] ?? "restaurant").slice(0, 40),
          address: r.street ?? r.neighborhood ?? area.split(",")[0], active: true, rules: rulesFor(r.id), tags,
          stats: { offers: 0, wins: 0 },
        });
        added++;
      }
    }
  }
  await saveMerchants(list);
  await logEvent({ type: "info", text: `Imported ${added} Bilt restaurants. ${list.length} on PickMe now.` });
  return { added, total: list.length, searches };
}
