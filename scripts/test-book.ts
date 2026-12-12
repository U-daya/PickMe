// Real booking test: books one in-app slot, prints the result, then cancels it.
// Usage: npm run bilt:testbook -- 2026-12-15 2
import readline from "node:readline/promises";
import { getSlots, book, cancel } from "../src/bilt/dining.js";
import { callTool, closeBilt } from "../src/bilt/client.js";

const [date = "2026-12-15", party = "2"] = process.argv.slice(2);
const CATCH = "f9a07c00-8b95-4e6a-ac52-a7362cdafa25";

const slots = (await getSlots(CATCH, date, Number(party), "17:00", "22:00"))
  .filter((s) => s.bookableInApp && !s.requiresCard);
if (!slots.length) { console.log("No in-app slots without a card hold. Try another date."); process.exit(0); }
const slot = slots[0];
console.log(`Will book Catch NY ${date} ${slot.time} for ${party} (${slot.platform}), then cancel right away.`);

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ok = (await rl.question("Type YES to book for real: ")).trim();
rl.close();
if (ok !== "YES") { console.log("Cancelled. Nothing booked."); process.exit(0); }

const res = await book(CATCH, slot, Number(party), "Test booking, will cancel");
console.log("BOOK RESULT:", JSON.stringify(res, null, 2).slice(0, 2000));

let id = JSON.stringify(res).match(/"reservation_id"\s*:\s*"([^"]+)"/)?.[1];
if (!id) {
  const latest = await callTool("get_latest_reservations", {});
  const txt = JSON.stringify(latest);
  console.log("LATEST:", txt.slice(0, 1500));
  id = txt.match(/reservation_id\\?"\s*:\s*\\?"([^"\\]+)/)?.[1];
}
if (!id) { console.log("\nCould not find the reservation id. Cancel it in the Bilt app now!"); process.exit(1); }

const c = await cancel(id);
console.log("CANCEL RESULT:", JSON.stringify(c, null, 2).slice(0, 1000));
await closeBilt();
