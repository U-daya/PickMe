// Optional: Gemini writes one short opening line in the restaurant's voice.
// Numbers (time, discount, points) never come from the AI, so it can't invent a deal.
import type { Offer } from "./offers.js";

export async function pitchLine(o: Offer, party: number, dayName: string): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key || process.env.OFFER_VOICE === "off") return null;
  const model = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";
  const prompt =
    `You are the host at ${o.merchant.name} (${o.merchant.short}) in NYC's Meatpacking District. ` +
    `A group of ${party} friends is choosing where to eat on ${dayName}. Write ONE playful, confident line (max 14 words) ` +
    `asking them to pick your restaurant. Mention ${o.perk}` +
    (o.merchant.profile?.dishes?.length ? ` or one of your real dishes: ${o.merchant.profile.dishes.slice(0, 3).join(", ")}` : "") +
    (o.merchant.profile?.vibe ? `. Your vibe: ${o.merchant.profile.vibe}` : "") +
    `. No prices, no percentages, no times, no emojis, no quotes.`;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: 60, temperature: 0.9 } }),
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) { console.error("[voice]", res.status, (await res.text()).slice(0, 200)); return null; }
    const json: any = await res.json();
    let line: string = json?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("") ?? "";
    line = line.replace(/["“”]/g, "").replace(/\s+/g, " ").trim();
    if (!line || line.length > 140 || /\d/.test(line)) return null; // reject anything with numbers
    return line;
  } catch (e: any) {
    console.error("[voice]", e.message);
    return null;
  }
}
