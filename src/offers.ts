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

export const MAX_OFFERS = 4;    // how many places actually compete in the group chat
const SHORTLIST = 12;           // how many we check for open tables
const AT_ONCE = 4;              // Bilt allows 60 calls a minute, so check a few at a time

const HOME = ["Meatpacking", "West Village", "Chelsea"]; // where PickMe started

export type Funnel = { total: number; fit: number; checked: number; open: number };

function occasionOk(m: Merchant, occasion: PlanRequest["occasion"]) {
  const t = (m.tags ?? []).join(" ");
  if (occasion === "drinks") return !t || /bar|cocktail|wine|rooftop/.test(t) || !/cafe|bakery/.test(t);
  if (occasion === "brunch") return !/^bar$|cocktail bar/.test(t);
  return true;
}

export async function collectOffers(req: PlanRequest, prefs?: Combined): Promise<{ offers: Offer[]; declined: string[]; funnel: Funnel }> {
  const all = (await listMerchants()).filter((m) => m.active && (m.kind ?? "restaurant") === "restaurant");
  const declined: string[] = [];
  // 1) Filters that need no Bilt call: day, group size, nightly cap, group's no-gos, the occasion, a cuisine they named
  const passing: { m: Merchant; f: ReturnType<typeof fit> | null; score: number }[] = [];
  const otherCuisine: typeof passing = []; // used only if nothing serves the cuisine they named
  const otherArea: typeof passing = [];    // used only if nothing is in the area they named
  for (const m of all) {
    if (!m.rules.days.includes(req.dayName)) { declined.push(`${m.name}: not offering ${req.dayName}`); continue; }
    if (req.party < m.rules.minParty) { declined.push(`${m.name}: needs ${m.rules.minParty}+ people`); continue; }
    if (!occasionOk(m, req.occasion)) { declined.push(`${m.name}: not a ${req.occasion} spot`); continue; }
    const f = prefs?.people ? fit(m, prefs, mainPrice({ merchant: m, discountPct: m.rules.discountPct })) : null;
    if (f?.skip) { declined.push(`${m.name}: the group said no to ${m.tags?.[0] ?? m.short}`); continue; }
    const deal = m.rules.discountPct + 2 * (m.rules.pointsMultiplier - 1);
    const slowBonus = (m.rules.slowNights ?? []).includes(req.dayName) ? 6 : 0; // slow-night places are hungrier
    const near = !req.area && HOME.some((h) => (m.area ?? m.address ?? "").includes(h)) ? 5 : 0; // no area named: nearby first
    const entry = { m, f, score: (f?.score ?? 0) * 10 + deal + slowBonus + near + Math.random() * 4 };
    if (req.area && !`${m.area ?? ""} ${m.address}`.toLowerCase().includes(req.area.toLowerCase())) { otherArea.push(entry); continue; }
    const cuisine = req.query && req.kind === "dining" ? req.query.replace(/s$/, "") : null;
    const tagText = `${(m.tags ?? []).join(" ")} ${m.short} ${m.name}`.toLowerCase();
    (cuisine && !tagText.includes(cuisine) ? otherCuisine : passing).push(entry);
  }
  if (!passing.length) passing.push(...otherCuisine);
  if (!passing.length) passing.push(...otherArea);
  passing.sort((a, b) => b.score - a.score);
  // Nightly caps are a store read each, so only check them for the best candidates
  const shortlist: typeof passing = [];
  for (const p of passing) {
    if (shortlist.length >= SHORTLIST) break;
    if ((await winsOn(p.m.id, req.date)) >= p.m.rules.capPerNight) { declined.push(`${p.m.name}: already has ${p.m.rules.capPerNight} groups that night`); continue; }
    shortlist.push(p);
  }

  // 2) Real open tables on Bilt, a few at a time, until we have enough places to compete
  const [from, to] = req.occasion === "lunch" || req.occasion === "brunch" ? ["11:00", "15:00"] : req.occasion === "drinks" ? ["20:00", "23:00"] : ["17:00", "22:00"];
  const found: any[] = [];
  let checked = 0;
  for (let i = 0; i < shortlist.length && found.length < MAX_OFFERS; i += AT_ONCE) {
    const batch = shortlist.slice(i, i + AT_ONCE);
    checked += batch.length;
    const res = await Promise.all(batch.map(async ({ m, f, score }) => {
      try {
        const slot = bestSlot(await getSlots(m.id, req.date, req.party, from, to), req.preferredTime);
        if (!slot) { declined.push(`${m.name}: no open tables`); return null; }
        return {
          merchant: m, slot, discountPct: m.rules.discountPct, perk: m.rules.perk, pointsMultiplier: m.rules.pointsMultiplier,
          startDiscount: m.rules.discountPct, startPoints: m.rules.pointsMultiplier, score,
          ...(f ? { fit: { good: f.good, warn: f.warn } } : {}),
        };
      } catch (e: any) {
        console.error(`[offer] ${m.name} failed: ${e.message}`);
        declined.push(`${m.name}: error ${e.message}`);
        return null;
      }
    }));
    found.push(...res.filter(Boolean));
  }
  const offers = found.sort((a, b) => b.score - a.score).slice(0, MAX_OFFERS)
    .map(({ score, ...o }, i) => ({ ...o, n: i + 1 }) as Offer);
  return { offers, declined, funnel: { total: all.length, fit: passing.length, checked, open: found.length } };
}

export function offerText(o: Offer, party: number, pitch?: string | null, askToBook = true) {
  return [
    `#${o.n}  ${o.merchant.name}`,
    `${o.merchant.short} · ${o.slot.time} · table for ${party}`,
    ...(pitch ? [`"${pitch}"`] : []),
    "",
    `${o.discountPct}% off + ${o.perk}`,
    `${o.pointsMultiplier}x Bilt points`,
    ...(mainPrice(o) ? [`Mains about $${mainPrice(o)} after the discount`] : []),
    ...(o.fit?.good.length ? [`✓ ${o.fit.good.join(", ")}`] : []),
    ...(o.fit?.warn.length ? [`! ${o.fit.warn.join(", ")}`] : []),
    ...(askToBook ? ["", `Reply ${o.n} to book`] : []),
  ].join("\n");
}
