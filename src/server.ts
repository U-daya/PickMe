// Local server (your laptop). On Netlify, netlify/server/index.ts runs the same app.
import { serve } from "@hono/node-server";
import { app } from "./app.js";

const port = Number(process.env.PORT ?? 3000);
serve({ fetch: app.fetch, port }, () => console.log(`PickMe on http://localhost:${port}  (dashboard: /dashboard)`));
