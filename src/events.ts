// A short activity feed for the dashboard: requests, offers, wins, Whop changes.
import { getJSON, setJSON } from "./store.js";

export type Event = { at: string; type: "request" | "offer" | "win" | "whop" | "info" | "agent"; text: string; merchantId?: string };

const KEY = "events";
const MAX = 60;

export async function logEvent(e: Omit<Event, "at">) {
  const list = await getJSON<Event[]>(KEY, []);
  list.unshift({ ...e, at: new Date().toISOString() });
  await setJSON(KEY, list.slice(0, MAX));
}

export async function recentEvents(): Promise<Event[]> {
  return getJSON<Event[]>(KEY, []);
}
