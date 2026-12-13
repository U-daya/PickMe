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
};

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_WORDS: Record<string, number> = {
  sun: 0, sunday: 0, mon: 1, monday: 1, tue: 2, tues: 2, tuesday: 2, wed: 3, weds: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4, fri: 5, friday: 5, sat: 6, saturday: 6,
};
const NUM_WORDS: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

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
  const isDining = /\b(dinner|lunch|brunch|eat|food|restaurant|drinks|cocktails|happy hour|table)\b/.test(t);
  if (!isFitness && !isDining) return null;

  // Party size: "6 of us", "for 6", "party of 6", "6 people", "six of us"
  let party = 2;
  const m = t.match(/(\d+|two|three|four|five|six|seven|eight|nine|ten)\s*(of us|people|ppl|friends|guys)|(?:for|party of)\s*(\d+|two|three|four|five|six|seven|eight|nine|ten)/);
  const raw = m?.[1] ?? m?.[3];
  if (raw) party = NUM_WORDS[raw] ?? parseInt(raw, 10);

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

  const query = isFitness ? (t.match(/\b(spin|cycling|yoga|pilates|hiit|barre|boxing|bootcamp|barry'?s)\b/)?.[1] ?? "workout class") : t.match(/\b(italian|pasta|pizza|sushi|japanese|ramen|korean|chinese|thai|indian|mexican|tacos|french|spanish|tapas|greek|mediterranean|steak|steakhouse|seafood|oysters|burgers|vegan|wine|cocktails?)\b/)?.[1];
  const areaKey = Object.keys(AREAS).find((a) => new RegExp(`\\b${a}\\b`).test(t));
  return { kind: isFitness ? "fitness" : "dining", date, dayName, party, preferredTime, occasion, query, ...(areaKey ? { area: AREAS[areaKey] } : {}) };
}
