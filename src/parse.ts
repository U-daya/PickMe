// Turns "dinner tuesday, 6 of us?" into a structured request. No AI needed.
export type PlanRequest = {
  kind: "dining" | "fitness";
  date: string;      // YYYY-MM-DD in New York time
  dayName: string;   // "Tue"
  party: number;
  preferredTime: string; // "19:30"
  occasion: "dinner" | "lunch" | "brunch" | "drinks" | "workout";
  area?: string; // a neighborhood they named, like "williamsburg"
  anywhere?: boolean; // they said any area is fine: best-rated places first
  query?: string; // for workouts: "spin", "barre", "yoga"; for food: a cuisine like "italian" or "sushi"
  partyKnown?: boolean; // false when nobody said how many; PickMe asks before checking tables
};

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_WORDS: Record<string, number> = {
  sun: 0, sunday: 0, mon: 1, monday: 1, tue: 2, tues: 2, tuesday: 2, wed: 3, weds: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4, fri: 5, friday: 5, sat: 6, saturday: 6,
};
const NUM_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const NUM = "(\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)";
const num = (s: string) => NUM_WORDS[s] ?? parseInt(s, 10);
const CUISINE = /\b(italian|pasta|pizza|sushi|japanese|ramen|korean|chinese|thai|indian|mexican|tacos|french|spanish|tapas|greek|mediterranean|steak|steakhouse|seafood|oysters|burgers|vegan|wine|cocktails?|bbq|dim sum|vietnamese|pho)\b/;

// Party size from any wording: "6 of us", "for 6", "party of 6", "table for six", "me and 2 friends", "we're 3", or a bare "3"
export function partyFrom(text: string, bare = false): number | null {
  const t = text.toLowerCase().replace(/[’']/g, "'");
  let m = t.match(new RegExp(`\\b(?:me|myself) (?:and|\\+|&) ${NUM} (?:friends|others|more|people|of them)\\b`));
  if (m) return num(m[1]) + 1;
  m = t.match(new RegExp(`\\b${NUM}\\s*(?:of us|people|ppl|friends|guys|pax|persons|heads)\\b`)) ??
    t.match(new RegExp(`\\b(?:for|party of|table for|group of|we'?re|we are|there'?s|there are)\\s+${NUM}\\b(?!\\s*(?::|am|pm|o'?clock|\\d))`)) ??
    (bare ? t.match(new RegExp(`^\\s*(?:just\\s+)?${NUM}[!. ]*$`)) : null);
  if (!m) return null;
  const n = num(m[1]);
  return n >= 1 && n <= 30 ? n : null;
}

function nyToday() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", weekday: "short" })
    .formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return { y: +get("year"), m: +get("month"), d: +get("day"), dow: DAYS.indexOf(get("weekday")) };
}

function addDays(y: number, m: number, d: number, n: number) {
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

export const AREAS: Record<string, string> = {
  "meatpacking": "Meatpacking", "west village": "West Village", "east village": "East Village", "greenwich village": "Greenwich Village", "the village": "Greenwich Village",
  "chelsea": "Chelsea", "soho": "SoHo", "tribeca": "Tribeca", "flatiron": "Flatiron", "nolita": "Nolita", "lower east side": "Lower East Side", "les": "Lower East Side",
  "midtown": "Midtown", "upper west side": "Upper West Side", "uws": "Upper West Side", "upper east side": "Upper East Side", "ues": "Upper East Side",
  "williamsburg": "Williamsburg", "greenpoint": "Greenpoint", "dumbo": "DUMBO", "park slope": "Park Slope", "bushwick": "Bushwick", "astoria": "Astoria", "long island city": "Long Island City", "lic": "Long Island City",
};

export function parsePlan(text: string): PlanRequest | null {
  const t = text.toLowerCase();
  const isFitness = /\b(spin|cycle|cycling|class|workout|work out|gym|barry'?s|yoga|pilates|hiit|barre|boxing|bootcamp)\b/.test(t);
  const isDining = /\b(dinner|lunch|brunch|eat|food|restaurant|drinks|cocktails|happy hour|table|reservation|somewhere|spot)\b/.test(t) || CUISINE.test(t);
  if (!isFitness && !isDining) return null;

  // Party size: "6 of us", "for 6", "party of 6", "6 people", "six of us"
  const said = partyFrom(t);
  const party = said ?? 2;

  // Day: today/tonight/tomorrow/weekday
  const today = nyToday();
  let offset = 0;
  if (/\b(tomorrow|tmrw|tmr|tmw)\b/.test(t)) offset = 1;
  else {
    const dayWord = Object.keys(DAY_WORDS).find((w) => new RegExp(`\\b${w}\\b`).test(t));
    if (dayWord) {
      offset = (DAY_WORDS[dayWord] - today.dow + 7) % 7;
      if (offset === 0 && !/\b(today|tonight)\b/.test(t)) offset = 7;
    }
  }
  const date = addDays(today.y, today.m, today.d, offset);
  const dayName = DAYS[(today.dow + offset) % 7];

  // Time: "at 8", "8pm", "7:30"
  const occasion: PlanRequest["occasion"] = isFitness ? "workout"
    : /\b(drinks|cocktails|happy hour|bar)\b/.test(t) && !/\b(dinner|eat|food)\b/.test(t) ? "drinks"
    : /\bbrunch\b/.test(t) ? "brunch" : /\blunch\b/.test(t) ? "lunch" : "dinner";
  let preferredTime = isFitness ? "09:00" : occasion === "drinks" ? "21:00" : occasion === "brunch" ? "11:30" : occasion === "lunch" ? "12:30" : "19:30";
  const tm = t.match(/(?:\bat|@)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/) ?? t.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  if (tm) {
    let h = parseInt(tm[1], 10);
    const ampm = tm[3];
    if (ampm === "pm" && h < 12) h += 12;
    else if (ampm === "am" && h === 12) h = 0;
    else if (!ampm && !isFitness && occasion !== "brunch" && occasion !== "lunch" && h < 12) h += 12; // "dinner at 8" means 8pm
    else if (!ampm && (occasion === "lunch" || occasion === "brunch") && h < 6) h += 12; // "lunch at 1" means 1pm
    if (h >= 0 && h < 24) preferredTime = `${String(h).padStart(2, "0")}:${tm[2] ?? "00"}`;
  }

  const query = isFitness ? (t.match(/\b(spin|cycling|yoga|pilates|hiit|barre|boxing|bootcamp|barry'?s)\b/)?.[1] ?? "workout class") : t.match(CUISINE)?.[1];
  const areaKey = Object.keys(AREAS).find((a) => new RegExp(`\\b${a}\\b`).test(t));
  return { kind: isFitness ? "fitness" : "dining", date, dayName, party, partyKnown: said != null, preferredTime, occasion, query, ...(areaKey ? { area: AREAS[areaKey] } : {}) };
}

// Turn a weekday word ("fri", "tomorrow", "today") into a date in New York time
export function dayFrom(word: string): { date: string; dayName: string } | null {
  const w = word.toLowerCase().trim();
  const today = nyToday();
  let offset: number | null = null;
  if (/^(today|tonight)$/.test(w)) offset = 0;
  else if (/^(tomorrow|tmrw|tmr|tmw)$/.test(w)) offset = 1;
  else if (w in DAY_WORDS) { offset = (DAY_WORDS[w] - today.dow + 7) % 7; if (offset === 0) offset = 7; }
  if (offset == null) return null;
  return { date: addDays(today.y, today.m, today.d, offset), dayName: DAYS[(today.dow + offset) % 7] };
}

// Only the parts of a message that change a plan ("friday instead", "make it 8pm", "lunch", "in soho")
export function changesIn(text: string, base: PlanRequest): Partial<PlanRequest> {
  const t = text.toLowerCase().replace(/@?\bpick ?me\b[,:!]?\s*/g, " ");
  const out: Partial<PlanRequest> = {};
  const dw = t.match(/\b(today|tonight|tomorrow|tmrw|tmr|sun|sunday|mon|monday|tue|tues|tuesday|wed|weds|wednesday|thu|thur|thurs|thursday|fri|friday|sat|saturday)\b/)?.[1];
  const d = dw ? dayFrom(dw) : null;
  if (d) Object.assign(out, d);
  const occ = /\bbrunch\b/.test(t) ? "brunch" : /\blunch\b/.test(t) ? "lunch" : /\b(drinks|cocktails|happy hour)\b/.test(t) ? "drinks" : /\bdinner\b/.test(t) ? "dinner" : null;
  if (occ && occ !== base.occasion) out.occasion = occ as PlanRequest["occasion"];
  const occasion = out.occasion ?? base.occasion;
  const tm = t.match(/(?:\bat|@|\bmake it|\binstead)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/) ?? t.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/) ?? t.match(/\b(\d{1,2}):(\d{2})\b()/);
  if (tm && !/\b(of us|people|ppl)\b/.test(t.slice(tm.index ?? 0, (tm.index ?? 0) + tm[0].length + 8))) {
    let h = parseInt(tm[1], 10);
    if (tm[3] === "pm" && h < 12) h += 12; else if (tm[3] === "am" && h === 12) h = 0;
    else if (!tm[3] && (occasion === "dinner" || occasion === "drinks") && h < 12) h += 12;
    else if (!tm[3] && h < 6) h += 12;
    if (h < 24) out.preferredTime = `${String(h).padStart(2, "0")}:${tm[2] || "00"}`;
  } else if (/\blater\b/.test(t)) out.preferredTime = shiftTime(base.preferredTime, 90);
  else if (/\bearlier\b/.test(t)) out.preferredTime = shiftTime(base.preferredTime, -90);
  else if (out.occasion) out.preferredTime = out.occasion === "drinks" ? "21:00" : out.occasion === "brunch" ? "11:30" : out.occasion === "lunch" ? "12:30" : "19:30";
  const p = partyFrom(t);
  if (p) { out.party = p; out.partyKnown = true; }
  const q = t.match(CUISINE)?.[1];
  if (q) out.query = q;
  const areaKey = Object.keys(AREAS).find((a) => new RegExp(`\\b${a}\\b`).test(t));
  if (areaKey) { out.area = AREAS[areaKey]; out.anywhere = undefined; }
  else if (/\b(anywhere|wherever)\b/.test(t)) { out.anywhere = true; out.area = undefined; }
  return out;
}

function shiftTime(hhmm: string, mins: number) {
  const [h, m] = hhmm.split(":").map(Number);
  const t = Math.min(23 * 60, Math.max(11 * 60, h * 60 + m + mins));
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}
