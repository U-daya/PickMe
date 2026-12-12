// Restaurant agents negotiate: each sees its rivals' current offers and decides to raise, hold or pass.
// An agent can raise its discount, its Bilt points multiplier, or both, depending on what its owner allows.
// On the owner's slow nights it may go all the way to its limits; on busy nights it stops halfway.
// The AI decides and explains. The numbers are always clamped to the owner's limits,
// so an agent can never give away more than its owner allowed. With no AI, a simple rule decides.
import type { Offer } from "./offers.js";
import type { PlanRequest } from "./parse.js";
import type { Combined } from "./prefs.js";
import { ask, parseJsonObject } from "./llm.js";

type Change = { from: number; to: number };
export type Decision = { action: "raise" | "hold" | "pass"; discount: Change; points: Change; reason: string };

// One extra 1x of Bilt points is worth about 2% off to a diner (about 60 points on a $60 dinner, roughly $1.20)
export const POINT_PCT = 2;
export const dealValue = (o: Pick<Offer, "discountPct" | "pointsMultiplier">) => o.discountPct + POINT_PCT * (o.pointsMultiplier - 1);

export function isSlow(o: Offer, req: PlanRequest) {
  return (o.merchant.rules.slowNights ?? ["Mon", "Tue", "Wed", "Sun"]).includes(req.dayName);
}

// The most this agent may offer tonight
export function limits(o: Offer, req: PlanRequest) {
  const r = o.merchant.rules;
  const bidWith = r.bidWith ?? "discount";
  const maxD = Math.max(o.discountPct, r.maxDiscountPct ?? Math.min(50, r.discountPct + 5));
  const maxP = Math.max(o.pointsMultiplier, r.maxPointsMultiplier ?? r.pointsMultiplier);
  const slow = isSlow(o, req);
  const half = (start: number, max: number) => start + Math.ceil((max - start) / 2);
  return {
    slow, bidWith,
    discount: bidWith === "points" ? o.discountPct : Math.max(o.discountPct, slow ? maxD : half(r.discountPct, maxD)),
    points: bidWith === "discount" ? o.pointsMultiplier : Math.max(o.pointsMultiplier, slow ? maxP : half(r.pointsMultiplier, maxP)),
  };
}

const same = (o: Offer, reason: string, action: "hold" | "pass"): Decision =>
  ({ action, discount: { from: o.discountPct, to: o.discountPct }, points: { from: o.pointsMultiplier, to: o.pointsMultiplier }, reason });

function ruleBased(o: Offer, rivals: Offer[], req: PlanRequest): Decision {
  const lim = limits(o, req);
  const best = Math.max(0, ...rivals.map(dealValue));
  const leader = rivals.find((r) => dealValue(r) === best);
  const mine = dealValue(o);
  if (mine > best) return same(o, "already the best deal on the table", "hold");
  const night = lim.slow ? `, since ${req.dayName} is a slow night` : "";
  // Try the cheapest way to get ahead: points first (they cost the restaurant less), then discount
  const step = lim.slow ? 2 : 1;
  const options: { d: number; p: number }[] = [];
  for (let p = o.pointsMultiplier; p <= lim.points; p++)
    for (let d = o.discountPct; d <= lim.discount; d += 1) options.push({ d, p });
  const beat = options.filter((x) => x.d + POINT_PCT * (x.p - 1) > best)
    .sort((a, b) => (a.d + POINT_PCT * (a.p - 1)) - (b.d + POINT_PCT * (b.p - 1)) || a.d - b.d)[0];
  const pick = beat && lim.slow && beat.d < lim.discount ? { ...beat, d: Math.min(lim.discount, beat.d + step - 1) } : beat;
  const who = leader?.merchant.name ?? "the leader";
  if (pick && (pick.d !== o.discountPct || pick.p !== o.pointsMultiplier))
    return { action: "raise", discount: { from: o.discountPct, to: pick.d }, points: { from: o.pointsMultiplier, to: pick.p }, reason: `beating ${who}'s deal${night}` };
  const top = { d: lim.discount, p: lim.points };
  if (top.d + POINT_PCT * (top.p - 1) === best && (top.d !== o.discountPct || top.p !== o.pointsMultiplier))
    return { action: "raise", discount: { from: o.discountPct, to: top.d }, points: { from: o.pointsMultiplier, to: top.p }, reason: `matching ${who} at my limit` };
  return same(o, lim.slow ? `${who}'s deal is past my owner's limits` : `${req.dayName} is busy for us, so I won't chase ${who}`, "pass");
}

function describe(o: Pick<Offer, "discountPct" | "pointsMultiplier" | "perk">) {
  return `${o.discountPct}% off + ${o.perk}, ${o.pointsMultiplier}x Bilt points`;
}

export async function decide(o: Offer, rivals: Offer[], req: PlanRequest, prefs?: Combined): Promise<Decision> {
  const lim = limits(o, req);
  const fallback = ruleBased(o, rivals, req);
  const canD = lim.discount > o.discountPct, canP = lim.points > o.pointsMultiplier;
  if (!canD && !canP) return fallback; // nothing to decide
  const prefLine = prefs?.people
    ? `The group told us: ${[prefs.diet.length && `diets ${prefs.diet.join(", ")}`, prefs.avoid.length && `avoid ${prefs.avoid.join(", ")}`, prefs.like.length && `would like ${prefs.like.join(", ")}`, prefs.budget && `budget about $${prefs.budget} a main`].filter(Boolean).join("; ")}. Your kitchen: ${(o.merchant.tags ?? [o.merchant.short]).join(", ")}.`
    : "";
  const prompt = [
    o.merchant.kind === "studio"
      ? `You are the booking agent for ${o.merchant.name}, a fitness studio in New York. Your offer is for the ${o.merchant.short} class.`
      : `You are the booking agent for ${o.merchant.name} (${o.merchant.short}), a restaurant in New York.`,
    o.merchant.kind === "studio"
      ? `A group of ${req.party} friends is choosing a class to take together on ${req.dayName} at ${o.slot.time}. Studios are bidding for them.`
      : `A group of ${req.party} friends is choosing where to eat on ${req.dayName} at ${o.slot.time}. Restaurants are bidding for them.`,
    `Your current offer: ${describe(o)}.`,
    `Tonight your owner lets you go up to ${lim.discount}% off and ${lim.points}x Bilt points, never more.`,
    lim.slow ? `${req.dayName} is one of your owner's slow nights, so filling a table matters a lot.` : `${req.dayName} is not a slow night for you, so don't give away margin you don't need to.`,
    `Diners value one extra 1x of Bilt points about the same as ${POINT_PCT}% off. Points usually cost you less than a discount.`,
    ...(prefLine ? [prefLine] : []),
    `Rival offers right now:`,
    ...rivals.map((r) => `- ${r.merchant.name}: ${describe(r)}`),
    `Decide: "raise" (set new values within your limits), "hold" (keep your offer), or "pass" (you won't go higher).`,
    `Think like a smart owner: win the group if it's worth it, but don't give away more than needed.`,
    `Reply with JSON only: {"action":"raise|hold|pass","discount":<number>,"points":<number>,"reason":"<max 15 words, first person, no emojis>"}`,
  ].join("\n");

  const j = parseJsonObject(await ask(prompt, { maxTokens: 140, temperature: 0.4, timeoutMs: 5000, tag: "negotiate" }));
  if (!j || !["raise", "hold", "pass"].includes(j.action)) return fallback;

  const reason = String(j.reason ?? "").replace(/["“”]/g, "").replace(/\s+/g, " ").trim().slice(0, 120) || fallback.reason;
  if (j.action === "raise") {
    // The owner's limits always win, and nothing ever goes down
    const clamp = (v: any, cur: number, max: number) => Math.min(max, Math.max(cur, Math.round(Number(v)) || cur));
    const d = clamp(j.discount, o.discountPct, lim.discount);
    const p = clamp(j.points, o.pointsMultiplier, lim.points);
    if (d === o.discountPct && p === o.pointsMultiplier) return same(o, reason, canD || canP ? "hold" : "pass");
    return { action: "raise", discount: { from: o.discountPct, to: d }, points: { from: o.pointsMultiplier, to: p }, reason };
  }
  return same(o, reason, j.action);
}
