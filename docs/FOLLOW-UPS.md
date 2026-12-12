# PickMe follow-ups

Open items. Delete a line when it's done.

## Open
- [ ] `npm install`, `netlify deploy --prod`, then test the new features in the iMessage group (steps in HANDOFF.md).
- [ ] Commit and push (the auction and the new features are both still uncommitted).
- [ ] Check the image cards arrive in iMessage. If not, look for "[card]" or "[sendblue] image send failed" in the Netlify logs.
- [ ] Test "spin saturday, 3 of us" against real Bilt fitness data; adjust field names in src/fitness.ts if no classes come back.
- [ ] Check the restaurant tags (vegetarian options and so on) on the dashboard.
- [ ] Confirm the scheduled follow-ups function shows up in Netlify (Functions tab) after deploy.
- [ ] Check how real Gemini's bidding reasons read on the dashboard; tweak the prompt in src/negotiate.ts if needed.
- [ ] Optional: use Claude instead of Gemini. Set AI_PROVIDER=claude and ANTHROPIC_API_KEY in .env and in Netlify env vars (Gemini stays as backup).
- [ ] Optional: call the Whop API to double-check a membership before turning a restaurant on (needs WHOP_API_KEY).
- [ ] Set BOOKING_MODE=live only while filming, and cancel right after.
- [ ] Before submitting: make the GitHub repo public, check no keys were committed, rotate the keys shared in chat (Sendblue, Gemini, String, Whop webhook secret).

## Done
- [x] Automatic auction deployed and tested in the group (Saturday).
- [x] Group preferences, points bidding, slow-night mode, day-of follow-through, drinks/brunch/workouts, image cards, live auction view, results screen, new landing page with the business model (built Saturday afternoon, tested offline).
- [x] Deployed to Netlify Server (https://pickme-bilt.netlify.app), project set to Public.
- [x] Sendblue and Whop webhooks point to the Netlify URL.
- [x] String "Teach agent from website" tested with a real page (OpenTable, Catch NY).
- [x] AI helper supports Claude (AI_PROVIDER=claude) with Gemini as backup.
