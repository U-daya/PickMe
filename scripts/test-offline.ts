// Offline end-to-end test: fake Bilt, fake Sendblue (a local server that records messages), AI off.
// Runs a whole group chat: preferences, dinner auction, vote, booking, follow-ups, a studio auction for a
// workout, results, and checks the pages and an image card. Run: npm run test:offline
import http from "node:http";
import fs from "node:fs";
import assert from "node:assert/strict";

const sent: any[] = [];
const srv = http.createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { res.setHeader("content-type", "application/json"); if (req.url?.includes("typing")) return res.end(JSON.stringify({ status: "ERROR", error_message: "not supported in group chats" })); sent.push({ path: req.url, ...JSON.parse(b || "{}") }); res.end("{}"); }); });
await new Promise<void>((r) => srv.listen(4555, r));
fs.rmSync("data/store", { recursive: true, force: true }); // clean slate
Object.assign(process.env, { TEST_FAKE_BILT: "1", AI: "off", STORAGE: "file", PUBLIC_URL: "http://cards.test", SENDBLUE_BASE_URL: "http://127.0.0.1:4555", SENDBLUE_FROM_NUMBER: "+15555550123", OFFER_VOICE: "off", BOOKING_MODE: "dry" });
const { handle } = await import("../src/bot.js");
const { results } = await import("../src/results.js");
const { getLive } = await import("../src/live.js");
const { app } = await import("../src/app.js");
const { listKeys } = await import("../src/store.js");

let h = 0;
const say = (from: string, text: string) => handle({ text, from, groupId: "grp1", participants: ["+1111", "+1222", "+1333", "+15555550123"], handle: "h" + h++, raw: {} });
const take = () => sent.splice(0).map((m) => String(m.content));
const has = (msgs: string[], re: RegExp, what: string) => assert.ok(msgs.some((m) => re.test(m)), `${what}\n  got: ${msgs.join("\n  | ")}`);
let passed = 0;
const step = async (name: string, fn: () => Promise<void>) => { await fn(); passed++; console.log(`ok  ${name}`); };

await step("preferences are saved", async () => {
  await say("+1111", "pickme I'm vegetarian, under $40"); await say("+1222", "no sushi please");
  await say("+1333", "pickme prefs"); has(take(), /vegetarian.*sushi/s, "prefs summary");
});
await step("restaurants offer and outbid each other", async () => {
  await say("+1111", "dinner tuesday, 6 of us?"); assert.equal(take().length, 0, "untagged chatter is ignored");
  await say("+1111", "@PickMe dinner tuesday, 6 of us?"); has(take(), /Reply yes/, "asks before bidding");
  await say("+1333", "yes"); const m = take();
  has(m, /^#1 /, "an offer"); has(m, /bidding/, "bidding note"); assert.ok((await getLive())!.raises > 0, "raises happened (shown on /live, not in the chat)"); assert.ok(!m.some((x) => /^↑/.test(x)), "no raise spam in the chat"); has(m, /^Final\. Vote/, "final board");
  const live = await getLive(); assert.equal(live?.status, "voting");
});
await step("the group votes and it books", async () => {
  await say("+1111", "1"); has(take(), /^\+1 .*\(1\/2\)/, "vote counted");
  await say("+1222", "1"); has(take(), /^You're in\. /, "booked");
});
await step("day-of follow-through", async () => {
  await say("+1333", "running late, like 15 mins"); has(take(), /running about 15 minutes late/, "late");
  await say("+1333", "we're 5"); has(take(), /table for 5/, "headcount");
  await say("+1222", "where are we going?"); has(take(), /maps\.apple\.com/, "recap");
});
await step("studios bid for a workout", async () => {
  await say("+1111", "pickme spin saturday, 3 of us"); has(take(), /Reply yes/, "studios lined up");
  await say("+1222", "yes"); const m = take();
  has(m, /\dx points \+/, "studio offer with points and perk");
  has(m, /bidding/, "studio auction starts");
  has(m, /FINAL OFFERS\n\d+ studios/, "studio final board");
  const live = await getLive(); assert.equal(live?.occasion, "workout"); assert.ok((live?.raises ?? 0) > 0, "live view shows studio raises");
  await say("+1111", "1"); await say("+1222", "1"); has(take(), /You're in \(demo\).*pts/s, "studio picked");
});
await step("100 places narrow down to 4 that compete", async () => {
  const { listMerchants, saveMerchants, DEFAULT_RULES } = await import("../src/merchants.js");
  const list = await listMerchants();
  const kinds = ["italian", "sushi", "steakhouse", "wine bar", "mexican", "korean"];
  for (let i = 0; i < 100; i++) list.push({ kind: "restaurant", id: "fake" + i, name: "Place " + i, short: kinds[i % 6], address: "x", area: ["Williamsburg", "Chelsea", "SoHo"][Math.floor(i / 6) % 3], active: true,
    rules: { ...DEFAULT_RULES, days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], minParty: 2 + (i % 5), discountPct: 5 + (i % 4) * 5, maxDiscountPct: 30, pointsMultiplier: 1 + (i % 3), maxPointsMultiplier: 5, capPerNight: 2, bidWith: "both", slowNights: ["Tue"] },
    tags: [kinds[i % 6]], stats: { offers: 0, wins: 0 } } as any);
  await saveMerchants(list);
  await say("+1222", "@pickme italian dinner thursday, 4 of us?"); has(take(), /^\d+ italian spots fit\. Where\?\n\n1  \w+\n2  \w+\n3  \w+\n4  Anywhere \(best rated\)$/, "asks where");
  await say("+1111", "anywhere"); const m = take();
  const offers = m.filter((x) => /^#\d /.test(x));
  assert.ok(offers.length >= 2 && offers.length <= 4, `2 to 4 offers, got ${offers.length}`);
  has(m, /^Final\./, "they competed");
  await say("+1111", "1"); await say("+1222", "1"); take();
});
await step("a named area only brings places from there", async () => {
  await say("+1333", "@PickMe dinner in williamsburg friday, 3 of us"); has(take(), /Reply yes/, "lined up");
  await say("+1111", "yes"); const m = take();
  const picks = m.filter((x) => /^#\d Place (\d+)/.test(x)).map((x) => +x.match(/Place (\d+)/)![1]);
  assert.ok(picks.length >= 2 && picks.every((n) => Math.floor(n / 6) % 3 === 0), `only Williamsburg places, got ${picks}`);
  await say("+1111", "1"); await say("+1222", "1"); take();
});
await step("answering Where? with a number picks that area", async () => {
  await say("+1333", "@PickMe italian dinner sunday, 4 of us"); const q = take().join("\n");
  const first = q.match(/\n1  (\w+)/)?.[1]; assert.ok(first, `asked where, got ${q}`);
  await say("+1222", "1"); const m = take();
  const picks = m.filter((x) => /^#\d Place (\d+)/.test(x)).map((x) => +x.match(/Place (\d+)/)![1]);
  const areaOf = (n: number) => ["Williamsburg", "Chelsea", "SoHo"][Math.floor(n / 6) % 3];
  assert.ok(picks.length >= 1 && picks.every((n) => areaOf(n) === first), `only ${first}, got ${picks}`);
  await say("+1111", "1"); await say("+1222", "1"); take();
});
await step("no group size: PickMe asks, a bare 3 means 3 people, changes restart it", async () => {
  await say("+1333", "@PickMe korean dinner monday"); has(take(), /^How many of you\?$/, "asks how many");
  await say("+1111", "3"); has(take(), /Where\?|Reply yes/, "goes on");
  assert.equal((await getLive())?.party, 3, "3 people, not pick #3");
  const goOn = async (prev: string[] = take()) => { const q = prev.join("\n"); if (/Where\?/.test(q)) await say("+1111", "anywhere"); else await say("+1111", "yes"); return take(); };
  await say("+1222", "@pickme make it tuesday"); let m = await goOn(); has(m, /^Final\./, "replanned for tuesday and they competed");
  assert.equal((await getLive())?.dayName, "Tue");
  await say("+1222", "4 of us"); m = take(); assert.ok(!m.some((x) => /^\+1 /.test(x)), "4 of us is not a vote");
  assert.equal((await getLive())?.party, 4, "party changed to 4");
  m = await goOn(m); has(m, /^Final\./, "competed again");
  await say("+1111", "1"); await say("+1222", "1"); has(take(), /^You're in/, "booked");
});
await step("results and rating", async () => {
  const r = await results(); assert.ok(r.total.groups >= 1); assert.ok(r.total.seats >= 5);
  const res = await app.request(`/api/bookings/${r.bookings[0].id}/rate`, { method: "POST" }); assert.equal(res.status, 200); take();
  await say("+1111", "5"); has(take(), /Thanks for rating/, "rating");
});
await step("pairing mirrors the chat with no phone numbers", async () => {
  await say("+1222", "@PickMe pair"); const code = take().join("\n").match(/Pairing code: (\d{4})/)?.[1]; assert.ok(code, "got a code");
  const post = (path: string, body: any) => app.request(path, { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });
  assert.equal((await post("/api/mirror/pair", { code: "0000" })).status, 400, "wrong code refused");
  assert.equal((await post("/api/mirror/pair", { code })).status, 200, "right code works");
  await say("+1333", "hey call me at 917 555 0199"); await say("+1111", "@PickMe sushi dinner friday"); take();
  const st = await (await app.request("/api/mirror")).json();
  assert.ok(st.paired && st.lines.length >= 3, "lines recorded");
  assert.deepEqual([...new Set(st.lines.filter((l: any) => l.who !== "PickMe").map((l: any) => l.who))], ["Friend 1", "Friend 2"]);
  assert.ok(st.lines.some((l: any) => l.who === "PickMe" && /How many/.test(l.text)), "PickMe replies mirrored");
  assert.ok(!JSON.stringify(st).match(/1333|1111|917 555/), "no phone numbers");
  await say("+1111", "3"); take();
  const friends = async () => (await post("/api/mirror/friends", {})).json();
  for (let i = 0; i < 6; i++) { const r = await friends(); if (r.error) break; }
  const last = take(); has(last, /^You're in/, "simulated friends carried it to a booking");
  await say("+1222", "@PickMe unpair"); has(take(), /Unpaired/, "unpaired");
  assert.equal((await (await app.request("/api/mirror")).json()).paired, false);
});
await step("pages, fonts, the try bar and an image card", async () => {
  assert.equal((await app.request("/live")).status, 302, "/live is gone");
  for (const p of ["/", "/dashboard"]) { const html = await (await app.request(p)).text(); assert.ok(html.includes("Click here to try PickMe"), `${p} has the try bar`); }
  const home = await (await app.request("/")).text();
  for (const real of ["Serafina", "Catch NY", "Standard Grill", "Meatpacking", "SABLE", "NONNA", "HOLLIS", "CREW"]) assert.ok(!home.includes(real), `home page mentions ${real}`);
  assert.equal((await app.request("/fonts/anton-400.woff2")).status, 200);
  const t = await (await app.request("/public/try")).json(); assert.ok(t.smsIos.startsWith("sms:+15555550123"));
  assert.ok((await (await app.request("/public/qr.svg")).text()).startsWith("<svg"));
  const card = (await listKeys("card_"))[0]?.slice(5);
  const res = await app.request(`/card/${card}.png`); assert.equal(res.headers.get("content-type"), "image/png");
});

console.log(`\n${passed} checks passed`);
srv.close(); process.exit(0);
