// Optional: AI (Gemini by default, Claude when AI_PROVIDER=claude) writes one short opening line in the restaurant's voice.
// Numbers (time, discount, points) never come from the AI, so it can't invent a deal.
import type { Offer } from "./offers.js";
import { ask } from "./llm.js";
import type { Combined } from "./prefs.js";

export async function pitchLine(o: Offer, party: number, dayName: string, prefs?: Combined): Promise<string | null> {
  if (process.env.OFFER_VOICE === "off") return null;
  const prompt =
    `You are the host at ${o.merchant.name} (${o.merchant.short}) in NYC's Meatpacking District. ` +
    `A group of ${party} friends is choosing where to eat on ${dayName}. Write ONE playful, confident line (max 14 words) ` +
    `asking them to pick your restaurant. Mention ${o.perk}` +
    (o.merchant.profile?.dishes?.length ? ` or one of your real dishes: ${o.merchant.profile.dishes.slice(0, 3).join(", ")}` : "") +
    (o.merchant.profile?.vibe ? `. Your vibe: ${o.merchant.profile.vibe}` : "") +
    (o.fit?.good.length ? `. The group cares about: ${o.fit.good.join(", ")}, so speak to that` : "") +
    `. No prices, no percentages, no times, no emojis, no quotes. Reply with the line only.`;
  let line = (await ask(prompt, { maxTokens: 60, temperature: 0.9, timeoutMs: 3500, tag: "voice" })) ?? "";
  line = line.replace(/["“”]/g, "").replace(/\s+/g, " ").trim();
  if (!line || line.length > 140 || /\d/.test(line)) return null; // reject anything with numbers
  return line;
}
