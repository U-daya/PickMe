// The group chat brain: plan request -> competing offers -> pick -> book.
import { parsePlan, type PlanRequest } from "./parse.js";
import { collectOffers, offerText, type Offer } from "./offers.js";
import { book } from "./bilt/dining.js";
import { reply, type Inbound } from "./chat/sendblue.js";

const LIVE = process.env.BOOKING_MODE === "live"; // default is dry run: never books by accident
const sessions = new Map<string, { req: PlanRequest; offers: Offer[]; booked?: boolean }>();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const key = (m: Inbound) => m.groupId ?? m.from;

function pickNumber(text: string, max: number): number | null {
  const t = text.trim().toLowerCase();
  // "2", "#2", "let's do 2", "option 2", "book 2", "2 please", tapback on "#2 ..."
  const m = t.match(/(?:liked|loved|emphasized)\s+[“"]#([1-9])/) ??
    t.match(/(?:^|[\s#])([1-9])(?=$|[\s!.?,])/) ??
    t.match(/\b(one|two|three)\b/);
  if (!m) return null;
  const n = ({ one: 1, two: 2, three: 3 } as Record<string, number>)[m[1]] ?? parseInt(m[1], 10);
  return n >= 1 && n <= max ? n : null;
}

export async function handle(msg: Inbound) {
  const k = key(msg);
  const session = sessions.get(k);

  // 1) Someone picked an offer
  const pick = session && !session.booked && !parsePlan(msg.text) ? pickNumber(msg.text, session.offers.length) : null;
  if (session && pick) {
    const offer = session.offers.find((o) => o.n === pick);
    if (!offer) return reply(msg, `No offer #${pick}. Reply 1 to ${session.offers.length}.`);
    session.booked = true;
    const { req } = session;
    if (!offer.slot.bookableInApp) {
      return reply(msg, `${offer.merchant.name} books through Resy. Tap to lock ${offer.slot.time} for ${req.party}:\n${offer.slot.bookingUrl}`);
    }
    if (!LIVE) {
      return reply(msg, `Booked (demo mode): ${offer.merchant.name}, ${req.dayName} ${offer.slot.time}, ${req.party} people.\n${offer.discountPct}% off + ${offer.perk}. ${offer.pointsMultiplier}x Bilt points.`);
    }
    try {
      const res = await book(offer.merchant.id, offer.slot, req.party, `Group deal: ${offer.discountPct}% off + ${offer.perk}`);
      console.log("[book]", JSON.stringify(res).slice(0, 500));
      if (res?.success === false) throw new Error(res?.message ?? "booking failed");
      return reply(msg, `Booked: ${offer.merchant.name}, ${req.dayName} ${offer.slot.time}, ${req.party} people.\n${offer.discountPct}% off + ${offer.perk}. ${offer.pointsMultiplier}x Bilt points.`);
    } catch (e: any) {
      session.booked = false;
      console.error("[book] failed:", e.message);
      return reply(msg, `Couldn't book ${offer.merchant.name} right now. Try another number, or tap: ${offer.slot.bookingUrl ?? ""}`);
    }
  }

  // 2) A new plan request
  const req = parsePlan(msg.text);
  if (!req) return; // stay quiet on normal chatter
  if (req.kind === "fitness") return reply(msg, "Fitness deals are coming soon. Try dinner for now!");

  await reply(msg, `On it. Asking Meatpacking restaurants for a ${req.dayName} deal for ${req.party}...`);
  const { offers, declined } = await collectOffers(req);
  console.log(`[offers] ${offers.length} offers. Declined: ${declined.join("; ") || "none"}`);
  if (!offers.length) return reply(msg, `No restaurant wanted ${req.dayName} for ${req.party}. Try another night?`);

  sessions.set(k, { req, offers });
  for (const o of offers) {
    await sleep(2500); // offers arrive one by one, like bids
    await reply(msg, offerText(o, req.party));
  }
}
