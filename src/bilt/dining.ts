// Clean wrappers around Bilt dining tools.
import { callTool } from "./client.js";

export type Restaurant = {
  id: string; // merchant_catalog_id
  name: string;
  description?: string;
  street?: string;
  neighborhood?: string;
  why?: string[];
};

export type Slot = {
  time: string;      // "9:30 PM"
  rawTime: string;   // "21:30:00"
  rawDate: string;   // "2026-12-15"
  platform: string;  // "sevenrooms" | "open_table" | "resy"
  typeId?: string;
  bookableInApp: boolean;
  bookingUrl?: string;
  requiresCard?: boolean;
};

function payload(res: any): any {
  if (res?.structuredContent) return res.structuredContent;
  const text = (res?.content ?? []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("\n");
  try { return JSON.parse(text); } catch { return { raw: text }; }
}

export async function searchRestaurants(query: string, area: string, limit = 8): Promise<Restaurant[]> {
  const p = payload(await callTool("omnisearch", { query, location_name: area, categories: ["DINING"], page_size: limit }));
  return (p?.data?.merchants ?? []).map((m: any) => ({
    id: m.merchant_catalog_id,
    name: m.name,
    description: m.description,
    street: m.address?.street,
    neighborhood: m.address?.neighborhood,
    why: m.ranking?.why,
  }));
}

export async function getSlots(id: string, date: string, partySize: number, from = "17:00", to = "22:00"): Promise<Slot[]> {
  if (process.env.TEST_FAKE_BILT === "1") return fakeSlots(id, date); // offline tests only
  const p = payload(await callTool("get_reservation_availability", {
    merchant_catalog_id: id,
    start_time: `${date}T${from}:00`,
    end_time: `${date}T${to}:00`,
    party_size: partySize,
  }));
  const info = p?.data?.platform_info ?? {};
  return (p?.data?.available_reservations ?? []).map((s: any) => ({
    time: s.time,
    rawTime: s.raw_time,
    rawDate: s.raw_date,
    platform: s.platform,
    typeId: s.type_id,
    bookableInApp: info[s.platform]?.booking_method === "api",
    bookingUrl: s.booking_url ?? p?.data?.booking_url,
    requiresCard: s.requires_credit_card,
  }));
}

// Real booking. No confirm step on Bilt's side: only call after the group picks.
export async function book(id: string, slot: Slot, partySize: number, notes?: string) {
  const p = payload(await callTool("make_reservation", {
    merchant_catalog_id: id,
    platform: slot.platform,
    party_size: partySize,
    reservation_date: slot.rawDate,
    reservation_time: slot.rawTime,
    type_id: slot.typeId ?? null,
    notes: notes ?? null,
  }));
  return p;
}

export async function cancel(reservationId: string) {
  return payload(await callTool("cancel_dining_reservation", { reservation_id: reservationId }));
}

export async function findRestaurant(name: string, area = "Meatpacking District, New York"): Promise<Restaurant | null> {
  const p = payload(await callTool("get_restaurant_by_name", { name, location_name: area, result_limit: 1 }));
  const found = JSON.stringify(p);
  const id = found.match(/"merchant_catalog_id"\s*:\s*"([^"]+)"/)?.[1];
  if (!id) return null;
  const m = p?.data?.merchants?.[0] ?? p?.data?.merchant ?? p?.data?.restaurants?.[0] ?? p?.data ?? {};
  return {
    id,
    name: m.name ?? name,
    description: m.description,
    street: m.address?.street,
    neighborhood: m.address?.neighborhood,
  };
}

// Offline tests only (TEST_FAKE_BILT=1): replays real availability saved in docs/dining-sample.json.
import fs from "node:fs";
function fakeSlots(id: string, date: string): Slot[] {
  const sample = JSON.parse(fs.readFileSync("docs/dining-sample.json", "utf8"));
  const p = sample.availability?.[id] ?? { data: { available_reservations: [{ time: "7:30 PM", raw_time: "19:30:00", raw_date: date, platform: "sevenrooms" }], platform_info: { sevenrooms: { booking_method: "api" } } } };
  const info = p?.data?.platform_info ?? {};
  return (p?.data?.available_reservations ?? []).map((s: any) => ({
    time: s.time, rawTime: s.raw_time, rawDate: date, platform: s.platform,
    bookableInApp: info[s.platform]?.booking_method === "api", bookingUrl: s.booking_url,
  }));
}
