// Tries the Gemini reader on a few real-sounding messages. Run on the laptop: npx tsx scripts/test-ai.ts
import { readFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split("\n")) { const m = line.match(/^(GEMINI_API_KEY|GEMINI_MODEL)=(.*)$/); if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }
const { understandPlan, readReply } = await import("../src/understand.js");
const { parsePlan } = await import("../src/parse.js");
for (const t of ["me and 2 friends want somewhere cozy friday", "italian thursday", "we need a spot for the four of us tonight around 9", "dinner for 3 at 8", "drinks after work tmrw, like 5 or 6 people", "hi how are you"]) {
  const r = await understandPlan(t, parsePlan(t)); console.log(t, "=>", r && `${r.occasion} ${r.dayName} ${r.preferredTime} party=${r.partyKnown ? r.party : "?"} q=${r.query ?? ""} area=${r.area ?? ""}`);
}
const req = parsePlan("italian dinner thursday, 6 of us")!;
for (const [t, asked] of [["3", "How many of you?"], ["can we do a bit later like 9", "Vote for a place by replying its number"], ["actually friday works better", "Vote for a place by replying its number"], ["lol same", "Vote for a place by replying its number"], ["the second one", "Vote for a place by replying its number"], ["what about lunch instead", "Nothing was open. Another time or day?"]]) {
  console.log(t, "=>", JSON.stringify(await readReply(t, req, asked, ["A", "B", "C"])));
}
