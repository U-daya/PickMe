// The group chat brain: preferences -> plan request -> competing offers -> automatic auction -> vote -> book
// -> day-of follow-through (reminder, headcount, running late, rating).
import { parsePlan, type PlanRequest } from "./parse.js";
import { collectOffers, offerText, type Offer } from "./offers.js";
import { book, cancel } from "./bilt/dining.js";
import { reply, replyWithImage, type Inbound } from "./chat/sendblue.js";
import { getJSON, setJSON, k } from "./store.js";
import { bumpStat } from "./merchants.js";
import { logEvent } from "./events.js";
import { recordWin, removeWin } from "./caps.js";
import { pitchLine } from "./voice.js";
import { decide, dealValue, isSlow } from "./negotiate.js";
import { parsePref, savePref, getPrefs, clearPrefs, combine, summary, type Combined } from "./prefs.js";
import { setLive, patchLive, toBid } from "./live.js";
import { addBooking, latestFor, updateBooking } from "./bookings.js";
import { recap, parseLate, parseHeadcount, markLate, changeParty, rate } from "./followups.js";
import { findGroupClasses, classText, bookOneSeat, type FitClass } from "./fitness.js";
import { classOffers } from "./studios.js";
import { saveCard } from "./card.js";

const LIVE = () => process.env.BOOKING_MODE === "live"; // default is dry run: never books by accident
type Session = {
  kind?: "dining" | "fitness"; req: PlanRequest; offers: Offer[]; classes?: FitClass[]; prefs?: Combined;
  booked?: boolean; createdAt: string; winner?: number; reservationId?: string; bookingId?: string;
  votes?: Record<string, number>; voters?: number; round?: number; raises?: number; liveId?: string;
  awaitingGo?: boolean; // places are lined up; bidding starts when someone says yes
};
const MAX_ROUNDS = 3; // agents keep bidding until nobody raises, at most this many rounds
const SESSION_TTL_MS = 3 * 60 * 60 * 1000; // offers expire after 3 hours

const HELP = [
  "Hi, I'm PickMe. Ask for plans and places nearby compete for your group.",
  'Try: "dinner tuesday, 6 of us", "drinks friday for 4" or "spin saturday, 3 of us".',
  'Tell me once what you like: "pickme I\'m vegetarian, no sushi, under $50". "pickme prefs" shows the group\'s list.',
  "The restaurants see each other's offers and keep bidding with discounts and Bilt points until nobody goes higher.",
  'Everyone replies with a number. Majority wins and I book it. "book 2" books right away, "cancel" cancels.',
  'After booking: "running late", "we\'re 5", or "where are we going".',
].join("\n");

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const groupKey = (m: Inbound) => k(m.groupId ?? m.from);
const sessionKey = (m: Inbound) => `session_${groupKey(m)}`;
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

const dealLine = (o: Pick<Offer, "discountPct" | "perk" | "pointsMultiplier">) => `${o.discountPct}% off + ${o.perk}, ${o.pointsMultiplier}x Bilt points`;

function bookedText(o: Offer, req: PlanRequest, demo: boolean) {
  return `${demo ? "Booked (demo mode)" : "Booked"}: ${o.merchant.name}, ${req.dayName} ${o.slot.time}, ${req.party} people.\n` +
    `${o.discountPct}% off + ${o.perk}. ${o.pointsMultiplier}x Bilt points.\n` +
    `I'll remind you on the day. Text "running late" or "we're 5" anytime.`;
}

const todayNY = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());

export async function handle(msg: Inbound) {
  if (await seenBefore(msg)) return;
  const text = msg.text.trim().toLowerCase();
  if (/^(pickme\s+)?(help|\?|how does this work)\??$/.test(text) || text === "pickme") return reply(msg, HELP);
  const gk = groupKey(msg);

  // Preferences: "pickme prefs", "pickme clear prefs", "pickme I'm vegetarian, no sushi"
  if (/^@?pickme\s+(prefs|preferences|what do we like)\??$/.test(text)) return reply(msg, summary(combine(await getPrefs(gk))));
  if (/^@?pickme\s+(clear|reset|forget)\s+(prefs|preferences)$/.test(text)) { await clearPrefs(gk); return reply(msg, "Cleared the group's preferences."); }
  const isNewPlan = !!parsePlan(msg.text);
  const pref = !isNewPlan ? parsePref(msg.text) : null;
  if (pref) {
    const all = await savePref(gk, msg.from, pref);
    const said = [...pref.diet, ...pref.avoid.map((a) => `no ${a}`), ...pref.like.map((l) => `likes ${l}`), ...(pref.budget ? [`about $${pref.budget} a main`] : [])].join(", ");
    await logEvent({ type: "info", text: `A group shared preferences: ${said}` });
    return reply(msg, `Noted: ${said}. Restaurants will shape their offers around everyone's preferences (${Object.keys(all).length} so far).`);
  }

  const session = await getSession(msg);

  // Day-of follow-through on the group's latest booking
  const b = !isNewPlan ? await latestFor(sessionKey(msg)) : null;
  if (b) {
    const upcoming = b.date >= todayNY();
    if (b.ratingAskedAt && !b.rating && /^[1-5](\/5)?[!.]*$/.test(text)) return reply(msg, await rate(b, parseInt(text, 10)));
    if (/\b(where are we going|where('?s| is) (dinner|the reservation|it)|what('?s| is) the plan|recap|address)\??$/.test(text)) return reply(msg, recap(b));
    if (upcoming) {
      const late = parseLate(text);
      if (late !== undefined) return reply(msg, await markLate(b, late));
      const party = parseHeadcount(text, b.party);
      if (party && party !== b.party) return reply(msg, await changeParty(b, party));
    }
  }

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
    if (session.bookingId) await updateBooking(session.bookingId, (x) => { x.cancelled = true; });
    session.booked = false; session.reservationId = undefined; session.winner = undefined; session.votes = {}; session.bookingId = undefined;
    await saveSession(msg, session);
    await logEvent({ type: "info", merchantId: o?.merchant.id, text: `Group cancelled ${o?.merchant.name ?? "their booking"}` });
    return reply(msg, `Cancelled${o ? ` ${o.merchant.name}` : ""}. Reply with another number to pick a different offer.`);
  }

  // 0b) Places are lined up: a yes starts the bidding, a no drops it
  if (session?.awaitingGo && !isNewPlan) {
    if (/^(yes|yess+|y|yeah|yea|yep|yup|sure|ok|okay|go|go ahead|do it|let'?s go|lets do it|bet|send it|👍)[!. ]*$/.test(text)) {
      session.awaitingGo = false; await saveSession(msg, session);
      return startBidding(msg, session);
    }
    if (/^(no|nah|nope|cancel|stop|never ?mind)[!. ]*$/.test(text)) {
      session.awaitingGo = false; session.offers = []; await saveSession(msg, session);
      if (session.liveId) await patchLive(session.liveId, (s) => { s.status = "idle"; s.endedAt = new Date().toISOString(); });
      return reply(msg, "No problem. Text me when you have a plan.");
    }
  }

  // 1) Someone picked an offer (or a class)
  const count = session?.kind === "fitness" ? session.classes?.length ?? 0 : session?.offers.length ?? 0;
  const pick = session && !session.booked && !isNewPlan ? pickNumber(msg.text, count) : null;
  if (session && pick) {
    // Group vote: each friend's latest number counts once. "book 2" skips the vote.
    const forceBook = /\b(book|lock|go with|confirm)\b/.test(text);
    session.votes = { ...(session.votes ?? {}), [msg.from]: pick };
    const tally = (n: number) => Object.values(session.votes!).filter((v) => v === n).length;
    const needed = Math.floor((session.voters ?? 1) / 2) + 1; // true majority
    if (session.liveId) await patchLive(session.liveId, (s) => { s.votes = { ...session.votes }; s.needed = needed; });
    if (!forceBook && tally(pick) < needed) {
      await saveSession(msg, session);
      const names = session.kind === "fitness"
        ? session.classes!.map((c) => ({ n: c.n, name: c.name }))
        : session.offers.map((x) => ({ n: x.n, name: x.merchant.name }));
      const chosen = names.find((x) => x.n === pick)!;
      const board = names.map((x) => `#${x.n} ${x.name}: ${tally(x.n)}`).join(", ");
      return reply(msg, `Vote for ${chosen.name} counted (${tally(pick)} of ${needed} needed).\n${board}`);
    }
    if (session.kind === "fitness") return bookClass(msg, session, pick);
    return bookOffer(msg, session, pick);
  }

  // 2) A new plan request
  const req = parsePlan(msg.text);
  if (!req) return; // stay quiet on normal chatter
  if (req.kind === "fitness") return planWorkout(msg, req);

  const prefs = combine(await getPrefs(gk));
  await logEvent({ type: "request", text: `Group asked: "${msg.text}" (${req.dayName} ${req.date}, ${req.party} people${prefs.people ? `; ${summary(prefs).replace(/^Your group's preferences /, "")}` : ""})` });
  const liveId = Math.random().toString(36).slice(2, 10);
  await setLive({ id: liveId, ask: msg.text, dayName: req.dayName, party: req.party, occasion: req.occasion, status: "collecting", round: 0, bids: [], raises: 0, startedAt: new Date().toISOString() });
  const what = req.occasion === "drinks" ? "drinks spot" : `${req.occasion} deal`;
  await reply(msg, `On it. Asking places nearby for a ${req.dayName} ${req.query ? req.query + " " : ""}${what} for ${req.party}${prefs.people ? `, matched to your group's preferences` : ""}...`);
  const { offers, declined, funnel } = await collectOffers(req, prefs);
  console.log(`[offers] ${offers.length} offers. Funnel ${JSON.stringify(funnel)}. Declined: ${declined.slice(0, 20).join("; ") || "none"}`);
  await logEvent({ type: "info", text: `Checked ${funnel.total} places: ${funnel.fit} fit the group, ${funnel.open} had tables, top ${offers.length} compete` });
  if (!offers.length) {
    await patchLive(liveId, (s) => { s.status = "idle"; s.endedAt = new Date().toISOString(); });
    return reply(msg, `No restaurant wanted ${req.dayName} for ${req.party}. Try another night?`);
  }

  const bot = (process.env.SENDBLUE_FROM_NUMBER ?? "").replace(/\D/g, "");
  const voters = msg.groupId ? msg.participants.filter((p) => p.replace(/\D/g, "") !== bot).length || 1 : 1;
  await saveSession(msg, { kind: "dining", req, offers, prefs, createdAt: new Date().toISOString(), votes: {}, voters, liveId, raises: 0, awaitingGo: true });
  await patchLive(liveId, (s) => { s.status = "collecting"; });
  const names = offers.map((o) => o.merchant.name).join(", ");
  const head = funnel.total > offers.length
    ? `Checked ${funnel.total} places. ${funnel.fit} fit your group, ${funnel.open} have tables ${req.dayName}.`
    : `${offers.length} ${offers.length === 1 ? "place has" : "places have"} tables ${req.dayName}.`;
  return reply(msg, `${head}\nLined up: ${names}.\nWant them to bid for you? Reply yes.`);
}

// After the group says yes: opening offers arrive one by one, then the places outbid each other
async function startBidding(msg: Inbound, session: Session) {
  const { req, offers, prefs, liveId } = session;
  if (!liveId) return;
  const willAuction = offers.length > 1 && process.env.AUTO_BID !== "off";
  await logEvent({ type: "info", text: `Group said yes. ${offers.length} places send their offers` });
  const pitches = await Promise.all(offers.map((o) => pitchLine(o, req.party, req.dayName, prefs))); // written in parallel
  for (const [i, o] of offers.entries()) {
    await sleep(2500); // offers arrive one by one, like bids
    const card = await saveCard({ kind: "offer", n: o.n, name: o.merchant.name, short: o.merchant.short, time: o.slot.time, party: req.party, dayName: req.dayName, discount: o.discountPct, perk: o.perk, points: o.pointsMultiplier, good: o.fit?.good, pitch: pitches[i] }).catch(() => null);
    await replyWithImage(msg, offerText(o, req.party, pitches[i], !willAuction), card);
    await bumpStat(o.merchant.id, "offers");
    await logEvent({ type: "offer", merchantId: o.merchant.id, text: `${o.merchant.name} offered ${o.slot.time}, ${dealLine(o)}` });
    await patchLive(liveId, (s) => { s.bids.push({ ...toBid(o), slow: isSlow(o, req) }); s.status = willAuction ? "collecting" : "voting"; });
  }

  // The restaurants see each other's offers and bid until nobody goes higher
  if (willAuction) await auction(msg);
}

// The auction: each round, agents go from weakest offer to strongest, each seeing the latest rival offers.
// It ends when a full round has no raises, or after MAX_ROUNDS. Only raises are posted in the group;
// holds, passes and every agent's reasoning go to the dashboard feed and the live auction view.
async function auction(msg: Inbound) {
  const session = await getSession(msg);
  if (!session) return;
  const started = Date.now();
  await sleep(1500);
  await reply(msg, "The restaurants can see each other's offers now...");
  await logEvent({ type: "info", text: "Restaurants see each other's offers and start bidding" });
  if (session.liveId) await patchLive(session.liveId, (s) => { s.status = "bidding"; s.round = 1; });

  let raises = 0;
  for (let round = 1; round <= MAX_ROUNDS; round++) {
    let raised = false;
    if (session.liveId) await patchLive(session.liveId, (s) => { s.round = round; });
    for (const o of [...session.offers].sort((a, b) => dealValue(a) - dealValue(b))) {
      const rivals = session.offers.filter((x) => x.n !== o.n);
      const d = await decide(o, rivals, session.req, session.prefs);
      if (d.action === "raise") {
        o.discountPct = d.discount.to; o.pointsMultiplier = d.points.to;
        raised = true; raises++;
        const was = [d.discount.to !== d.discount.from && `${d.discount.from}%`, d.points.to !== d.points.from && `${d.points.from}x points`].filter(Boolean).join(", ");
        await reply(msg, `#${o.n} ${o.merchant.name} raised: ${dealLine(o)} (was ${was}).`);
        await logEvent({ type: "agent", merchantId: o.merchant.id, text: `${o.merchant.name}'s agent raised to ${o.discountPct}% and ${o.pointsMultiplier}x points (was ${was}): ${d.reason}` });
        await sleep(1200);
      } else {
        await logEvent({ type: "agent", merchantId: o.merchant.id, text: `${o.merchant.name}'s agent ${d.action === "hold" ? "held" : "passed"} at ${o.discountPct}% and ${o.pointsMultiplier}x points: ${d.reason}` });
      }
      if (session.liveId) await patchLive(session.liveId, (s) => {
        const i = s.bids.findIndex((x) => x.n === o.n);
        if (i >= 0) s.bids[i] = { ...toBid(o, d.action === "raise" ? "raised" : d.action === "hold" ? "held" : "passed", d.reason), slow: isSlow(o, session.req) };
        s.raises = raises;
      });
    }
    session.round = round;
    if (!raised) break;
  }

  session.votes = {}; // offers changed, so votes start over
  session.raises = raises;
  await saveSession(msg, session);
  const secs = Math.round((Date.now() - started) / 1000);
  const stat = `${session.offers.length} restaurants, ${raises} ${raises === 1 ? "raise" : "raises"}, ${secs} seconds`;
  if (session.liveId) await patchLive(session.liveId, (s) => { s.status = "voting"; s.endedAt = new Date().toISOString(); });
  const ranked = [...session.offers].sort((a, b) => dealValue(b) - dealValue(a));
  const board = ranked.map((o) => `#${o.n} ${o.merchant.name}: ${o.discountPct}% off, ${o.pointsMultiplier}x points`).join("\n");
  const card = await saveCard({
    kind: "board", dayName: session.req.dayName, party: session.req.party, stat,
    rows: ranked.map((o) => ({ n: o.n, name: o.merchant.name, discount: o.discountPct, points: o.pointsMultiplier, perk: o.perk, raised: o.discountPct !== o.startDiscount || o.pointsMultiplier !== o.startPoints })),
  }).catch(() => null);
  return replyWithImage(msg, raises
    ? `Final offers (${stat}):\n${board}\nReply with a number to vote.`
    : `Nobody wanted to go higher (${stat}). Reply with a number to vote.`, card);
}

async function bookOffer(msg: Inbound, session: Session, pick: number) {
  const offer = session.offers.find((o) => o.n === pick)!;
  const { req } = session;
  session.booked = true;
  session.winner = pick;
  await saveSession(msg, session);

  const finish = async (how: "bilt" | "demo" | "resy", note: string) => {
    await logEvent({ type: "win", merchantId: offer.merchant.id, text: `${offer.merchant.name} won ${req.dayName} ${offer.slot.time} for ${req.party} (${note})` });
    await bumpStat(offer.merchant.id, "wins");
    await recordWin(offer.merchant.id, req.date);
    const bk = await addBooking({
      sessionKey: sessionKey(msg), groupId: msg.groupId, to: msg.groupId ? undefined : msg.from,
      merchantId: offer.merchant.id, merchantName: offer.merchant.name, address: offer.merchant.address,
      date: req.date, dayName: req.dayName, time: offer.slot.time, rawTime: offer.slot.rawTime, party: req.party, partyAtBooking: req.party,
      discountPct: offer.discountPct, pointsMultiplier: offer.pointsMultiplier, perk: offer.perk, slow: isSlow(offer, req),
      how, reservationId: session.reservationId, rivals: session.offers.filter((o) => o.n !== pick).map((o) => o.merchant.name),
      rounds: session.round ?? 0, raises: session.raises ?? 0,
    });
    session.bookingId = bk.id;
    await saveSession(msg, session);
    if (session.liveId) await patchLive(session.liveId, (s) => { s.status = "booked"; s.winner = pick; });
  };

  if (!offer.slot.bookableInApp) {
    await finish("resy", "Resy link sent");
    return reply(msg, `${offer.merchant.name} books through Resy. Tap to lock ${offer.slot.time} for ${req.party}:\n${offer.slot.bookingUrl}`);
  }
  const bookedCard = (demo: boolean) => saveCard({ kind: "booked", name: offer.merchant.name, time: offer.slot.time, dayName: req.dayName, party: req.party, discount: offer.discountPct, perk: offer.perk, points: offer.pointsMultiplier, address: offer.merchant.address, demo }).catch(() => null);
  if (!LIVE()) {
    await finish("demo", "demo booking");
    return replyWithImage(msg, bookedText(offer, req, true), await bookedCard(true));
  }
  try {
    const res = await book(offer.merchant.id, offer.slot, req.party, `PickMe group deal: ${offer.discountPct}% off + ${offer.perk}, ${offer.pointsMultiplier}x Bilt points`);
    console.log("[book]", JSON.stringify(res).slice(0, 500));
    if (res?.success === false) throw new Error(res?.message ?? "booking failed");
    session.reservationId = JSON.stringify(res).match(/"reservation_id"\s*:\s*"([^"]+)"/)?.[1];
    await finish("bilt", "booked through Bilt");
    return replyWithImage(msg, bookedText(offer, req, false), await bookedCard(false));
  } catch (e: any) {
    session.booked = false;
    await saveSession(msg, session);
    console.error("[book] failed:", e.message);
    return reply(msg, `Couldn't book ${offer.merchant.name} right now. Try another number, or tap: ${offer.slot.bookingUrl ?? ""}`);
  }
}

// ---- Group workouts ----
async function planWorkout(msg: Inbound, req: PlanRequest) {
  await logEvent({ type: "request", text: `Group asked: "${msg.text}" (${req.query}, ${req.dayName} ${req.date}, ${req.party} people)` });
  await reply(msg, `On it. Asking studios nearby for a ${req.dayName} ${req.query} class with room for all ${req.party} of you...`);
  let classes: FitClass[] = [];
  try { classes = await findGroupClasses(req, `${req.query} class`); } catch (e: any) { console.error("[fitness]", e.message); }
  if (!classes.length) return reply(msg, `Couldn't find a ${req.query} class on ${req.dayName} with ${req.party} open spots. Try another day or time?`);
  const bot = (process.env.SENDBLUE_FROM_NUMBER ?? "").replace(/\D/g, "");
  const voters = msg.groupId ? msg.participants.filter((p) => p.replace(/\D/g, "") !== bot).length || 1 : 1;
  // Each studio's agent makes an opening offer (points + its perk), then they bid like restaurants
  const offers = await classOffers(classes);
  const prefs = combine(await getPrefs(groupKey(msg)));
  const liveId = Math.random().toString(36).slice(2, 10);
  await setLive({ id: liveId, ask: msg.text, dayName: req.dayName, party: req.party, occasion: "workout", status: "collecting", round: 0, bids: [], raises: 0, startedAt: new Date().toISOString() });
  await saveSession(msg, { kind: "fitness", req, offers, classes, prefs, createdAt: new Date().toISOString(), votes: {}, voters, liveId, raises: 0 });
  const willAuction = offers.length > 1 && process.env.AUTO_BID !== "off";
  for (const c of classes) {
    const o = offers.find((x) => x.n === c.n)!;
    await sleep(1200);
    await reply(msg, classText(c, req.party, { perk: o.perk, points: o.pointsMultiplier }));
    await logEvent({ type: "offer", text: `${c.studio} offered ${c.name} at ${c.time}: ${o.pointsMultiplier}x Bilt points + ${o.perk}` });
    await patchLive(liveId, (s) => { s.bids.push({ ...toBid(o), slow: isSlow(o, req) }); });
  }
  if (!willAuction) { await patchLive(liveId, (s) => { s.status = "voting"; }); return reply(msg, "Reply with a number to vote."); }
  return studioAuction(msg);
}

// Studios see each other's offers and raise their Bilt points, round by round, within their owners' limits
async function studioAuction(msg: Inbound) {
  const session = await getSession(msg);
  if (!session) return;
  const started = Date.now();
  await sleep(1200);
  await reply(msg, "The studios can see each other's offers now...");
  await logEvent({ type: "info", text: "Studios see each other's offers and start bidding" });
  if (session.liveId) await patchLive(session.liveId, (s) => { s.status = "bidding"; s.round = 1; });
  let raises = 0;
  for (let round = 1; round <= MAX_ROUNDS; round++) {
    let raised = false;
    if (session.liveId) await patchLive(session.liveId, (s) => { s.round = round; });
    for (const o of [...session.offers].sort((a, b) => dealValue(a) - dealValue(b))) {
      const d = await decide(o, session.offers.filter((x) => x.n !== o.n), session.req, session.prefs);
      if (d.action === "raise" && d.points.to > d.points.from) {
        o.pointsMultiplier = d.points.to; raised = true; raises++;
        await reply(msg, `#${o.n} ${o.merchant.name} raised: ${o.pointsMultiplier}x Bilt points + ${o.perk} (was ${d.points.from}x).`);
        await logEvent({ type: "agent", text: `${o.merchant.name}'s agent raised to ${o.pointsMultiplier}x points (was ${d.points.from}x): ${d.reason}` });
        await sleep(1000);
      } else {
        await logEvent({ type: "agent", text: `${o.merchant.name}'s agent ${d.action === "pass" ? "passed" : "held"} at ${o.pointsMultiplier}x points: ${d.reason}` });
      }
      if (session.liveId) await patchLive(session.liveId, (s) => {
        const i = s.bids.findIndex((x) => x.n === o.n);
        if (i >= 0) s.bids[i] = { ...toBid(o, d.action === "raise" && d.points.to > d.points.from ? "raised" : d.action === "pass" ? "passed" : "held", d.reason), slow: isSlow(o, session.req) };
        s.raises = raises;
      });
    }
    session.round = round;
    if (!raised) break;
  }
  session.votes = {}; session.raises = raises;
  await saveSession(msg, session);
  const secs = Math.round((Date.now() - started) / 1000);
  if (session.liveId) await patchLive(session.liveId, (s) => { s.status = "voting"; s.endedAt = new Date().toISOString(); });
  const board = [...session.offers].sort((a, b) => b.pointsMultiplier - a.pointsMultiplier)
    .map((o) => { const c = session.classes!.find((x) => x.n === o.n)!; return `#${o.n} ${c.name} at ${o.merchant.name}: ${o.pointsMultiplier}x points + ${o.perk}`; }).join("\n");
  return reply(msg, raises
    ? `Final offers (${session.offers.length} studios, ${raises} ${raises === 1 ? "raise" : "raises"}, ${secs} seconds):\n${board}\nReply with a number to vote.`
    : "No studio wanted to go higher. Reply with a number to vote.");
}

async function bookClass(msg: Inbound, session: Session, pick: number) {
  const c = session.classes!.find((x) => x.n === pick)!;
  session.booked = true; session.winner = pick;
  await saveSession(msg, session);
  const won = session.offers.find((o) => o.n === pick);
  await logEvent({ type: "win", text: `${c.studio} won ${session.req.dayName} ${c.time} for ${session.req.party}${won ? ` (${won.pointsMultiplier}x points + ${won.perk})` : ""}` });
  if (session.liveId) await patchLive(session.liveId, (s) => { s.status = "booked"; s.winner = pick; });
  const others = `Everyone else: book your own seat in the Bilt app (search ${c.studio}, ${session.req.dayName} ${c.time}). Bilt books one seat per member for now.`;
  const perkLine = won ? `\n${won.pointsMultiplier}x Bilt points + ${won.perk}.` : "";
  if (!LIVE()) return reply(msg, `Picked (demo mode): ${c.name} at ${c.studio}, ${session.req.dayName} ${c.time}.${perkLine}\n${others}`);
  try {
    const res = await bookOneSeat(c);
    if (res?.success === false) throw new Error(res?.message ?? "booking failed");
    return reply(msg, `Booked the organizer's seat: ${c.name} at ${c.studio}, ${session.req.dayName} ${c.time}, paid with Bilt points.\n${others}`);
  } catch (e: any) {
    session.booked = false; await saveSession(msg, session);
    return reply(msg, `Couldn't book ${c.name} automatically (${e.message}). Book it in the Bilt app.`);
  }
}
