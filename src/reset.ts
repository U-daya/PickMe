// Clean slate for demos: clears the feed, stats, nightly counts, group sessions, bookings, preferences, cards.
// Keeps restaurants, their deals, Whop status, String profiles and the Bilt sign-in.
import { listKeys, delKey, setJSON } from "./store.js";
import { listMerchants, saveMerchants } from "./merchants.js";

export async function resetDemo() {
  for (const prefix of ["session_", "wins_", "prefs_", "card_"]) for (const key of await listKeys(prefix)) await delKey(key);
  await setJSON("events", []);
  await setJSON("seen_handles", []);
  await setJSON("bookings", []);
  await setJSON("losses", []);
  await setJSON("live_auction", null);
  await setJSON("auctions", []);
  const list = await listMerchants();
  await saveMerchants(list.map((m) => ({ ...m, stats: { offers: 0, wins: 0 }, ratings: [] })));
}
