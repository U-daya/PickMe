// Live mirror: a group texts "@PickMe pair", gets a 4-digit code, and typing it on the dashboard shows
// that chat in the Customer view's phone. Only paired chats are recorded, and only the last 80 messages.
// Friends show as "Friend 1, 2, 3": phone numbers are never stored, only a short one-way hash.
import { createHash, randomInt } from "node:crypto";
import { getJSON, setJSON, delKey } from "./store.js";

type Line = { at: string; who: string; text: string; image?: string };
type Pair = { key: string; code: string; names: Record<string, string>; since: string; active: boolean; groupId?: string; to?: string; participants?: string[] };
const CODE_TTL_MS = 30 * 60 * 1000;
const hash = (phone: string) => createHash("sha256").update(phone.replace(/\D/g, "")).digest("hex").slice(0, 12);
const scrub = (t: string) => t.replace(/\+?\d[\d\s().-]{8,}\d/g, "•••").slice(0, 600); // no phone numbers in the mirror

export async function startPair(key: string) {
  const code = String(randomInt(1000, 10000));
  await setJSON(`paircode_${code}`, { key, at: new Date().toISOString() });
  const old = await getJSON<Pair | null>(`pair_${key}`, null);
  await setJSON(`pair_${key}`, { key, code, names: old?.names ?? {}, since: old?.since ?? new Date().toISOString(), active: old?.active ?? false });
  return code;
}

// The dashboard typed a code
export async function claimCode(code: string): Promise<boolean> {
  if (!/^\d{4}$/.test(code)) return false;
  const c = await getJSON<{ key: string; at: string } | null>(`paircode_${code}`, null);
  if (!c || Date.now() - Date.parse(c.at) > CODE_TTL_MS) return false;
  const p = await getJSON<Pair | null>(`pair_${c.key}`, null);
  if (!p || p.code !== code) return false;
  p.active = true; p.since = new Date().toISOString();
  await setJSON(`pair_${c.key}`, p);
  await setJSON(`mirror_${c.key}`, []);
  await setJSON("mirror_active", c.key);
  await delKey(`paircode_${code}`);
  return true;
}

export async function unpair(key: string) {
  await delKey(`pair_${key}`);
  await delKey(`mirror_${key}`);
  if ((await getJSON<string | null>("mirror_active", null)) === key) await setJSON("mirror_active", null);
}
export async function stopMirror() {
  const key = await getJSON<string | null>("mirror_active", null);
  if (key) await unpair(key);
}

async function add(key: string, line: Omit<Line, "at">, p?: Pair | null) {
  const pair = p ?? (await getJSON<Pair | null>(`pair_${key}`, null));
  if (!pair?.active) return;
  const list = await getJSON<Line[]>(`mirror_${key}`, []);
  list.push({ at: new Date().toISOString(), ...line });
  await setJSON(`mirror_${key}`, list.slice(-80));
}

export async function mirrorIn(key: string, from: string, text: string, where?: { groupId?: string; participants?: string[] }) {
  const p = await getJSON<Pair | null>(`pair_${key}`, null);
  if (!p?.active) return;
  const h = hash(from);
  const fresh = !p.names[h] || (where && (p.groupId !== where.groupId || !p.participants));
  if (!p.names[h]) p.names[h] = `Friend ${Object.keys(p.names).length + 1}`;
  if (where) { p.groupId = where.groupId; p.participants = where.participants; if (!where.groupId) p.to = from; }
  if (fresh) await setJSON(`pair_${key}`, p);
  await add(key, { who: p.names[h], text: scrub(text) }, p);
}
export const mirrorOut = (key: string, text: string, image?: string | null) =>
  add(key, { who: "PickMe", text: scrub(text), ...(image ? { image } : {}) }).catch(() => {});

// Where the paired chat lives, so the dashboard can play its friends in a demo
export async function pairedChat() {
  const key = await getJSON<string | null>("mirror_active", null);
  const p = key ? await getJSON<Pair | null>(`pair_${key}`, null) : null;
  return p?.active ? { key: p.key, groupId: p.groupId, to: p.to, participants: p.participants ?? [] } : null;
}

export async function mirrorState() {
  const key = await getJSON<string | null>("mirror_active", null);
  const p = key ? await getJSON<Pair | null>(`pair_${key}`, null) : null;
  if (!key || !p?.active) return { paired: false };
  const ses = await getJSON<{ liveId?: string } | null>(`session_${key}`, null); // the group this chat is running, so the dashboard shows its ticket
  return { paired: true, since: p.since, people: Object.keys(p.names).length, liveId: ses?.liveId ?? null, lines: await getJSON<Line[]>(`mirror_${key}`, []) };
}
