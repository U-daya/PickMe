// All HTTP routes. Used by the local server and by Netlify Server.
import { mirrorState, claimCode, stopMirror } from "./mirror.js";
import "dotenv/config";
import fs from "node:fs";
import { Hono } from "hono";
import { parseInbound } from "./chat/sendblue.js";
import { handle } from "./bot.js";
import { listMerchants, updateMerchant, addMerchant, DEFAULT_RULES, type Rules } from "./merchants.js";
import { recentEvents, logEvent } from "./events.js";
import { verifyWhop, handleWhopEvent, markPendingJoin } from "./whop.js";
import { findRestaurant } from "./bilt/dining.js";
import { dashboardHtml } from "./dashboard.js";
import { readRestaurantSite } from "./string.js";
import { resetDemo } from "./reset.js";
import { landingHtml } from "./landing.js";
import { getLive, getAuctions } from "./live.js";
import { results } from "./results.js";
import { listBookings, updateBooking } from "./bookings.js";
import { runDue, sendReminder, askRating } from "./followups.js";
import { loadCard, renderCard } from "./card.js";
import { fontFile, tryLinks } from "./ui.js";
import QRCode from "qrcode";
import { startLogin, finishLogin, logout, whoIs, whopLoginOn, type Who } from "./whopauth.js";
import { returnHtml } from "./whopreturn.js";
import { importPlaces } from "./importer.js";
import { simulateNight, clearSimulation, simStatus } from "./simulate.js";

export const app = new Hono();

app.get("/", (c) => c.html(landingHtml));
app.get("/public/stats", async (c) => {
  const list = await listMerchants();
  return c.json({
    offers: list.reduce((n, m) => n + (m.stats?.offers ?? 0), 0),
    wins: list.reduce((n, m) => n + (m.stats?.wins ?? 0), 0),
    restaurants: list.filter((m) => m.active).length,
  });
});
app.get("/health", (c) => c.text("PickMe is running"));

// Self-hosted fonts (embedded in the build)
app.get("/fonts/:file", (c) => {
  const buf = fontFile(c.req.param("file").replace(/\.woff2$/, ""));
  if (!buf) return c.text("not found", 404);
  return new Response(buf, { headers: { "Content-Type": "font/woff2", "Cache-Control": "public, max-age=31536000, immutable" } });
});

// The "Click here to try PickMe" bar: the text link on phones, a QR code on laptops
app.get("/public/try", (c) => c.json(tryLinks()));
app.get("/try", (c) => { const t = tryLinks(); return t.number ? c.redirect(t.smsIos) : c.redirect("/"); });
app.get("/public/qr.svg", async (c) => {
  const t = tryLinks();
  const svg = await QRCode.toString(t.number ? t.smsIos : "https://pickme.example", { type: "svg", margin: 1, color: { dark: "#111111", light: "#FFFFFF" } });
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=3600" } });
});
app.get("/dashboard", (c) => c.html(dashboardHtml));
app.get("/live", (c) => c.redirect("/")); // the old big-screen page was removed; the dashboard shows the auction

// Offer cards as PNGs. Sendblue fetches these when the bot sends an image.
app.get("/card/:file", async (c) => {
  const id = c.req.param("file").replace(/\.png$/, "");
  const data = await loadCard(id);
  if (!data) return c.text("not found", 404);
  try {
    const png = await renderCard(data);
    return new Response(Buffer.from(png), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" } });
  } catch (e: any) {
    console.error("[card]", e.message);
    return c.text("card failed", 500);
  }
});

// Called by the scheduled function every 15 minutes (day-of reminders, next-day ratings)
app.post("/internal/followups", async (c) => {
  const need = process.env.DASHBOARD_KEY;
  if (need && c.req.header("x-dashboard-key") !== need) return c.text("forbidden", 403);
  return c.json({ done: await runDue() });
});

// ---- iMessage (Sendblue) ----
app.post("/webhooks/sendblue", async (c) => {
  const secret = process.env.SENDBLUE_WEBHOOK_SECRET;
  if (secret && c.req.header("sb-signing-secret") !== secret) return c.text("forbidden", 403);
  const body = await c.req.json().catch(() => ({}));
  try { fs.mkdirSync("data", { recursive: true }); fs.writeFileSync("data/last-webhook.json", JSON.stringify(body, null, 2)); } catch { /* read-only in production */ }
  const msg = parseInbound(body);
  if (!msg) return c.json({ ok: true, ignored: true });
  console.log(`[in] ${msg.groupId ? "group " + msg.groupId : msg.from}: ${msg.text}`);
  handle(msg).catch((e) => console.error("[bot]", e.message)); // answer Sendblue fast, work in the background
  return c.json({ ok: true });
});

// ---- Whop ----
app.post("/webhooks/whop", async (c) => {
  const raw = await c.req.text();
  const headers = Object.fromEntries([...c.req.raw.headers.entries()]);
  if (!verifyWhop(raw, headers)) return c.text("bad signature", 401);
  let event: any = {};
  try { event = JSON.parse(raw); } catch { return c.text("bad json", 400); }
  const result = await handleWhopEvent(event);
  console.log("[whop]", event?.type, result.note);
  return c.json(result);
});

// ---- Dashboard API ----
// ---- Sign in with Whop ----
app.get("/auth/whop", (c) => startLogin(c));
app.get("/auth/whop/callback", (c) => finishLogin(c));
app.get("/auth/logout", (c) => logout(c));
app.get("/auth/me", (c) => { const w = whoIs(c); return c.json({ me: w && w.email ? w : w ? { admin: true, email: "" } : null, whopLogin: whopLoginOn() }); });
// Where embedded Whop checkout lands after paying (display only: the payment.succeeded webhook does the unlock)
app.get("/whop/return", (c) => c.html(returnHtml));

// The dashboard key or a Whop admin sees everything. A restaurant owner signed in with Whop sees only their own places.
const WHO = new WeakMap<Request, Who>();
const who = (c: any) => WHO.get(c.req.raw)!;
const ADMIN_ONLY = [/^\/api\/mirror/, /^\/api\/sim/, /^\/api\/auctions/, /^\/api\/import/, /^\/api\/reset/, /^\/api\/bookings/, /^\/api\/followups/, /^\/api\/live/, /^\/api\/results/];
const guard = async (c: any, next: any) => {
  const w = whoIs(c);
  if (!w) return c.json({ error: "Sign in with Whop or use the dashboard key" }, 401);
  if (!w.admin && ADMIN_ONLY.some((r) => r.test(c.req.path))) return c.json({ error: "Owners can only see their own restaurant" }, 403);
  const id = c.req.path.match(/^\/api\/merchants\/([^/]+)/)?.[1];
  if (!w.admin && id) {
    const m = (await listMerchants()).find((x) => x.id === decodeURIComponent(id));
    if (m && m.whop?.email?.toLowerCase() !== w.email) return c.json({ error: "That isn't your restaurant" }, 403);
  }
  WHO.set(c.req.raw, w);
  await next();
};
app.use("/api/*", guard);

app.get("/api/live", async (c) => c.json(await getLive()));
// Every recent group (newest first) with the event log, for the group tabs and the customer view
app.get("/api/auctions", async (c) => c.json({ auctions: await getAuctions(), events: await recentEvents(), sim: await simStatus() }));
// Demo mode: made-up groups across the real places. No Bilt, no AI, no bookings, no texts.
app.post("/api/sim/start", async (c) => c.json(await simulateNight(8)));
app.get("/api/mirror", async (c) => c.json(await mirrorState()));
app.post("/api/mirror/pair", async (c) => { const b = await c.req.json().catch(() => ({})); return (await claimCode(String(b.code ?? "").trim())) ? c.json({ ok: true }) : c.json({ error: "That code didn't work. Text @PickMe pair for a new one." }, 400); });
app.post("/api/mirror/friends", async (c) => { const { simulateFriends } = await import("./bot.js"); const r = await simulateFriends(); return r.ok ? c.json(r) : c.json({ error: r.did }, 400); });
app.post("/api/mirror/stop", async (c) => { await stopMirror(); return c.json({ ok: true }); });
app.post("/api/sim/clear", async (c) => { await clearSimulation(); return c.json({ ok: true }); });
app.get("/api/results", async (c) => c.json(await results()));
// Owners never see rival names: swap any other place's name in event text for "a rival"
function hideRivals(events: { text: string }[], all: { id: string; name: string }[], mine: Set<string>) {
  const rivals = all.filter((m) => !mine.has(m.id) && m.name.length > 2).map((m) => m.name).sort((a, b) => b.length - a.length);
  return events.map((e) => {
    let text = e.text;
    for (const n of rivals) if (text.includes(n)) text = text.split(n).join("a rival");
    return text === e.text ? e : { ...e, text };
  });
}

// Owner-safe view of the live auction and results: only their own places by name, rivals unnamed.
// An admin can pass ?id= to see any place the way its owner does.
app.get("/api/mine", async (c) => {
  const w = who(c);
  const all = await listMerchants();
  const mine = w.admin ? all.filter((m) => m.id === c.req.query("id")) : all.filter((m) => m.whop?.email?.toLowerCase() === w.email);
  const names = new Set(mine.map((m) => m.name));
  const ids = new Set(mine.map((m) => m.id));
  const r = await results();
  // The latest group this place bid for (it may not be the newest group overall)
  const live = (await getAuctions()).find((a) => a.bids.some((b) => names.has(b.name))) ?? (await getLive());
  let liveOut: any = null;
  if (live) {
    const inIt = live.bids.some((b) => names.has(b.name));
    let n = 0;
    liveOut = {
      id: live.id, status: live.status, round: live.round, party: live.party, dayName: live.dayName, raises: live.raises,
      startedAt: live.startedAt, in: inIt, winner: live.winner,
      bids: inIt ? live.bids.map((b) => names.has(b.name) ? { ...b, me: true } : w.admin ? { ...b, me: false } : { ...b, name: "Rival " + "ABCDEFG"[n++], reason: undefined, me: false }) : [], // the admin sees real names; owners never see rivals
    };
  }
  return c.json({ live: liveOut, rows: r.rows.filter((x) => ids.has(x.id)), bookings: r.bookings.filter((b) => ids.has(b.merchantId)), losses: r.losses.filter((l) => ids.has(l.merchantId)).map((l) => (w.admin ? l : { ...l, winner: "Another place" })), pricing: r.pricing,
    events: ((evs) => (w.admin ? evs : hideRivals(evs, all, ids)))((await recentEvents()).filter((e) => e.merchantId && ids.has(e.merchantId)).slice(0, 80)) });
});

// Audit log: every event, newest first. Owners get their own places; an admin gets everything, or one place with ?id=
app.get("/api/audit", async (c) => {
  const w = who(c);
  const all = await listMerchants();
  const id = c.req.query("id");
  const ids = w.admin ? (id ? new Set([id]) : null) : new Set(all.filter((m) => m.whop?.email?.toLowerCase() === w.email).map((m) => m.id));
  const names = Object.fromEntries(all.map((m) => [m.id, m.name]));
  const events = (await recentEvents()).filter((e) => !ids || (e.merchantId && ids.has(e.merchantId)));
  const shown = w.admin ? events : hideRivals(events, all, ids!);
  return c.json({ events: shown.map((e: any) => ({ ...e, place: e.merchantId ? names[e.merchantId] : undefined })) });
});
app.post("/api/followups/run", async (c) => c.json({ done: await runDue() }));
// Demo buttons: send the day-of reminder or the rating question now instead of waiting for the schedule
app.post("/api/bookings/:id/:action", async (c) => {
  const b = (await listBookings()).find((x) => x.id === c.req.param("id"));
  if (!b) return c.json({ error: "Booking not found" }, 404);
  const action = c.req.param("action");
  if (action === "remind") await sendReminder(b);
  else if (action === "rate") await askRating(b);
  else if (action === "cancel") await updateBooking(b.id, (x) => { x.cancelled = true; });
  else return c.json({ error: "Unknown action" }, 400);
  return c.json({ ok: true });
});

app.get("/api/state", async (c) => {
  const w = who(c);
  let merchants = await listMerchants(), events = await recentEvents();
  if (!w.admin) {
    merchants = merchants.filter((m) => m.whop?.email?.toLowerCase() === w.email);
    const mine = new Set(merchants.map((m) => m.id));
    events = events.filter((e) => e.merchantId && mine.has(e.merchantId));
  }
  events = events.slice(0, 80);
  return c.json({
    merchants, events, me: w,
    bookingMode: process.env.BOOKING_MODE === "live" ? "live" : "dry",
    whopCheckout: process.env.WHOP_CHECKOUT_URL ?? null,
    whopPlan: process.env.WHOP_PLAN_ID ?? null,
  });
});

const clampInt = (v: any, lo: number, hi: number, d: number) => Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.round(+v))) : d;
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

app.patch("/api/merchants/:id", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  // Owners turn their agent on by paying on Whop; only the payment webhook (or an admin) can switch an unpaid agent on
  if (!who(c).admin && body.active === true) {
    const cur = (await listMerchants()).find((x) => x.id === c.req.param("id"));
    if (cur?.whop?.status !== "active") return c.json({ error: "Join with Whop to turn your agent on" }, 402);
  }
  let before: any = null;
  const m = await updateMerchant(c.req.param("id"), (x) => {
    before = { ...x.rules, tags: x.tags };
    if (typeof body.active === "boolean") x.active = body.active;
    if (Array.isArray(body.tags)) x.tags = body.tags.filter((t: any) => typeof t === "string" && t.trim()).map((t: string) => t.trim().toLowerCase().slice(0, 30)).slice(0, 12);
    if (body.rules) {
      const r: Partial<Rules> = body.rules;
      const prev = x.rules; // keep the old maxes when only some rules are sent
      x.rules = {
        days: Array.isArray(r.days) ? r.days.filter((d) => DAYS.includes(d)) : x.rules.days,
        minParty: clampInt(r.minParty, 2, 20, x.rules.minParty),
        discountPct: clampInt(r.discountPct, 0, 50, x.rules.discountPct),
        perk: typeof r.perk === "string" && r.perk.trim() ? r.perk.trim().slice(0, 80) : x.rules.perk,
        pointsMultiplier: clampInt(r.pointsMultiplier, 1, 10, x.rules.pointsMultiplier),
        capPerNight: clampInt(r.capPerNight, 1, 10, x.rules.capPerNight),
        bidWith: ["discount", "points", "both"].includes(r.bidWith as string) ? r.bidWith : x.rules.bidWith,
        slowNights: Array.isArray(r.slowNights) ? r.slowNights.filter((d) => DAYS.includes(d)) : x.rules.slowNights,
      };
      // Points ceiling can't be below the starting multiplier
      x.rules.maxPointsMultiplier = Math.max(x.rules.pointsMultiplier, clampInt(r.maxPointsMultiplier, 1, 10, prev.maxPointsMultiplier ?? x.rules.pointsMultiplier));
      // The negotiation ceiling can't be below the starting discount
      const max = clampInt(r.maxDiscountPct, 0, 60, prev.maxDiscountPct ?? x.rules.discountPct + 5);
      x.rules.maxDiscountPct = Math.max(max, x.rules.discountPct);
    }
  });
  if (!m) return c.json({ error: "Restaurant not found" }, 404);
  if (body.rules && before) {
    const label: Record<string, [string, string]> = { discountPct: ["Starting discount", "%"], maxDiscountPct: ["Max discount", "%"], pointsMultiplier: ["Starting points", "x"], maxPointsMultiplier: ["Max points", "x"], minParty: ["Smallest group", ""], capPerNight: ["Groups per night", ""], perk: ["Perk", ""], bidWith: ["Raises with", ""], days: ["Open nights", ""], slowNights: ["Slow nights", ""] };
    const show = (v: any, u: string) => Array.isArray(v) ? (v.join(", ") || "none") : v + u;
    const changes = Object.entries(label).filter(([k]) => JSON.stringify((before as any)[k]) !== JSON.stringify((m.rules as any)[k]))
      .map(([k, [name, u]]) => `${name} ${show((before as any)[k], u)} to ${show((m.rules as any)[k], u)}`);
    if (changes.length) await logEvent({ type: "change", merchantId: m.id, text: `${who(c).admin ? "Admin" : "Owner"} changed ${changes.join("; ")}` });
  }
  if (typeof body.active === "boolean") await logEvent({ type: "info", merchantId: m.id, text: `${m.name} ${m.active ? "turned its agent on" : "turned its agent off"}` });
  return c.json(m);
});

app.post("/api/merchants", async (c) => {
  const { name } = await c.req.json().catch(() => ({}));
  if (!name || typeof name !== "string") return c.json({ error: "Type a restaurant name" }, 400);
  try {
    const r = await findRestaurant(name.trim());
    if (!r) return c.json({ error: `Couldn't find "${name}" on Bilt. Check the spelling.` }, 404);
    const m = await addMerchant({
      id: r.id, name: r.name, short: r.description?.slice(0, 40) ?? "restaurant", address: r.street ?? "Meatpacking",
      active: false, rules: { ...DEFAULT_RULES },
      ...(who(c).admin ? {} : { whop: { email: who(c).email } }),
    });
    await logEvent({ type: "info", merchantId: m.id, text: `${m.name} was added to PickMe` });
    return c.json(m);
  } catch (e: any) {
    return c.json({ error: `Bilt lookup failed: ${e.message}` }, 502);
  }
});

app.post("/api/merchants/:id/join", async (c) => {
  let { email } = await c.req.json().catch(() => ({}));
  if (!who(c).admin) email = who(c).email;
  const id = c.req.param("id");
  const m = await updateMerchant(id, (x) => { x.whop = { ...x.whop, email: email || x.whop?.email }; });
  if (!m) return c.json({ error: "Restaurant not found" }, 404);
  await markPendingJoin(id, email);
  const base = process.env.WHOP_CHECKOUT_URL;
  let checkoutUrl: string | null = null;
  if (base) {
    const u = new URL(base);
    if (email) u.searchParams.set("email", email);
    u.searchParams.set("metadata[merchant_id]", id);
    checkoutUrl = u.toString();
  }
  return c.json({ checkoutUrl, plan: process.env.WHOP_PLAN_ID ?? null });
});

// String: build the agent from the restaurant's real website
app.post("/api/merchants/:id/onboard", async (c) => {
  const { url } = await c.req.json().catch(() => ({}));
  if (!url || typeof url !== "string") return c.json({ error: "Paste the restaurant's website or menu link" }, 400);
  try {
    const profile = await readRestaurantSite(url.trim());
    const m = await updateMerchant(c.req.param("id"), (x) => {
      x.profile = profile;
      if (profile.cuisine) x.short = profile.cuisine;
    });
    if (!m) return c.json({ error: "Restaurant not found" }, 404);
    await logEvent({ type: "info", merchantId: m.id, text: `String read ${m.name}'s website: ${profile.dishes.length} signature dishes${profile.entreePrice ? `, mains about $${profile.entreePrice}` : ""}` });
    return c.json(m);
  } catch (e: any) {
    return c.json({ error: e.message }, 502);
  }
});

// Admin: fill PickMe with real Bilt restaurants (Meatpacking and nearby), each with its own deal
app.post("/api/import", async (c) => {
  try { return c.json(await importPlaces()); }
  catch (e: any) { return c.json({ error: `Bilt search failed: ${e.message}` }, 502); }
});

app.post("/api/reset", async (c) => {
  await resetDemo();
  return c.json({ ok: true });
});
