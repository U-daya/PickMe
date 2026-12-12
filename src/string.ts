// String: reads a restaurant's real website (stealth browser, gets past bot blockers)
// and returns structured facts the restaurant's agent uses in its offers.
export type Profile = {
  source: string;
  cuisine: string;
  dishes: string[];
  entreePrice: number | null; // typical main course, USD
  vibe: string | null;
  updatedAt: string;
};

const SCHEMA = {
  type: "object",
  properties: {
    cuisine: { type: "string", description: "Short cuisine description, e.g. 'modern Italian, pizza and pasta'" },
    signature_dishes: { type: "array", items: { type: "string" }, maxItems: 5, description: "Up to 5 signature or most popular dishes, exactly as named on the menu" },
    typical_entree_price_usd: { type: ["number", "null"], description: "Typical price of a main course in US dollars, or null if no prices are shown" },
    vibe: { type: ["string", "null"], description: "A few words on the atmosphere, e.g. 'lively rooftop with DJ'" },
  },
  required: ["cuisine", "signature_dishes"],
};

export async function readRestaurantSite(url: string): Promise<Profile> {
  const key = process.env.STRING_API_KEY;
  if (!key) throw new Error("Add STRING_API_KEY to .env to read restaurant websites");
  if (!/^https?:\/\//i.test(url)) url = "https://" + url;

  const res = await fetch(`${process.env.STRING_BASE_URL ?? "https://request.usestring.ai"}/v1/fetch`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ url, jsonSchema: SCHEMA }),
    signal: AbortSignal.timeout(60_000),
  });
  const body: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`String fetch failed (${res.status}): ${JSON.stringify(body).slice(0, 200)}`);
  if (res.headers.get("x-json-schema-applied") === "false" || body?.extracted === false) {
    throw new Error(`String couldn't read the menu on that page (${body?.reason ?? "no details"}). Try the restaurant's menu page.`);
  }

  const dishes = Array.isArray(body.signature_dishes) ? body.signature_dishes.filter((d: any) => typeof d === "string").slice(0, 5) : [];
  const price = typeof body.typical_entree_price_usd === "number" && body.typical_entree_price_usd > 0 && body.typical_entree_price_usd < 500
    ? Math.round(body.typical_entree_price_usd) : null;
  return {
    source: url,
    cuisine: String(body.cuisine ?? "").slice(0, 60),
    dishes,
    entreePrice: price,
    vibe: typeof body.vibe === "string" ? body.vibe.slice(0, 60) : null,
    updatedAt: new Date().toISOString(),
  };
}
