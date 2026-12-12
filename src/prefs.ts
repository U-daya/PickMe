// Friend preferences: each person in a group tells PickMe once ("pickme I'm vegetarian, no sushi, under $50")
// and every later offer is shaped around the whole group. Saved per group, one entry per friend.
import { getJSON, setJSON, k } from "./store.js";
import type { Merchant } from "./merchants.js";

export type Pref = { diet: string[]; avoid: string[]; like: string[]; budget?: number; name?: string; updatedAt: string };
export type GroupPrefs = Record<string, Pref>; // phone number -> that friend's preferences

const DIETS: Record<string, string> = {
  vegetarian: "vegetarian", veggie: "vegetarian", vegan: "vegan", pescatarian: "pescatarian",
  "gluten free": "gluten-free", "gluten-free": "gluten-free", gf: "gluten-free", celiac: "gluten-free",
  halal: "halal", kosher: "kosher", "dairy free": "dairy-free", "dairy-free": "dairy-free", "nut free": "nut-free", "nut allergy": "nut-free",
};
const FOODS = ["sushi", "seafood", "fish", "steak", "meat", "italian", "pizza", "pasta", "burgers", "american", "mexican", "tacos", "thai", "chinese", "japanese", "indian", "french", "spicy food", "spicy"];

const key = (groupId: string) => `prefs_${k(groupId)}`;
export const getPrefs = (groupId: string) => getJSON<GroupPrefs>(key(groupId), {});
export const clearPrefs = (groupId: string) => setJSON(key(groupId), {});

// Returns the parts of a message that are preferences, or null if it isn't one.
// Only triggers on clear phrasing so normal chatter is ignored.
export function parsePref(text: string): Omit<Pref, "updatedAt"> | null {
  let t = text.toLowerCase().replace(/[’']/g, "'").trim();
  const addressed = /^(@?pickme)\b[:,]?\s*/.test(t);
  t = t.replace(/^(@?pickme)\b[:,]?\s*/, "");
  const iAm = /^(i'?m|im|i am)\s+(a\s+)?/.test(t);
  if (!addressed && !iAm && !/^(no|not|i don'?t (eat|like|do)|i can'?t (eat|do)|i love|i like|budget|under|allergic)\b/.test(t)) return null;
  if (!addressed && t.split(/\s+/).length > 12) return null; // long messages are chatter

  const out = { diet: [] as string[], avoid: [] as string[], like: [] as string[], budget: undefined as number | undefined };
  for (const [word, diet] of Object.entries(DIETS)) if (new RegExp(`\\b${word}\\b`).test(t) && !out.diet.includes(diet)) out.diet.push(diet);
  for (const f of FOODS) {
    const avoid = new RegExp(`\\b(no|not|hate|don'?t (eat|like|do)|can'?t (eat|do)|allergic to|skip|anything but)\\s+(\\w+\\s+){0,2}?${f}\\b`).test(t);
    const like = new RegExp(`\\b(love|like|craving|want|feeling|down for|prefer)\\s+(\\w+\\s+){0,2}?${f}\\b`).test(t);
    const tag = f === "fish" ? "seafood" : f === "spicy" ? "spicy food" : f;
    if (avoid && !out.avoid.includes(tag)) out.avoid.push(tag);
    else if (like && !out.like.includes(tag)) out.like.push(tag);
  }
  const b = t.match(/(?:under|below|max|budget(?: is| of)?|less than|no more than)\s*\$?\s*(\d{2,3})/) ?? t.match(/\$(\d{2,3})\s*(?:max|tops|or less|per person|a head)/);
  if (b) out.budget = parseInt(b[1], 10);
  if (!out.diet.length && !out.avoid.length && !out.like.length && !out.budget) return null;
  return out;
}

export async function savePref(groupId: string, from: string, p: Omit<Pref, "updatedAt">) {
  const all = await getPrefs(groupId);
  const old = all[from];
  // New statements add to what this friend said before; a new budget replaces the old one
  all[from] = {
    diet: [...new Set([...(old?.diet ?? []), ...p.diet])],
    avoid: [...new Set([...(old?.avoid ?? []), ...p.avoid])].filter((x) => !p.like.includes(x)),
    like: [...new Set([...(old?.like ?? []), ...p.like])].filter((x) => !p.avoid.includes(x)),
    budget: p.budget ?? old?.budget,
    updatedAt: new Date().toISOString(),
  };
  await setJSON(key(groupId), all);
  return all;
}

// The whole group in one view: every diet anyone has, every food anyone avoids, the lowest budget
export function combine(all: GroupPrefs) {
  const list = Object.values(all);
  const diet = [...new Set(list.flatMap((p) => p.diet))];
  const avoid = [...new Set(list.flatMap((p) => p.avoid))];
  const like = [...new Set(list.flatMap((p) => p.like))].filter((x) => !avoid.includes(x));
  const budgets = list.map((p) => p.budget).filter((b): b is number => !!b);
  return { diet, avoid, like, budget: budgets.length ? Math.min(...budgets) : undefined, people: list.length };
}
export type Combined = ReturnType<typeof combine>;

export function summary(c: Combined): string {
  if (!c.people) return "No preferences yet. Anyone can text something like \"pickme I'm vegetarian, no sushi, under $50\".";
  const parts = [
    c.diet.length && `diets: ${c.diet.join(", ")}`,
    c.avoid.length && `skip: ${c.avoid.join(", ")}`,
    c.like.length && `would like: ${c.like.join(", ")}`,
    c.budget && `budget: about $${c.budget} a main`,
  ].filter(Boolean);
  return `Your group's preferences (${c.people} ${c.people === 1 ? "person" : "people"}): ${parts.join("; ")}.`;
}

// How well a restaurant fits the group. Never hides a restaurant for a small mismatch:
// it only skips a place whose main cuisine is something the group said no to.
export function fit(m: Merchant, c: Combined, priceAfterDiscount?: number | null) {
  const tags = (m.tags?.length ? m.tags : [m.short]).map((t) => t.toLowerCase());
  const has = (word: string) => tags.some((t) => t.includes(word));
  const good: string[] = [], warn: string[] = [];
  if (c.avoid.length && c.avoid.some((a) => tags[0]?.includes(a.replace(" food", "")))) return { skip: true, good, warn, score: -10 };
  for (const d of c.diet) {
    const word = d.replace("-", " ").split(" ")[0]; // "gluten-free" -> "gluten"
    if (has(word) || (d === "pescatarian" && has("seafood"))) good.push(`${d} options`);
    else warn.push(`check ${d} options`);
  }
  for (const l of c.like) if (has(l)) good.push(l);
  for (const a of c.avoid) if (has(a.replace(" food", ""))) warn.push(`serves ${a}, plus other dishes`);
  if (c.budget && priceAfterDiscount) {
    if (priceAfterDiscount <= c.budget) good.push(`mains about $${priceAfterDiscount}, under your $${c.budget}`);
    else warn.push(`mains about $${priceAfterDiscount}, over your $${c.budget}`);
  }
  return { skip: false, good, warn, score: good.length * 2 - warn.length };
}
