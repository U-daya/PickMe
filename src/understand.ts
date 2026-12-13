// Gemini reads what the group meant. The rules in parse.ts always run first and win where they found
// something; the AI only fills gaps and reads unclear replies. With AI off or down, this returns null
// and PickMe falls back to the rules.
import { ask, parseJsonObject } from "./llm.js";
import { parsePlan, dayFrom, changesIn, AREAS, type PlanRequest } from "./parse.js";

const todayLine = () => new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "long", year: "numeric", month: "long", day: "numeric" }).format(new Date());
const OCC = ["dinner", "lunch", "brunch", "drinks", "workout"];

function areaOf(a: unknown): string | undefined {
  if (typeof a !== "string" || !a.trim()) return undefined;
  const t = a.toLowerCase().trim();
  return AREAS[t] ?? Object.values(AREAS).find((v) => v.toLowerCase() === t);
}

// Fields the AI read, turned into plan changes. Anything the rules found explicitly is kept.
function aiChanges(j: any, base: PlanRequest, explicit: Partial<PlanRequest>): Partial<PlanRequest> {
  const out: Partial<PlanRequest> = {};
  if (!("date" in explicit) && typeof j.day === "string") { const d = dayFrom(j.day); if (d) Object.assign(out, d); }
  if (!("occasion" in explicit) && OCC.includes(j.occasion) && j.occasion !== "workout" && base.kind === "dining" && j.occasion !== base.occasion) out.occasion = j.occasion;
  if (!("preferredTime" in explicit) && typeof j.time === "string" && /^([01]?\d|2[0-3]):[0-5]\d$/.test(j.time)) out.preferredTime = j.time.padStart(5, "0");
  if (!("party" in explicit) && Number.isInteger(j.party) && j.party >= 1 && j.party <= 30) { out.party = j.party; out.partyKnown = true; }
  if (!("query" in explicit) && base.kind === "dining" && typeof j.cuisine === "string" && /^[a-z ]{3,20}$/i.test(j.cuisine)) out.query = j.cuisine.toLowerCase();
  if (!("area" in explicit) && !("anywhere" in explicit)) {
    const a = areaOf(j.area);
    if (a) out.area = a; else if (j.anywhere === true) out.anywhere = true;
  }
  return out;
}

// A tagged message: is it a plan, and what does it ask for? `ruled` is what parse.ts already found (or null).
export async function understandPlan(text: string, ruled: PlanRequest | null): Promise<PlanRequest | null> {
  const out = await ask(`You read one message sent to PickMe, a bot in a group chat that books group dinners, drinks and workout classes in New York.
Today is ${todayLine()}.
Message: "${text.replace(/"/g, "'").slice(0, 400)}"

Reply with JSON only:
{"is_plan": true or false, "kind": "dining" or "fitness", "occasion": "dinner" | "lunch" | "brunch" | "drinks" | "workout", "cuisine": string or null, "day": "today" | "tomorrow" | "monday" ... "sunday" or null, "time": "HH:MM" (24 hour) or null, "party": number or null, "area": New York neighborhood or null, "anywhere": true or false}

Rules:
- is_plan is true only if they want PickMe to find a place or class.
- party is the total number of people, counting the sender. "me and 2 friends" is 3. "the 4 of us" is 4. If they did not say, party is null. Never guess.
- A number next to a time ("at 8", "8pm", "for 7:30") is a time, not a party.
- "tonight" is today. "dinner at 8" means 20:00.`, { temperature: 0, maxTokens: 200, timeoutMs: 4000, tag: "understand" });
  const j = parseJsonObject(out);
  if (!j) return ruled;
  if (!ruled) {
    if (j.is_plan !== true) return null;
    const occ = OCC.includes(j.occasion) ? j.occasion : "dinner";
    const base = parsePlan(j.kind === "fitness" || occ === "workout" ? `${j.cuisine && j.kind === "fitness" ? j.cuisine : "workout"} today` : `${occ} today`);
    if (!base) return null;
    return { ...base, ...aiChanges(j, base, {}) };
  }
  return { ...ruled, ...aiChanges(j, ruled, changesIn(text, ruled)) };
}

export type ReplyRead = { intent: "party" | "vote" | "area" | "yes" | "no" | "change" | "chatter"; party?: number; pick?: number; area?: string | null; change?: Partial<PlanRequest> };

// An unclear reply while a plan is open. `asked` is PickMe's last question, in plain words.
export async function readReply(text: string, req: PlanRequest, asked: string, options: string[] = []): Promise<ReplyRead | null> {
  const plan = `${req.occasion}${req.query ? ` (${req.query})` : ""} ${req.dayName} ${req.date} at ${req.preferredTime}${req.partyKnown === false ? ", group size not known yet" : ` for ${req.party}`}${req.area ? ` in ${req.area}` : ""}`;
  const out = await ask(`You read one reply in a group chat with PickMe, a bot that books group dinners in New York.
Today is ${todayLine()}.
The plan so far: ${plan}.
PickMe's last message asked: ${asked}${options.length ? `\nOptions it listed: ${options.map((o, i) => `${i + 1} = ${o}`).join(", ")}` : ""}
The reply: "${text.replace(/"/g, "'").slice(0, 300)}"

What does the reply mean? JSON only:
{"intent": "party" | "vote" | "area" | "yes" | "no" | "change" | "chatter", "party": number or null, "pick": number or null, "area": string or null, "day": "today" | "tomorrow" | "monday" ... "sunday" or null, "time": "HH:MM" (24 hour) or null, "occasion": "dinner" | "lunch" | "brunch" | "drinks" or null, "cuisine": string or null}

Rules:
- party: they are saying how many people are coming ("3", "3 of us", "we're 3", "me and 2 others" = 3). A bare number answers PickMe's last question, so it is a party size only if PickMe asked how many.
- vote: they pick one of the numbered places. pick is that number.
- area: they pick a neighborhood or say anywhere (area null).
- change: they want a different day, time, meal or food. Fill only what changes.
- yes / no: they agree or say stop.
- chatter: talking to each other, not to PickMe. When unsure, chatter.`, { temperature: 0, maxTokens: 160, timeoutMs: 4000, tag: "reply" });
  const j = parseJsonObject(out);
  if (!j || typeof j.intent !== "string") return null;
  const r: ReplyRead = { intent: j.intent };
  if (r.intent === "party") { if (!(Number.isInteger(j.party) && j.party >= 1 && j.party <= 30)) return null; r.party = j.party; }
  if (r.intent === "vote") { if (!Number.isInteger(j.pick)) return null; r.pick = j.pick; }
  if (r.intent === "area") r.area = j.anywhere === true || j.area == null ? null : areaOf(j.area) ?? null;
  if (r.intent === "change") { r.change = aiChanges(j, req, {}); if (!Object.keys(r.change).length) return null; }
  return r;
}
