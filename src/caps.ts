// Enforces each restaurant's "groups per night" limit.
import { getJSON, setJSON, k } from "./store.js";

const key = (merchantId: string, date: string) => `wins_${k(merchantId)}_${date}`;

export async function winsOn(merchantId: string, date: string): Promise<number> {
  return getJSON<number>(key(merchantId, date), 0);
}

export async function recordWin(merchantId: string, date: string) {
  await setJSON(key(merchantId, date), (await winsOn(merchantId, date)) + 1);
}

export async function removeWin(merchantId: string, date: string) {
  await setJSON(key(merchantId, date), Math.max(0, (await winsOn(merchantId, date)) - 1));
}
