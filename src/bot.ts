// The group chat brain: plan request -> competing offers -> pick -> book.
import { parsePlan, type PlanRequest } from "./parse.js";
import { collectOffers, offerText, type Offer } from "./offers.js";
import { book, cancel } from "./bilt/dining.js";
import { reply, type Inbound } from "./chat/sendblue.js";
import { getJSON, setJSON, k } from "./store.js";
import { bumpStat } from "./merchants.js";
import { logEvent } from "./events.js";
import { recordWin, removeWin } from "./caps.js";
import { pitchLine } from "./voice.js";

const LIVE = () => process.env.BOOKING_MODE === "live"; // default is dry run: never books by accident
type Session = { req: PlanRequest; offers: Offer[]; booked?: boolean; createdAt: string; winner?: number; reservationId?: string; votes?: Record<string, number>; voters?: number };
const SESSION_TTL_MS = 3 * 60 * 60 * 1000; // offers expire after 3 hours

const HELP = [
  "Hi, I'm PickMe. Ask for plans and Meatpacking restaurants compete for your group.",
  'Try: "dinner tuesday, 6 of us" or "dinner tmrw at 8 for 4".',
  "Everyone replies with the number they want. Majority wins and I book it. \"book 2\" books right away, \"cancel\" cancels.",
].join("\n");

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const sessionKey = (m: Inbound) => `session_${k(m.groupId ?? m.from)}`;
async function getSession(m: Inbound): Promise<Session | null> {
  const s = await getJSON<Session | null>(sessionKey(m), null);
  if (!s) return null;
  if (Date.now() - Date.parse(s.createdAt) > SESSION_TTL_MS && !s.booked) return null;
  return s;
}

// Sendblue can deliver the same message twice; remember the last few handles.
async function seenBefore(m: Inbound): Promise<boolean> {
  if (!m.handle) return false;
  const seen = await getJSON<string[]>("seen_handles", []);
  if (seen.includes(m.handle)) return true;
  await setJSON("seen_handles", [m.handle, ...seen].slice(0, 200));
  return false;
}
const saveSession = (m: Inbound, s: Session) => setJSON(sessionKey(m), s);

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

function bookedText(o: Offer, req: PlanRequest, demo: boolean) {
  return `${demo ? "Booked (demo mode)" : "Booked"}: ${o.merchant.name}, ${req.dayName} ${o.slot.time}, ${req.party} people.\n` +
    `${o.discountPct}% off + ${o.perk}. ${o.pointsMultiplier}x Bilt points.`;
}

export async function handle(msg: Inbound) {
  if (await seenBefore(msg)) return;
  const text = msg.text.trim().toLowerCase();
  if (/^(pickme\s+)?(help|\?|how does this work)\??$/.test(text) || text === "pickme") return reply(msg, HELP);

  const session = await getSession(msg);
  const isNewPlan = !!parsePlan(msg.text);

  // 0) Cancel the group's booking
  if (session?.booked && /\b(cancel|nevermind|never mind)\b/.test(text) && !isNewPlan) {
    const o = session.offers.find((x) => x.n === session.winner);
    if (session.reservationId) {
      try {
        const res = await cancel(session.reservationId);
        if (res?.success === false) throw new Error(res?.message ?? "cancel failed");
      } catch (e: any) {
        return reply(msg, `Couldn't cancel automatically (${e.message}). Cancel it in the Bilt app.`);
      }
    }
    if (o) await removeWin(o.merchant.id, session.req.date); // the restaurant gets its slot back
    session.booked = false; session.reservationId = undefined; session.winner = undefined; session.votes = {};
    await saveSession(msg, session);
    await logEvent({ type: "info", merchantId: o?.merchant.id, text: `Group cancelled ${o?.merchant.name ?? "their booking"}` });
    return reply(msg, `Cancelled${o ? ` ${o.merchant.name}` : ""}. Reply with another number to pick a different offer.`);
  }

  // 1) Someone picked an offer
  const pick = session && !session.booked && !isNewPlan ? pickNumber(msg.text, session.offers.length) : null;
  if (session && pick) {
    // Group vote: each friend's latest number counts once. "book 2" skips the vote.
    const forceBook = /\b(book|lock|go with|confirm)\b/.test(text);
    session.votes = { ...(session.votes ?? {}), [msg.from]: pick };
    const tally = (n: number) => Object.values(session.votes!).filter((v) => v === n).length;
    const needed = Math.floor((session.voters ?? 1) / 2) + 1; // true majority
    if (!forceBook && tally(pick) < needed) {
      await saveSession(msg, session);
      const o = session.offers.find((x) => x.n === pick)!;
      const board = session.offers.map((x) => `#${x.n} ${x.merchant.name}: ${tally(x.n)}`).join(", ");
      return reply(msg, `Vote for ${o.merchant.name} counted (${tally(pick)} of ${needed} needed).\n${board}`);
    }

    const offer = session.offers.find((o) => o.n === pick)!;
    const { req } = session;
    session.booked = true;
    session.winner = pick;
    await saveSession(msg, session);

    if (!offer.slot.bookableInApp) {
      await logEvent({ type: "win", merchantId: offer.merchant.id, text: `${offer.merchant.name} won ${req.dayName} for ${req.party} (Resy link sent)` });
      await bumpStat(offer.merchant.id, "wins");
      await recordWin(offer.merchant.id, req.date);
      return reply(msg, `${offer.merchant.name} books through Resy. Tap to lock ${offer.slot.time} for ${req.party}:\n${offer.slot.bookingUrl}`);
    }
    if (!LIVE()) {
      await logEvent({ type: "win", merchantId: offer.merchant.id, text: `${offer.merchant.name} won ${req.dayName} ${offer.slot.time} for ${req.party} (demo booking)` });
      await bumpStat(offer.merchant.id, "wins");
      await recordWin(offer.merchant.id, req.date);
      return reply(msg, bookedText(offer, req, true));
    }
    try {
      const res = await book(offer.merchant.id, offer.slot, req.party, `PickMe group deal: ${offer.discountPct}% off + ${offer.perk}`);
      console.log("[book]", JSON.stringify(res).slice(0, 500));
      if (res?.success === false) throw new Error(res?.message ?? "booking failed");
      session.reservationId = JSON.stringify(res).match(/"reservation_id"\s*:\s*"([^"]+)"/)?.[1];
      await saveSession(msg, session);
      await logEvent({ type: "win", merchantId: offer.merchant.id, text: `${offer.merchant.name} won ${req.dayName} ${offer.slot.time} for ${req.party} (booked through Bilt)` });
      await bumpStat(offer.merchant.id, "wins");
      await recordWin(offer.merchant.id, req.date);
      return reply(msg, bookedText(offer, req, false));
    } catch (e: any) {
      session.booked = false;
      await saveSession(msg, session);
      console.error("[book] failed:", e.message);
      return reply(msg, `Couldn't book ${offer.merchant.name} right now. Try another number, or tap: ${offer.slot.bookingUrl ?? ""}`);
    }
  }

  // 2) A new plan request
  const req = parsePlan(msg.text);
  if (!req) return; // stay quiet on normal chatter
  if (req.kind === "fitness") return reply(msg, "Fitness deals are coming soon. Try dinner for now!");

  await logEvent({ type: "request", text: `Group asked: "${msg.text}" (${req.dayName} ${req.date}, ${req.party} people)` });
  await reply(msg, `On it. Asking Meatpacking restaurants for a ${req.dayName} deal for ${req.party}...`);
  const { offers, declined } = await collectOffers(req);
  console.log(`[offers] ${offers.length} offers. Declined: ${declined.join("; ") || "none"}`);
  if (!offers.length) return reply(msg, `No restaurant wanted ${req.dayName} for ${req.party}. Try another night?`);

  const bot = (process.env.SENDBLUE_FROM_NUMBER ?? "").replace(/\D/g, "");
  const voters = msg.groupId ? msg.participants.filter((p) => p.replace(/\D/g, "") !== bot).length || 1 : 1;
  await saveSession(msg, { req, offers, createdAt: new Date().toISOString(), votes: {}, voters });
  const pitches = await Promise.all(offers.map((o) => pitchLine(o, req.party, req.dayName))); // written in parallel
  for (const [i, o] of offers.entries()) {
    await sleep(2500); // offers arrive one by one, like bids
    await reply(msg, offerText(o, req.party, pitches[i]));
    await bumpStat(o.merchant.id, "offers");
    await logEvent({ type: "offer", merchantId: o.merchant.id, text: `${o.merchant.name} offered ${o.slot.time}, ${o.discountPct}% off + ${o.perk}` });
  }
}
