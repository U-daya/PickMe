import "dotenv/config";
import fs from "node:fs";
import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { parseInbound } from "./chat/sendblue.js";
import { handle } from "./bot.js";

const app = new Hono();

app.get("/", (c) => c.text("Bilt Group Deals is running"));

app.post("/webhooks/sendblue", async (c) => {
  const secret = process.env.SENDBLUE_WEBHOOK_SECRET;
  if (secret && c.req.header("sb-signing-secret") !== secret) return c.text("forbidden", 403);

  const body = await c.req.json().catch(() => ({}));
  fs.mkdirSync("data", { recursive: true });
  fs.writeFileSync("data/last-webhook.json", JSON.stringify(body, null, 2)); // for debugging

  const msg = parseInbound(body);
  if (!msg) return c.json({ ok: true, ignored: true });
  console.log(`[in] ${msg.groupId ? "group " + msg.groupId : msg.from}: ${msg.text}`);

  handle(msg).catch((e) => console.error("[bot]", e.message));
  return c.json({ ok: true });
});

const port = Number(process.env.PORT ?? 3000);
serve({ fetch: app.fetch, port }, () => console.log(`Server on http://localhost:${port}`));
