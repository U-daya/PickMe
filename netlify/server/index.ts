// Netlify Server entry. Netlify runs this long-running Node server and sets PORT.
import { serve } from "@hono/node-server";
import { app } from "../../src/app.js";

serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3000) }, (info) => console.log(`PickMe on port ${info.port}`));
