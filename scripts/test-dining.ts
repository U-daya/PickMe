// Search only. No booking. Saves raw results to docs/dining-sample.json
// Usage: npm run bilt:dining -- "italian" "Meatpacking District, New York" 2026-12-15 6
import fs from "node:fs";
import { callTool, closeBilt } from "../src/bilt/client.js";

const [query = "dinner for a group", area = "Meatpacking District, New York", date = "2026-12-15", party = "6"] =
  process.argv.slice(2);

function text(res: any) {
  const parts = (res?.content ?? []).filter((c: any) => c.type === "text").map((c: any) => c.text);
  const joined = parts.join("\n");
  try { return JSON.parse(joined); } catch { return joined; }
}

const out: any = { query, area, date, party: Number(party) };

console.log(`Searching "${query}" in ${area}...`);
const search = await callTool("omnisearch", { query, location_name: area, categories: ["DINING"], page_size: 8 });
out.search = search.structuredContent ?? text(search);
console.log(JSON.stringify(out.search, null, 2).slice(0, 3000));

// Find merchant_catalog_id values anywhere in the result
const ids = [...new Set((JSON.stringify(out.search).match(/"merchant_catalog_id"\s*:\s*"([^"]+)"/g) ?? [])
  .map((m) => m.split('"')[3]))].slice(0, 3);
console.log("\nIDs found:", ids);

out.availability = {};
for (const id of ids) {
  const res = await callTool("get_reservation_availability", {
    merchant_catalog_id: id,
    start_time: `${date}T17:00:00`,
    end_time: `${date}T22:00:00`,
    party_size: Number(party),
  });
  out.availability[id] = res.structuredContent ?? text(res);
  console.log(`\nAvailability for ${id}:`, JSON.stringify(out.availability[id]).slice(0, 800));
}

fs.writeFileSync("docs/dining-sample.json", JSON.stringify(out, null, 2));
console.log("\nSaved docs/dining-sample.json");
await closeBilt();
