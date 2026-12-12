# PickMe follow-ups

Open items to come back to. Delete a line when it's done.

- [ ] Switch the restaurant voice (src/voice.ts) from Gemini to Claude, since we have Claude API credits. Keep Gemini as the fallback.
- [ ] Whop webhook: after the Netlify deploy, create it at https://YOUR-SITE.netlify.app/webhooks/whop and put the ws_ secret in WHOP_WEBHOOK_SECRET.
- [ ] Whop judges score API use: consider calling the Whop API to double-check a membership before turning a restaurant on (needs WHOP_API_KEY).
- [ ] Deploy to Netlify Server (see DEPLOY.md) and move the Sendblue webhook to the Netlify URL.
- [ ] Test String "Teach agent from website" with a real restaurant menu link.
- [ ] Set BOOKING_MODE=live only while filming, and cancel right after.
- [ ] Before submitting: make the GitHub repo public, check no keys were committed, rotate the keys shared in chat (Sendblue, Gemini, String).
