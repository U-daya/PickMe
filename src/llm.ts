// One small AI helper for the whole app. Gemini by default; set AI_PROVIDER=claude (plus ANTHROPIC_API_KEY)
// to use Claude first. The other one is always the backup.
// Every caller must work without AI: if both fail, this returns null and the caller uses its plain fallback.
type Opts = { maxTokens?: number; temperature?: number; timeoutMs?: number; tag?: string };

async function claude(prompt: string, o: Required<Omit<Opts, "tag">>): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL ?? "claude-haiku-5-5",
      max_tokens: o.maxTokens,
      temperature: o.temperature,
      messages: [{ role: "user", content: prompt }],
    }),
    signal: AbortSignal.timeout(o.timeoutMs),
  });
  if (!res.ok) throw new Error(`Claude ${res.status}: ${(await res.text()).slice(0, 160)}`);
  const json: any = await res.json();
  return (json?.content ?? []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("") || null;
}

async function gemini(prompt: string, o: Required<Omit<Opts, "tag">>): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";
  const res = await fetch(`${process.env.GEMINI_BASE_URL ?? "https://generativelanguage.googleapis.com"}/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: o.maxTokens, temperature: o.temperature } }),
    signal: AbortSignal.timeout(o.timeoutMs),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 160)}`);
  const json: any = await res.json();
  return json?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("") || null;
}

export async function ask(prompt: string, opts: Opts = {}): Promise<string | null> {
  if (process.env.AI === "off") return null;
  const o = { maxTokens: opts.maxTokens ?? 120, temperature: opts.temperature ?? 0.7, timeoutMs: opts.timeoutMs ?? 4000 };
  const order = process.env.AI_PROVIDER === "claude"
    ? ([["claude", claude], ["gemini", gemini]] as const)
    : ([["gemini", gemini], ["claude", claude]] as const);
  for (const [name, fn] of order) {
    try {
      const out = await fn(prompt, o);
      if (out) return out.trim();
    } catch (e: any) {
      console.error(`[ai:${opts.tag ?? "?"}] ${name} failed: ${e.message}`);
    }
  }
  return null;
}

// Pull the first {...} JSON object out of a model reply.
export function parseJsonObject(text: string | null): any | null {
  if (!text) return null;
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}
