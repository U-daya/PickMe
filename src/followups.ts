// Day-of follow-through after a group books:
// - a reminder on the day (address, deal, "still 6 of you?")
// - "running late" and headcount changes passed to the restaurant
// - the next day, "how was it? reply 1 to 5", which feeds the restaurant's results
import { sendToGroup, sendToPerson } from "./chat/sendblue.js";
import { listBookings, updateBooking, type Booking } from "./bookings.js";
import { logEvent } from "./events.js";
import { updateMerchant } from "./merchants.js";

const send = (b: Booking, text: string) => (b.groupId ? sendToGroup(b.groupId, text) : b.to ? sendToPerson(b.to, text) : Promise.resolve());

// Minutes since midnight and today's date, in New York
function nyNow() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const g = (t: string) => parts.find((p) => p.type === t)!.value;
  return { date: `${g("year")}-${g("month")}-${g("day")}`, min: +g("hour") * 60 + +g("minute") };
}
const toMin = (raw: string) => { const [h, m] = raw.split(":").map(Number); return h * 60 + (m || 0); };
const mapLink = (b: Booking) => `https://maps.apple.com/?q=${encodeURIComponent(`${b.merchantName}, ${b.address}, New York`)}`;

export function recap(b: Booking) {
  return [
    `${b.merchantName}, ${b.dayName} ${b.time}, table for ${b.party}.`,
    `${b.address}: ${mapLink(b)}`,
    `Your deal: ${b.discountPct}% off + ${b.perk}, ${b.pointsMultiplier}x Bilt points.`,
  ].join("\n");
}

export async function sendReminder(b: Booking) {
  await send(b, `Tonight! ${recap(b)}\nStill ${b.party} of you? Reply "we're 5" to change it, or "running late" and I'll tell the restaurant.`);
  await updateBooking(b.id, (x) => { x.reminderAt = new Date().toISOString(); });
  await logEvent({ type: "info", merchantId: b.merchantId, text: `Day-of reminder sent to the group for ${b.merchantName}, ${b.time}, ${b.party} people` });
}

export async function askRating(b: Booking) {
  await send(b, `How was ${b.merchantName}? Reply 1 to 5 (5 = amazing). It helps the best restaurants win more groups.`);
  await updateBooking(b.id, (x) => { x.ratingAskedAt = new Date().toISOString(); });
}

// Called every 15 minutes by the scheduled function, and by the dashboard's "Run follow-ups" button
export async function runDue() {
  const now = nyNow();
  const done: string[] = [];
  for (const b of await listBookings()) {
    if (b.cancelled) continue;
    const dinner = toMin(b.rawTime || "19:30");
    if (!b.reminderAt && b.date === now.date && now.min >= dinner - 180 && now.min < dinner) { await sendReminder(b); done.push(`reminder ${b.merchantName}`); }
    if (!b.ratingAskedAt && b.date < now.date && now.min >= 11 * 60) { await askRating(b); done.push(`rating ${b.merchantName}`); }
  }
  return done;
}

// ---- Replies from the group about an existing booking ----

export function parseLate(text: string): number | null | undefined {
  const t = text.toLowerCase();
  if (!/\b(running late|we'?re late|we'?ll be late|be late|gonna be late|going to be late|running behind)\b/.test(t) || /\b(not|won'?t|wont) (be )?late\b/.test(t)) return undefined;
  const m = t.match(/(\d{1,2})\s*(min|mins|minutes)/);
  return m ? parseInt(m[1], 10) : null;
}

export function parseHeadcount(text: string, current: number): number | null {
  const t = text.toLowerCase().replace(/[’']/g, "'").trim();
  const words: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
  const n = (s: string) => words[s] ?? parseInt(s, 10);
  let m = t.match(/^(?:now\s+)?(?:we'?re|we are|it'?s|its|make it|change (?:it )?to|now)\s+(\d{1,2}|\w+)(?:\s+(?:of us|people|now))?[!.]*$/);
  if (m && n(m[1]) >= 1 && n(m[1]) <= 20) return n(m[1]);
  m = t.match(/^(\d{1,2}|\w+)\s+of us(?: now)?[!.]*$/);
  if (m && n(m[1]) >= 1 && n(m[1]) <= 20) return n(m[1]);
  if (/^(\+1|one more|plus one|adding one|1 more)\b/.test(t)) return current + 1;
  if (/^(-1|one less|one fewer|minus one|1 less|someone dropped|one person dropped)\b/.test(t)) return Math.max(1, current - 1);
  return null;
}

export async function markLate(b: Booking, minutes: number | null) {
  const label = minutes ? `about ${minutes} minutes` : "a little";
  await updateBooking(b.id, (x) => { x.late = label; x.notes.push(`Running ${label} late`); });
  await logEvent({ type: "info", merchantId: b.merchantId, text: `Heads up: the ${b.time} group of ${b.party} is running ${label} late` });
  return `Got it. I told ${b.merchantName} you're running ${label} late.`;
}

export async function changeParty(b: Booking, party: number) {
  const before = b.party;
  await updateBooking(b.id, (x) => { x.party = party; x.notes.push(`Party changed from ${before} to ${party}`); });
  await logEvent({ type: "info", merchantId: b.merchantId, text: `The ${b.time} group changed from ${before} to ${party} people` });
  const biltNote = b.how === "bilt" ? `\n(The Bilt reservation itself still says ${b.partyAtBooking}; Bilt can't change party size from here yet.)` : "";
  return `Updated: table for ${party} at ${b.merchantName}. I let them know.${biltNote}`;
}

export async function rate(b: Booking, stars: number) {
  await updateBooking(b.id, (x) => { x.rating = stars; });
  await updateMerchant(b.merchantId, (m) => { m.ratings = [...(m.ratings ?? []), stars].slice(-200); });
  await logEvent({ type: "info", merchantId: b.merchantId, text: `The group rated ${b.merchantName} ${stars} out of 5` });
  return stars >= 4 ? `Love that. Thanks for rating ${b.merchantName}!` : `Thanks. I'll pass that on to ${b.merchantName}.`;
}
