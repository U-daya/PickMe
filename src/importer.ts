// Fills PickMe with real Bilt places: restaurants, bars and cafes (Bilt Dining) and fitness studios (Bilt Fitness)
// across Manhattan, Brooklyn and Queens. Each click runs the next batch of searches (Bilt allows 60 calls a minute),
// so pressing "Add more places" again keeps going where the last one stopped.
// Each place gets its own made-up, owner-editable deal so the bidding is varied.
import { callTool } from "./bilt/client.js";
import { listMerchants, saveMerchants, DEFAULT_RULES, type Merchant } from "./merchants.js";
import { getJSON, setJSON } from "./store.js";
import { logEvent } from "./events.js";

const AREAS = ["Meatpacking District", "West Village", "Chelsea", "Greenwich Village", "SoHo", "Flatiron", "East Village", "Lower East Side", "Tribeca", "Nolita", "Midtown",
  "Upper West Side", "Upper East Side", "Williamsburg", "Greenpoint", "DUMBO", "Park Slope", "Bushwick", "Astoria", "Long Island City"];
const DINING = ["restaurants", "bars", "cocktail bar", "wine bar", "brunch", "italian", "sushi", "mexican", "korean", "steakhouse", "cafe"];
const FITNESS = ["spin", "barre", "yoga", "pilates", "boxing", "hiit"];
type Job = { area: string; cat: "DINING" | "FITNESS"; q: string };
const JOBS: Job[] = AREAS.flatMap((area) => [...DINING.map((q) => ({ area, cat: "DINING" as const, q })), ...FITNESS.map((q) => ({ area, cat: "FITNESS" as const, q }))]);
const PER_CLICK = 12; // keeps each click well under Netlify's request timeout
const AT_ONCE = 3;

const PERKS = ["a free appetizer for the table", "dessert on the house", "a round of drinks", "a free bottle of wine", "chef's tasting bites", "free mocktails", "priority seating", "a welcome glass of bubbly"];
const STUDIO_PERKS = ["free shoe rental", "free smoothies after class", "a free guest pass", "free towel and water", "a free next class", "free mat rental"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Same place always gets the same deal (stable across re-imports)
function seeded(id: string) {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
}

function rulesFor(id: string, studio: boolean): Merchant["rules"] {
  const r = seeded(id);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const slow = DAYS.filter((d) => ["Mon", "Tue", "Wed", "Sun"].includes(d) && r() < 0.7);
  const pointsMultiplier = studio ? 2 + Math.floor(r() * 2) : 1 + Math.floor(r() * 3);
  if (studio) return { ...DEFAULT_RULES, days: [...DAYS], minParty: 2, discountPct: 0, maxDiscountPct: 0, perk: pick(STUDIO_PERKS),
    pointsMultiplier, maxPointsMultiplier: pointsMultiplier + 2 + Math.floor(r() * 3), capPerNight: 3, bidWith: "points", slowNights: slow.length ? slow : ["Tue"] };
  const discountPct = 5 + Math.floor(r() * 4) * 5; // 5..20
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

const TAG_WORDS = ["italian", "pasta", "pizza", "sushi", "japanese", "ramen", "korean", "chinese", "thai", "indian", "mexican", "tacos", "french", "spanish", "tapas", "greek", "mediterranean", "middle eastern", "steak", "steakhouse", "seafood", "oysters", "burgers", "american", "vegan", "vegetarian", "gluten", "brunch", "cocktail", "cocktails", "wine", "bar", "rooftop", "bakery", "cafe", "coffee",
  "spin", "cycling", "barre", "yoga", "pilates", "boxing", "hiit", "strength", "bootcamp"];
const tagsFrom = (text: string) => TAG_WORDS.filter((w) => text.toLowerCase().includes(w)).slice(0, 8);

function payload(res: any): any {
  if (res?.structuredContent) return res.structuredContent;
  const text = (res?.content ?? []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("\n");
  try { return JSON.parse(text); } catch { return {}; }
}

export async function importPlaces(): Promise<{ added: number; restaurants: number; studios: number; searches: number; done: boolean; progress: number }> {
  const list = await listMerchants();
  const have = new Set(list.map((m) => m.id));
  let cursor = await getJSON<number>("import_cursor", 0);
  let added = 0, searches = 0;
  const add = (job: Job, found: any[]) => {
    for (const m of found) {
      const id = m.merchant_catalog_id;
      if (!id || have.has(id)) continue;
      have.add(id);
      const studio = job.cat === "FITNESS";
      const tags = tagsFrom(`${m.name} ${m.description ?? ""} ${job.q === "restaurants" || job.q === "bars" ? "" : job.q} ${job.q === "bars" ? "bar" : ""}`);
      list.push({
        kind: studio ? "studio" : "restaurant", id, name: m.name, short: (m.description ?? tags[0] ?? (studio ? job.q : "restaurant")).slice(0, 40),
        address: m.address?.street ?? job.area, area: m.address?.neighborhood ?? job.area.replace(" District", ""),
        liked: (m.ranking?.why ?? []).some((w: string) => /similar to places/i.test(w)),
        active: true, rules: rulesFor(id, studio), tags: tags.length ? tags : [studio ? job.q : "restaurant"], stats: { offers: 0, wins: 0 },
      });
      added++;
    }
  };
  while (cursor < JOBS.length && searches < PER_CLICK) {
    const batch = JOBS.slice(cursor, cursor + AT_ONCE);
    cursor += batch.length; searches += batch.length;
    const results = await Promise.all(batch.map(async (job) => {
      try { return payload(await callTool("omnisearch", { query: job.q, location_name: `${job.area}, New York`, categories: [job.cat], page_size: 25 }))?.data?.merchants ?? []; }
      catch (e: any) { console.error("[import]", job.area, job.q, e.message); return []; }
    }));
    batch.forEach((job, k) => add(job, results[k]));
    // Save after every round, so a slow click never loses work
    await setJSON("import_cursor", cursor);
    await saveMerchants(list);
  }
  await setJSON("import_cursor", cursor);
  await saveMerchants(list);
  const studios = list.filter((m) => m.kind === "studio").length;
  await logEvent({ type: "info", text: `Added ${added} Bilt places. ${list.length - studios} restaurants and bars, ${studios} studios.` });
  return { added, restaurants: list.length - studios, studios, searches, done: cursor >= JOBS.length, progress: Math.round((100 * cursor) / JOBS.length) };
}
