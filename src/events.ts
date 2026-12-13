// Everything that happens: requests, offers, raises, wins, Whop changes, rule changes.
// The dashboard shows the latest; the audit log shows all of it.
import { getJSON, setJSON } from "./store.js";

export type Event = { at: string; type: "request" | "offer" | "win" | "whop" | "info" | "agent" | "change"; text: string; merchantId?: string; group?: string; sim?: boolean };

const KEY = "events";
const MAX = 500; // also the audit log

export async function logEvent(e: Omit<Event, "at">) {
  const list = await getJSON<Event[]>(KEY, []);
  list.unshift({ ...e, at: new Date().toISOString() });
  await setJSON(KEY, list.slice(0, MAX));
}

export async function recentEvents(): Promise<Event[]> {
  return getJSON<Event[]>(KEY, []);
}

// Simulated groups (demo mode) can be removed without touching anything real
export async function clearSimEvents() {
  await setJSON(KEY, (await getJSON<Event[]>(KEY, [])).filter((e) => !e.sim));
}
