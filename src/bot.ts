// The group chat brain: preferences -> plan request -> competing offers -> automatic auction -> vote -> book
// -> day-of follow-through (reminder, headcount, running late, rating).
import { parsePlan, partyFrom, changesIn, AREAS, type PlanRequest } from "./parse.js";
import { understandPlan, readReply } from "./understand.js";
import { rankPlaces, areaChoices, checkTables, offerText, type Offer } from "./offers.js";
import { book, cancel } from "./bilt/dining.js";
import { reply, replyWithImage, showTyping, type Inbound } from "./chat/sendblue.js";
import { getJSON, setJSON, k } from "./store.js";
import { bumpStat } from "./merchants.js";
import { logEvent } from "./events.js";
import { recordLosses } from "./losses.js";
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
import { startPair, unpair, mirrorIn, pairedChat } from "./mirror.js";

const LIVE = () => process.env.BOOKING_MODE === "live"; // default is dry run: never books by accident
type Session = {
  kind?: "dining" | "fitness"; req: PlanRequest; offers: Offer[]; classes?: FitClass[]; prefs?: Combined;
  booked?: boolean; createdAt: string; winner?: number; reservationId?: string; bookingId?: string;
  votes?: Record<string, number>; voters?: number; round?: number; raises?: number; liveId?: string;
  awaitingGo?: boolean; // places are lined up; bidding starts when someone says yes
  awaitingArea?: string[]; // PickMe asked "Where?" with these neighborhoods (then Anywhere)
  awaitingParty?: boolean; // PickMe asked "How many of you?"
  awaitingRetry?: boolean; // nothing was open; PickMe asked for another time or day
  ask?: string; // the message that started the plan
};
const MAX_ROUNDS = 3; // agents keep bidding until nobody raises, at most this many rounds
const SESSION_TTL_MS = 3 * 60 * 60 * 1000; // offers expire after 3 hours

const HELP = [
  "Hi, I'm PickMe. Ask for plans and places nearby compete for your group.",
  'Tag me when you\'re ready: "@PickMe dinner tuesday, 6 of us", "@PickMe drinks friday for 4" or "@PickMe spin saturday, 3 of us".',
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
  if (partyFrom(t)) return null; // "3 of us" or "we're 3" is a group size, not a vote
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
  return [
    `You're in: ${o.merchant.name}`,
    `${req.dayName} ${o.slot.time} · table for ${req.party}`,
    `${o.discountPct}% off + ${o.perk}`,
    `${o.pointsMultiplier}x Bilt points`,
    ...(demo ? ["(demo mode, no real reservation)"] : []),
    "",
    `I'll text a reminder that day. Say "running late" or "we're 5" anytime.`,
  ].join("\n");
}

const clock = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`; };
const todayNY = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());

export async function handle(msg: Inbound): Promise<unknown> {
  if (await seenBefore(msg)) return;
  const text = msg.text.trim().toLowerCase();
  if (/^(pickme\s+)?(help|\?|how does this work)\??$/.test(text) || text === "pickme") return reply(msg, HELP);
  const gk = groupKey(msg);

  // Live mirror on the dashboard: "@PickMe pair" gives a code, "@PickMe unpair" stops it
  if (/^@?pick ?me[,:!]?\s+pair[!. ]*$/i.test(msg.text.trim())) return reply(msg, `Pairing code: ${await startPair(gk)}\n\nType it on the PickMe dashboard to show this chat there.\nText "@PickMe unpair" to stop.`);
  if (/^@?pick ?me[,:!]?\s+unpair[!. ]*$/i.test(msg.text.trim())) { await unpair(gk); return reply(msg, "Unpaired. This chat isn't shown anymore."); }
  if (!msg.raw?.again) await mirrorIn(gk, msg.from, msg.text, msg.raw?.friend ? undefined : { groupId: msg.groupId, participants: msg.participants });

  // Preferences: "pickme prefs", "pickme clear prefs", "pickme I'm vegetarian, no sushi"
  if (/^@?pickme\s+(prefs|preferences|what do we like)\??$/.test(text)) return reply(msg, summary(combine(await getPrefs(gk))));
  if (/^@?pickme\s+(clear|reset|forget)\s+(prefs|preferences)$/.test(text)) { await clearPrefs(gk); return reply(msg, "Cleared the group's preferences."); }
  // In a group, PickMe only starts a plan when someone tags it, so friends can talk it over first
  const named = /(^|[\s@])pick ?me\b/i.test(msg.text);
  const tagged = !msg.groupId || named;
  const planText = msg.text.replace(/@?\bpick ?me\b[,:!]?\s*/gi, " ").trim();
  const session = await getSession(msg);
  const open = !!session && !session.booked; // a plan is being made right now
  let plan = tagged ? parsePlan(planText) : null;
  // The rules read the message first; Gemini fills in what they missed ("me and 2 friends", "somewhere cozy friday")
  if (plan || (named && !open && planText.length > 2) || (!msg.groupId && !session && planText.length > 2)) plan = await understandPlan(planText, plan);
  // Asking again while a plan is open keeps the group size they already gave
  if (plan && !plan.partyKnown && open && session!.req.partyKnown !== false) { plan.party = session!.req.party; plan.partyKnown = true; }
  const isNewPlan = !!plan;
  const pref = !isNewPlan ? parsePref(msg.text) : null;
  if (pref) {
    const all = await savePref(gk, msg.from, pref);
    const said = [...pref.diet, ...pref.avoid.map((a) => `no ${a}`), ...pref.like.map((l) => `likes ${l}`), ...(pref.budget ? [`about $${pref.budget} a main`] : [])].join(", ");
    await logEvent({ type: "info", text: `A group shared preferences: ${said}` });
    return reply(msg, `Got it: ${said}.`);
  }

  // Day-of follow-through on the group's latest booking
  const b = !isNewPlan ? await latestFor(sessionKey(msg)) : null;
  if (b) {
    const upcoming = b.date >= todayNY();
    if (b.ratingAskedAt && !b.rating && /^[1-5](\/5)?[!.]*$/.test(text)) return reply(msg, await rate(b, parseInt(text, 10)));
    if (/\b(where are we going|where('?s| is) (dinner|the reservation|it)|what('?s| is) the plan|recap|address)\??$/.test(text)) return reply(msg, recap(b));
    if (upcoming) {
      const late = parseLate(text);
      if (late !== undefined) return reply(msg, await markLate(b, late));
      const party = open ? null : parseHeadcount(text, b.party);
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

  // 0a) PickMe asked "How many of you?"
  if (open && session!.awaitingParty && !isNewPlan) {
    let n = partyFrom(planText, true);
    if (!n && (named || planText.length < 40)) { const r = await readReply(msg.text, session!.req, "How many of you?"); if (r?.intent === "party") n = r.party!; }
    if (!n) return;
    const req = { ...session!.req, party: n, partyKnown: true };
    await logEvent({ type: "info", text: `Group said ${n} people` });
    return session!.kind === "fitness" ? planWorkout(msg, req, session!.ask) : planDining(msg, req, session!.ask);
  }

  // 0b) PickMe asked "Where?"
  if (session?.awaitingArea && !isNewPlan) {
    const t = text.replace(/@?\bpick ?me\b[,:!]?\s*/g, "").trim();
    const choices = session.awaitingArea;
    const num = partyFrom(t) ? undefined : t.match(/^#?([1-9])\b/)?.[1];
    let area: string | null | undefined;
    if (num && +num <= choices.length) area = choices[+num - 1];
    else if ((num && +num === choices.length + 1) || /\b(any|anywhere|wherever|idc|don'?t care|dont care|best|whatever|either)\b/.test(t)) area = null;
    else area = choices.find((c) => t.includes(c.toLowerCase())) ?? (Object.entries(AREAS).find(([k]) => new RegExp(`\\b${k}\\b`).test(t))?.[1]);
    if (area !== undefined) {
      const req = { ...session.req, ...(area ? { area } : { anywhere: true }) };
      session.awaitingArea = undefined; await saveSession(msg, session);
      await logEvent({ type: "info", text: `Group picked ${area ?? "anywhere (best rated)"}` });
      const ranked = await rankPlaces(req, session.prefs);
      return lineUp(msg, req, session.prefs ?? combine({}), session.liveId!, session.voters ?? 1, ranked, true, session.ask);
    }
  }
  const goText = text.replace(/@?\bpick ?me\b[,:!]?\s*/g, "").trim();
  if (session?.awaitingGo && !isNewPlan) {
    if (/^(yes|yess+|y|yeah|yea|yep|yup|sure|ok|okay|go|go ahead|do it|let'?s go|lets do it|bet|send it|👍)[!. ]*$/.test(goText)) {
      session.awaitingGo = false; await saveSession(msg, session);
      return session.kind === "fitness" ? startStudioBidding(msg, session) : startBidding(msg, session);
    }
    if (/^(no|nah|nope|cancel|stop|never ?mind)[!. ]*$/.test(goText)) {
      session.awaitingGo = false; session.offers = []; await saveSession(msg, session);
      if (session.liveId) await patchLive(session.liveId, (s) => { s.status = "idle"; s.endedAt = new Date().toISOString(); });
      return reply(msg, "Okay. Tag me when you're ready.");
    }
  }

  // 0c) The group changes the open plan: "3 of us" anytime, or "@PickMe friday instead" / "make it 8" when tagged
  if (open && !isNewPlan) {
    const n = partyFrom(planText);
    const ch = named || session!.awaitingRetry ? changesIn(planText, session!.req) : n ? { party: n, partyKnown: true } : {};
    if (Object.keys(ch).length) return replan(msg, session!, ch);
    if (session!.awaitingRetry && /^(no|nah|nope|never ?mind|forget it|stop)[!. ]*$/.test(goText)) { session!.awaitingRetry = false; await saveSession(msg, session!); return reply(msg, "Okay. Tag me when you're ready."); }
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
      return reply(msg, `+1 ${chosen.name} (${tally(pick)}/${needed})`);
    }
    if (session.kind === "fitness") return bookClass(msg, session, pick);
    return bookOffer(msg, session, pick);
  }

  // 2) A new plan request
  if (plan) return plan.kind === "fitness" ? planWorkout(msg, plan) : planDining(msg, plan);

  // 3) Someone tagged PickMe with something the rules couldn't read while a plan is open: ask Gemini what they meant
  if (open && (named || session!.awaitingRetry) && planText) {
    const s = session!;
    const count = s.kind === "fitness" ? s.classes?.length ?? 0 : s.offers.length;
    const asked = s.awaitingArea ? "Where? Pick a neighborhood" : s.awaitingGo ? "Reply yes and the places bid for you" : s.awaitingRetry ? "Nothing was open. Another time or day?" : count ? "Vote for a place by replying its number" : "Nothing yet";
    const opts = s.awaitingArea ? [...s.awaitingArea, "Anywhere"] : s.kind === "fitness" ? (s.classes ?? []).map((c) => c.name) : s.offers.map((o) => o.merchant.name);
    const r = await readReply(msg.text, s.req, asked, opts);
    console.log(`[understand] "${msg.text}" -> ${JSON.stringify(r)}`);
    if (!r || r.intent === "chatter") return;
    const again = (t: string): Promise<unknown> => handle({ ...msg, text: t, handle: undefined, raw: { again: true } });
    if (r.intent === "party") return replan(msg, s, { party: r.party!, partyKnown: true });
    if (r.intent === "change") return replan(msg, s, r.change!);
    if (r.intent === "vote" && r.pick! >= 1 && r.pick! <= count) return again(String(r.pick));
    if (r.intent === "yes") return again("yes");
    if (r.intent === "no") return again("no");
    if (r.intent === "area" && s.awaitingArea) return again(r.area ?? "anywhere");
  }
}

// Demo: made-up friends answer in the paired chat, so one person can show the whole flow to the end.
// They only text PickMe (nobody in the real chat sees their messages); PickMe's replies go to the real chat.
export async function simulateFriends(): Promise<{ ok: boolean; did: string }> {
  const chat = await pairedChat();
  if (!chat) return { ok: false, did: "Pair a chat first: text @PickMe pair in your group, then type the code in Customer" };
  const s = await getJSON<Session | null>(`session_${chat.key}`, null);
  if (!s) return { ok: false, did: "Tag @PickMe in the chat first" };
  let n = 0;
  const say = (text: string) => { n++; return handle({ text, from: `+1999000000${n}`, groupId: chat.groupId, participants: chat.participants, handle: `friend-${Date.now()}-${n}`, raw: { friend: true } }); };
  if (s.booked) return { ok: false, did: "Already booked. Tag @PickMe for a new plan" };
  if (s.awaitingParty) { await say("4 of us"); return { ok: true, did: "A friend said 4 of us" }; }
  if (s.awaitingArea) { await say("anywhere"); return { ok: true, did: "A friend said anywhere" }; }
  if (s.awaitingGo) { await say("yes"); return { ok: true, did: "A friend said yes" }; }
  if (s.awaitingRetry) { await say("@PickMe tomorrow instead"); return { ok: true, did: "A friend asked for tomorrow" }; }
  const count = s.kind === "fitness" ? s.classes?.length ?? 0 : s.offers.length;
  if (!count) return { ok: false, did: "Places are still bidding. Try again in a few seconds" };
  const votes = Object.values(s.votes ?? {});
  const tally = (x: number) => votes.filter((v) => v === x).length;
  const best = [...s.offers].sort((a, b) => dealValue(b) - dealValue(a))[0]?.n ?? 1;
  const pick = votes.length ? [...new Set(votes)].sort((a, b) => tally(b) - tally(a))[0] : best;
  const needed = Math.floor((s.voters ?? 1) / 2) + 1;
  const more = Math.max(1, needed - tally(pick));
  for (let i = 0; i < more; i++) await say(String(pick));
  return { ok: true, did: `${more} ${more === 1 ? "friend" : "friends"} voted ${pick}` };
}

const countVoters = (msg: Inbound) => {
  const bot = (process.env.SENDBLUE_FROM_NUMBER ?? "").replace(/\D/g, "");
  return msg.groupId ? msg.participants.filter((p) => p.replace(/\D/g, "") !== bot).length || 1 : 1;
};

// The group changed something before booking: start the search again with the new details
async function replan(msg: Inbound, session: Session, ch: Partial<PlanRequest>) {
  const req = { ...session.req, ...ch };
  const what = [ch.party && `${ch.party} people`, ch.dayName, ch.occasion, ch.preferredTime && `around ${ch.preferredTime}`, ch.query, ch.area, ch.anywhere && "anywhere"].filter(Boolean).join(", ");
  await logEvent({ type: "info", text: `Group changed the plan: ${what}` });
  if (session.awaitingArea && Object.keys(ch).every((x) => x === "party" || x === "partyKnown")) {
    session.req = req; await saveSession(msg, session);
    return reply(msg, `Got it, ${req.party}.`);
  }
  if (session.liveId && !session.awaitingRetry) await patchLive(session.liveId, (s) => { s.status = "idle"; s.endedAt = new Date().toISOString(); });
  await saveSession(msg, { ...session, req, offers: [], votes: {}, awaitingGo: false, awaitingArea: undefined, awaitingRetry: false, awaitingParty: false });
  return session.kind === "fitness" ? planWorkout(msg, req, session.ask) : planDining(msg, req, session.ask);
}

async function planDining(msg: Inbound, req: PlanRequest, ask = msg.text) {
  const prefs = combine(await getPrefs(groupKey(msg)));
  const voters = countVoters(msg);
  if (req.partyKnown === false) {
    await saveSession(msg, { kind: "dining", req, offers: [], prefs, createdAt: new Date().toISOString(), votes: {}, voters, awaitingParty: true, ask });
    await logEvent({ type: "info", text: `Group asked "${ask}" without saying how many. Asked` });
    return reply(msg, "How many of you?");
  }
  await logEvent({ type: "request", text: `Group asked: "${ask}" (${req.dayName} ${req.date}, ${req.party} people${prefs.people ? `; ${summary(prefs).replace(/^Your group's preferences /, "")}` : ""})` });
  const liveId = Math.random().toString(36).slice(2, 10);
  await setLive({ id: liveId, ask, dayName: req.dayName, party: req.party, occasion: req.occasion, status: "collecting", round: 0, bids: [], raises: 0, startedAt: new Date().toISOString() });
  const ranked = await rankPlaces(req, prefs);
  console.log(`[offers] ${ranked.total} places, ${ranked.passing.length} fit. Declined: ${ranked.declined.slice(0, 15).join("; ") || "none"}`);

  // Lots of places fit and nobody named an area: ask one question before checking tables
  const choices = !req.area ? areaChoices(ranked.passing) : [];
  if (ranked.passing.length > 8 && choices.length >= 2) {
    await saveSession(msg, { kind: "dining", req, offers: [], prefs, createdAt: new Date().toISOString(), votes: {}, voters, liveId, raises: 0, awaitingArea: choices, ask });
    const what = req.query ? `${req.query} spots` : req.occasion === "drinks" ? "bars" : `${req.occasion} spots`;
    await logEvent({ type: "info", text: `${ranked.passing.length} of ${ranked.total} places fit. Asked the group where` });
    return reply(msg, `${ranked.passing.length} ${what} fit. Where?\n\n${[...choices, "Anywhere (best rated)"].map((c, i) => `${i + 1}  ${c}`).join("\n")}`);
  }
  await reply(msg, "On it...");
  return lineUp(msg, req, prefs, liveId, voters, ranked, false, ask);
}

// Check real tables for the best places, then either ask "Reply yes" or (after "Where?") start right away
async function lineUp(msg: Inbound, req: PlanRequest, prefs: Combined, liveId: string, voters: number, ranked: Awaited<ReturnType<typeof rankPlaces>>, goNow: boolean, ask?: string) {
  let { offers, checked, open } = await checkTables(req, ranked.passing, ranked.declined);
  // Nothing near the time they wanted: look at the rest of that day before giving up
  let otherTimes = false;
  if (!offers.length && ranked.passing.length) {
    ({ offers, checked, open } = await checkTables(req, ranked.passing, ranked.declined, true));
    otherTimes = offers.length > 0;
  }
  console.log(`[offers] checked ${checked}, open ${open}, ${offers.length} compete${otherTimes ? " (other times)" : ""}`);
  await logEvent({ type: "info", text: `Checked ${ranked.total} places: ${ranked.passing.length} fit the group, ${open} had tables${otherTimes ? " at other times" : ""}, top ${offers.length} compete` });
  if (!offers.length) {
    await patchLive(liveId, (s) => { s.status = "idle"; s.endedAt = new Date().toISOString(); });
    await saveSession(msg, { kind: "dining", req, offers: [], prefs, createdAt: new Date().toISOString(), votes: {}, voters, liveId, awaitingRetry: true, ask });
    return reply(msg, `Nothing open ${req.dayName} for ${req.party}${req.area ? ` in ${req.area}` : ""}.\nAnother time or day?`);
  }
  const session: Session = { kind: "dining", req, offers, prefs, createdAt: new Date().toISOString(), votes: {}, voters, liveId, raises: 0, awaitingGo: !goNow, ask };
  await saveSession(msg, session);
  await patchLive(liveId, (s) => { s.status = "collecting"; });
  if (otherTimes) await reply(msg, `Nothing around ${clock(req.preferredTime)}.\nThese are open other times.`);
  if (goNow) return startBidding(msg, session);
  const head = ranked.total > offers.length ? `${ranked.total} checked → ${ranked.passing.length} fit → ${open} open` : `${offers.length} open ${req.dayName}`;
  return reply(msg, `${head}\n\nReply yes and the top ${offers.length} fight for you.`);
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
    await replyWithImage(msg, offerText(o, req.party, pitches[i], !willAuction), card, `#${o.n} ${o.merchant.name}`);
    await bumpStat(o.merchant.id, "offers");
    await logEvent({ type: "offer", merchantId: o.merchant.id, text: `${o.merchant.name}: ${o.discountPct}% off + ${o.pointsMultiplier}x, ${o.slot.time}` });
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
  if (!(await showTyping(msg))) await reply(msg, "They're bidding...");
  await logEvent({ type: "info", text: "Bidding started" });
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
        await showTyping(msg); // the group only sees the result; every raise goes to /live and the dashboard
        await logEvent({ type: "agent", merchantId: o.merchant.id, text: `↑ ${o.merchant.name}: ${o.discountPct}% + ${o.pointsMultiplier}x` });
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
  const stat = `${session.offers.length} places · ${raises} ${raises === 1 ? "raise" : "raises"} · ${secs} sec`;
  if (session.liveId) await patchLive(session.liveId, (s) => { s.status = "voting"; s.endedAt = new Date().toISOString(); });
  const ranked = [...session.offers].sort((a, b) => dealValue(b) - dealValue(a));
  const best = ranked[0]?.n;
  const board = [...session.offers].sort((a, b) => a.n - b.n)
    .map((o) => `#${o.n}  ${o.merchant.name}${o.n === best ? "  ★ best deal" : ""}\n${o.discountPct}% off + ${o.pointsMultiplier}x points · ${o.slot.time}`).join("\n\n");
  const nums = session.offers.map((o) => o.n).sort((a, b) => a - b);
  const voteLine = `Vote: reply ${nums.slice(0, -1).join(", ")}${nums.length > 1 ? " or " : ""}${nums[nums.length - 1]}`;
  const card = await saveCard({
    kind: "board", dayName: session.req.dayName, party: session.req.party, stat,
    rows: ranked.map((o) => ({ n: o.n, name: o.merchant.name, discount: o.discountPct, points: o.pointsMultiplier, perk: o.perk, raised: o.discountPct !== o.startDiscount || o.pointsMultiplier !== o.startPoints })),
  }).catch(() => null);
  return replyWithImage(msg, raises
    ? `FINAL OFFERS\n${stat}\n\n${board}\n\n${voteLine}`
    : `Nobody went higher.\n\n${board}\n\n${voteLine}`, card, `Final. ${voteLine}`);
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
    await recordLosses(session.offers, pick, req).catch(() => {});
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
    return replyWithImage(msg, bookedText(offer, req, true), await bookedCard(true), `You're in. ${offer.merchant.name}, ${req.dayName} ${offer.slot.time}.`);
  }
  try {
    const res = await book(offer.merchant.id, offer.slot, req.party, `PickMe group deal: ${offer.discountPct}% off + ${offer.perk}, ${offer.pointsMultiplier}x Bilt points`);
    console.log("[book]", JSON.stringify(res).slice(0, 500));
    if (res?.success === false) throw new Error(res?.message ?? "booking failed");
    session.reservationId = JSON.stringify(res).match(/"reservation_id"\s*:\s*"([^"]+)"/)?.[1];
    await finish("bilt", "booked through Bilt");
    return replyWithImage(msg, bookedText(offer, req, false), await bookedCard(false), `You're in. ${offer.merchant.name}, ${req.dayName} ${offer.slot.time}.`);
  } catch (e: any) {
    session.booked = false;
    await saveSession(msg, session);
    console.error("[book] failed:", e.message);
    return reply(msg, `Couldn't book ${offer.merchant.name} right now. Try another number, or tap: ${offer.slot.bookingUrl ?? ""}`);
  }
}

// ---- Group workouts ----
async function planWorkout(msg: Inbound, req: PlanRequest, ask = msg.text) {
  if (req.partyKnown === false) {
    await saveSession(msg, { kind: "fitness", req, offers: [], createdAt: new Date().toISOString(), votes: {}, voters: countVoters(msg), awaitingParty: true, ask });
    return reply(msg, "How many of you?");
  }
  await logEvent({ type: "request", text: `Group asked: "${ask}" (${req.query}, ${req.dayName} ${req.date}, ${req.party} people)` });
  await reply(msg, "On it...");
  let found: Awaited<ReturnType<typeof findGroupClasses>> = { classes: [], funnel: { total: 0, fit: 0, open: 0 } };
  try { found = await findGroupClasses(req, `${req.query} class`); } catch (e: any) { console.error("[fitness]", e.message); }
  const { classes, funnel } = found;
  console.log(`[fitness] funnel ${JSON.stringify(funnel)}`);
  if (!classes.length) return reply(msg, `No ${req.query} class with ${req.party} spots ${req.dayName}. Another day?`);
  const bot = (process.env.SENDBLUE_FROM_NUMBER ?? "").replace(/\D/g, "");
  const voters = msg.groupId ? msg.participants.filter((p) => p.replace(/\D/g, "") !== bot).length || 1 : 1;
  // Each studio's agent makes an opening offer (points + its perk); they bid after the group says yes
  const offers = await classOffers(classes);
  const prefs = combine(await getPrefs(groupKey(msg)));
  const liveId = Math.random().toString(36).slice(2, 10);
  await setLive({ id: liveId, ask, dayName: req.dayName, party: req.party, occasion: "workout", status: "collecting", round: 0, bids: [], raises: 0, startedAt: new Date().toISOString() });
  await saveSession(msg, { kind: "fitness", req, offers, classes, prefs, createdAt: new Date().toISOString(), votes: {}, voters, liveId, raises: 0, awaitingGo: true, ask });
  await logEvent({ type: "info", text: `Checked ${funnel.total} studios: ${funnel.fit} do ${req.query}, ${funnel.open} have room` });
  const head = funnel.total > classes.length ? `${funnel.total} studios → ${funnel.fit} do ${req.query} → ${funnel.open} have room` : `${classes.length} ${req.query} classes have room ${req.dayName}`;
  return reply(msg, `${head}\n\nReply yes and the top ${classes.length} fight for you.`);
}

async function startStudioBidding(msg: Inbound, session: Session) {
  const { req, offers, classes, liveId } = session;
  if (!liveId || !classes) return;
  const willAuction = offers.length > 1 && process.env.AUTO_BID !== "off";
  for (const c of classes) {
    const o = offers.find((x) => x.n === c.n)!;
    await sleep(1200);
    await reply(msg, classText(c, req.party, { perk: o.perk, points: o.pointsMultiplier }));
    await logEvent({ type: "offer", text: `${c.studio}: ${c.name} ${c.time}, ${o.pointsMultiplier}x + ${o.perk}` });
    await patchLive(liveId, (s) => { s.bids.push({ ...toBid(o), slow: isSlow(o, req) }); });
  }
  if (!willAuction) { await patchLive(liveId, (s) => { s.status = "voting"; }); return reply(msg, "Reply a number to vote."); }
  return studioAuction(msg);
}

// Studios see each other's offers and raise their Bilt points, round by round, within their owners' limits
async function studioAuction(msg: Inbound) {
  const session = await getSession(msg);
  if (!session) return;
  const started = Date.now();
  await sleep(1200);
  if (!(await showTyping(msg))) await reply(msg, "They're bidding...");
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
        await showTyping(msg);
        await logEvent({ type: "agent", text: `↑ ${o.merchant.name}: ${o.pointsMultiplier}x` });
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
    .map((o) => `#${o.n}  ${o.merchant.name} · ${o.pointsMultiplier}x pts + ${o.perk}`).join("\n");
  return reply(msg, raises
    ? `FINAL OFFERS\n${session.offers.length} studios · ${raises} ${raises === 1 ? "raise" : "raises"} · ${secs} sec\n\n${board}\n\nReply a number to vote.`
    : `Nobody went higher.\n\n${board}\n\nReply a number to vote.`);
}

async function bookClass(msg: Inbound, session: Session, pick: number) {
  const c = session.classes!.find((x) => x.n === pick)!;
  session.booked = true; session.winner = pick;
  await saveSession(msg, session);
  const won = session.offers.find((o) => o.n === pick);
  await logEvent({ type: "win", text: `${c.studio} won ${session.req.dayName} ${c.time} for ${session.req.party}${won ? ` (${won.pointsMultiplier}x points + ${won.perk})` : ""}` });
  if (session.liveId) await patchLive(session.liveId, (s) => { s.status = "booked"; s.winner = pick; });
  const others = `Everyone else: grab your seat in the Bilt app.`;
  const perkLine = won ? `\n${won.pointsMultiplier}x pts + ${won.perk}` : "";
  if (!LIVE()) return reply(msg, `You're in (demo). ${c.studio}, ${session.req.dayName} ${c.time}.${perkLine}\n${others}`);
  try {
    const res = await bookOneSeat(c);
    if (res?.success === false) throw new Error(res?.message ?? "booking failed");
    return reply(msg, `You're in. ${c.studio}, ${session.req.dayName} ${c.time}.${perkLine}\n${others}`);
  } catch (e: any) {
    session.booked = false; await saveSession(msg, session);
    return reply(msg, `Couldn't book ${c.name} automatically (${e.message}). Book it in the Bilt app.`);
  }
}
