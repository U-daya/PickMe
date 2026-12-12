// Every group booking, kept for day-of follow-through and the restaurant results screen.
import { getJSON, setJSON } from "./store.js";

export type Booking = {
  id: string; sessionKey: string; groupId?: string; to?: string; // where to message the group
  merchantId: string; merchantName: string; address: string;
  date: string; dayName: string; time: string; rawTime: string; party: number; partyAtBooking: number;
  discountPct: number; pointsMultiplier: number; perk: string; slow: boolean;
  how: "bilt" | "demo" | "resy"; reservationId?: string; cancelled?: boolean;
  createdAt: string; reminderAt?: string; ratingAskedAt?: string; rating?: number;
  late?: string; notes: string[]; // what the group told the restaurant (headcount, running late)
  rivals: string[]; // restaurants it beat
  rounds: number; raises: number;
};

const KEY = "bookings";
export const listBookings = () => getJSON<Booking[]>(KEY, []);

export async function addBooking(b: Omit<Booking, "id" | "createdAt" | "notes">) {
  const list = await listBookings();
  const full: Booking = { ...b, id: Math.random().toString(36).slice(2, 10), createdAt: new Date().toISOString(), notes: [] };
  list.unshift(full);
  await setJSON(KEY, list.slice(0, 300));
  return full;
}

export async function updateBooking(id: string, fn: (b: Booking) => void) {
  const list = await listBookings();
  const b = list.find((x) => x.id === id);
  if (!b) return null;
  fn(b);
  await setJSON(KEY, list);
  return b;
}

// The group's most recent booking that hasn't been cancelled
export async function latestFor(sessionKey: string) {
  return (await listBookings()).find((b) => b.sessionKey === sessionKey && !b.cancelled) ?? null;
}
