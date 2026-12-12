# Deploying PickMe to Netlify Server

Netlify Server runs `netlify/server/index.ts`, which starts the same Hono app you run locally.
The bot then runs 24/7 at a fixed URL, so no Cloudflare tunnel and no laptop needed.

## 1. Netlify account and CLI
1. Sign up at netlify.com and redeem the event coupon **NETLIFYNYU2026**.
2. `npm install -g netlify-cli` (needs version 27.17.0 or later for Netlify Server).
3. In this folder: `netlify login`, then `netlify init` (connect it to the GitHub repo U-daya/PickMe).
   `netlify init` also pulls Netlify's agent skills, so Claude Code can help if a setting needs changing.

## 2. Environment variables (Netlify dashboard, Site configuration, Environment variables)
Copy these from your `.env`:
- `SENDBLUE_API_KEY_ID`, `SENDBLUE_API_SECRET`, `SENDBLUE_FROM_NUMBER`, `SENDBLUE_BASE_URL`
- `BOOKING_MODE` (`dry` until you have tested a real booking)
- `GEMINI_API_KEY`
- `DASHBOARD_KEY` (make one up, so strangers can't edit deals)
- `WHOP_CHECKOUT_URL`, `WHOP_WEBHOOK_SECRET` (after Whop setup)
- `BILT_REFRESH_TOKEN`: open `tokens/bilt.json` and copy the `refresh_token` value.

After the first deploy, Netlify keeps the refreshed Bilt tokens in Netlify Blobs on its own.
If Bilt ever says "Session expired", run `npm run bilt:login` locally and paste the new refresh token.
Stop the local server while the Netlify one is live, so they don't fight over the same Bilt token.

## 3. Deploy
Run `npm install` first whenever package.json changed (the image cards need satori and @resvg/resvg-wasm).
If you update the card font, run `node scripts/build-card-fonts.mjs` to rebuild `src/card-fonts.ts`.
The scheduled function in `netlify/functions/followups.mts` deploys with the site and sends day-of reminders every 15 minutes.

`git push` (if connected to GitHub) or `netlify deploy --prod`.
Check: `https://YOUR-SITE.netlify.app/health` says "PickMe is running".

## 4. Point the webhooks at Netlify
- Sendblue, Webhooks, Inbound message: `https://YOUR-SITE.netlify.app/webhooks/sendblue`
- Whop, Developer, Webhooks: `https://YOUR-SITE.netlify.app/webhooks/whop`
  Events: membership activated, membership deactivated, payment succeeded.

## 5. Dashboard
`https://YOUR-SITE.netlify.app/dashboard?key=YOUR_DASHBOARD_KEY`

## Notes
- Netlify Server scales to zero after about 5 minutes idle, so the first message after a quiet spell can take a few seconds. Everything important lives in Netlify Blobs, so nothing is lost.
- Locally, the same data lives in `data/store/` (ignored by git).
