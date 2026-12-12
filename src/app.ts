// All HTTP routes. Used by the local server and by Netlify Server.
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
import { liveHtml } from "./livepage.js";
import { getLive } from "./live.js";
import { results } from "./results.js";
import { listBookings, updateBooking } from "./bookings.js";
import { runDue, sendReminder, askRating } from "./followups.js";
import { loadCard, renderCard } from "./card.js";
import { fontFile, tryLinks } from "./ui.js";
import QRCode from "qrcode";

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
app.get("/live", (c) => c.html(liveHtml)); // big-screen auction view for demos and the video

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
const guard = async (c: any, next: any) => {
  const need = process.env.DASHBOARD_KEY;
  if (need && c.req.header("x-dashboard-key") !== need) return c.json({ error: "Wrong dashboard key" }, 401);
  await next();
};
app.use("/api/*", guard);

app.get("/api/live", async (c) => c.json(await getLive()));
app.get("/api/results", async (c) => c.json(await results()));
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

app.get("/api/state", async (c) => c.json({
  merchants: await listMerchants(),
  events: await recentEvents(),
  bookingMode: process.env.BOOKING_MODE === "live" ? "live" : "dry",
  whopCheckout: process.env.WHOP_CHECKOUT_URL ?? null,
}));

const clampInt = (v: any, lo: number, hi: number, d: number) => Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.round(+v))) : d;
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

app.patch("/api/merchants/:id", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const m = await updateMerchant(c.req.param("id"), (x) => {
    if (typeof body.active === "boolean") x.active = body.active;
    if (Array.isArray(body.tags)) x.tags = body.tags.filter((t: any) => typeof t === "string" && t.trim()).map((t: string) => t.trim().toLowerCase().slice(0, 30)).slice(0, 12);
    if (body.rules) {
      const r: Partial<Rules> = body.rules;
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
      x.rules.maxPointsMultiplier = Math.max(x.rules.pointsMultiplier, clampInt(r.maxPointsMultiplier, 1, 10, x.rules.maxPointsMultiplier ?? x.rules.pointsMultiplier));
      // The negotiation ceiling can't be below the starting discount
      const max = clampInt(r.maxDiscountPct, 0, 60, x.rules.maxDiscountPct ?? x.rules.discountPct + 5);
      x.rules.maxDiscountPct = Math.max(max, x.rules.discountPct);
    }
  });
  if (!m) return c.json({ error: "Restaurant not found" }, 404);
  if (typeof body.active === "boolean") await logEvent({ type: "info", merchantId: m.id, text: `${m.name} ${m.active ? "turned its agent on" : "turned its agent off"}` });
  return c.json(m);
});

app.post("/api/merchants", async (c) => {
  const { name } = await c.req.json().catch(() => ({}));
  if (!name || typeof name !== "string") return c.json({ error: "Type a restaurant name" }, 400);
  try {
    const r = await findRestaurant(name.trim());
    if (!r) return c.json({ error: `Couldn't find "${name}" on Bilt in Meatpacking. Check the spelling.` }, 404);
    const m = await addMerchant({
      id: r.id, name: r.name, short: r.description?.slice(0, 40) ?? "restaurant", address: r.street ?? "Meatpacking",
      active: false, rules: { ...DEFAULT_RULES },
    });
    await logEvent({ type: "info", merchantId: m.id, text: `${m.name} was added to PickMe` });
    return c.json(m);
  } catch (e: any) {
    return c.json({ error: `Bilt lookup failed: ${e.message}` }, 502);
  }
});

app.post("/api/merchants/:id/join", async (c) => {
  const { email } = await c.req.json().catch(() => ({}));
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
  return c.json({ checkoutUrl });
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

app.post("/api/reset", async (c) => {
  await resetDemo();
  return c.json({ ok: true });
});
