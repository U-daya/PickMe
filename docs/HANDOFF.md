# PickMe handoff (for Claude on Udaya's other account)

Paste this whole file into a new chat so Claude has the full context.

## CURRENT STATUS (Saturday Dec 12, late night): start here
- The full redesign from `docs/MASTER-PROMPT.md` is done on the **`fomo-redesign` branch**. Not merged, not pushed, not deployed.
- Branches: `main` (features, old look), `design-3d` (pyramid version), `fomo-redesign` (golden ticket, newest). To go back: `git checkout design-3d` or `git checkout main`. To keep it: `git checkout main`, then `git merge fomo-redesign`.
- Offline test: `npm run test:offline` (fake Bilt and Sendblue, no AI). 7 checks pass: preferences, restaurant auction, vote and booking, day-of follow-ups, studio auction, results and rating, pages and cards.
- Still NOT tested with real Bilt, Sendblue or Gemini.
- Next steps, in order:
  1. `npm install` (new font packages and qrcode; old Sora, Unbounded and Bricolage packages removed)
  2. `netlify deploy` (preview link, live site untouched). Scroll the home page on your phone.
  3. In the iMessage group: `dinner tuesday, 6 of us?` and `spin saturday, 3 of us`. Check the cards, raises and `/live?key=...`.
  4. If happy: `git push -u origin fomo-redesign`, merge into main, `netlify deploy --prod`.

## Redesign (fomo-redesign branch)
- **Look**: red hero, a 3D golden ticket (three.js) that tilts with the mouse and flips per "How it works" step, iMessage-exact chat bubbles, a split-flap "Tonight" board, places and pricing, FAQ. Fonts: Anton, Inter Tight, DM Mono (`src/font-data.ts`, built by `scripts/build-card-fonts.mjs`).
- **No real names on visitor pages**: the home page uses made-up places (Sable, Nonna Vee, Hollis Bar, Rhythm Ride, Hudson Barre...). The ticket has no numbers. The dashboard and /live show real data from Bilt.
- **Try bar** on every page (`src/ui.ts`): "Click here to try PickMe". On a phone it opens a text to the PickMe number; on a laptop it shows a QR code (`/public/qr.svg`).
- **Dashboard and /live** restyled (dark board, iMessage feed). **Image cards** restyled (offer, final board, golden-ticket booking).
- **Studios bid too** (`src/studios.ts`, `src/fitness.ts`, `src/bot.ts`): for workouts, each studio opens with Bilt points plus its own perk, then studios see each other's offers and raise points within their owners' limits, using the same auction engine as restaurants. Raises are posted in the chat, shown on /live and in the dashboard feed.
- Design check: the impeccable detector is clean except three on purpose: the giant tone-on-tone background word in the hero, the pinned full-screen "How it works" section, and the Live/Waiting status pill on /live.

## Earlier status (Saturday 1:00pm)
- The automatic auction was deployed and tested, but **never committed** (git log still ends at "Deployed to Netlify Server").
- A big feature round was added on top of it (list below). It **type-checks and passes an offline end-to-end test** (fake Bilt, fake Sendblue, no AI), but it is **NOT deployed, NOT committed, and NOT tested with real Bilt, Sendblue or Gemini** yet.
- The old versions of every changed file are in `backup-before-new-features/` (ignored by git).
- Next steps, in order:
  1. `npm install` (adds satori, @resvg/resvg-wasm and @fontsource/bricolage-grotesque for the image cards)
  2. `netlify deploy --prod`
  3. Test in the iMessage group: `pickme I'm vegetarian, under $40`, then `dinner tuesday, 6 of us?`. Check that offer images show up, the auction raises points as well as discounts, and `/live?key=...` updates. Vote, then try `running late`, `we're 5`, `where are we going`.
  4. On the dashboard, press "Send day-of reminder" and "Ask for rating" on the booking, then reply `5` in the group.
  5. Try `spin saturday, 3 of us` (reads real Bilt fitness classes for the first time; see notes below).
  6. `git add .`, `git commit -m "Auction, preferences, points bidding, slow nights, follow-ups, cards, results"`, `git push`

## New features (Saturday afternoon)
- **Group preferences** (`src/prefs.ts`): "pickme I'm vegetarian, no sushi, under $50". Saved per friend per group. Offers are matched and say "Good for your group" / "Heads up". A restaurant is skipped only if its main cuisine is something the group said no to. "pickme prefs" shows the list, "pickme clear prefs" clears it.
- **Points bidding** (`src/negotiate.ts`): each restaurant bids with discount, Bilt points, or both (dashboard "Agent bids with" and "Most points multiplier"). 1 extra x of points counts as about 2% off. Seed: Catch NY both, Standard Grill points only, Serafina discount only.
- **Slow-night mode**: owners pick slow nights. On those nights the agent can go to its full limits; on other nights it stops halfway.
- **Day-of follow-through** (`src/followups.ts`, `src/bookings.ts`): reminder 3 hours before (address, map link, "still 6 of you?"), "running late", "we're 5", "where are we going", next-day rating 1 to 5. A Netlify scheduled function (`netlify/functions/followups.mts`) runs it every 15 minutes; the dashboard has buttons to send them right away for the demo.
- **Drinks, lunch, brunch** use the right time windows. **Group workouts** (`src/fitness.ts`) find classes near Meatpacking with room for the whole group; the group votes; live mode books the organizer's seat with points and tells everyone else to book theirs.
- **Offer cards as images** (`src/card.ts`): opening offers, the final leaderboard and the booking are sent as PNG cards with the text. If a card fails, plain text still goes out. Previews: `docs/card-previews/`.
- **Live auction view**: `/live?key=DASHBOARD_KEY` (big screen for the video) and a live card on the dashboard.
- **Results screen** (`src/results.ts`): groups booked, seats filled, seats on slow nights, estimated revenue, PickMe fee, ratings, plus recent bookings.
- **Landing page**: features, business model (Starter free + $2 per diner; Pro $29.99/month on Whop + $1 per diner), FAQ.
- Final board message now includes a stat like "3 restaurants, 3 raises, 5 seconds".

## Design pass (Saturday 1 to 2pm)
- All design work is on the **`design-3d` branch** (commit 4f3a9b3). `main` is unchanged at d820b80 (features, no design pass). To go back: `git checkout main`. To keep it: `git checkout main`, `git merge design-3d`.
- Not pushed and not deployed. On the laptop: `npm install`, then `netlify deploy` (preview link, live site untouched), then `git push -u origin design-3d`.
- Fonts are now Unbounded (headlines) and Sora (everything else), on the site and in the image cards. Run `npm install` (package.json swapped the Bricolage font package for @fontsource/sora and @fontsource/unbounded).
- Home page "How it works" is a scroll-driven 3D section (`src/howit.ts`): a lacquered triangular pyramid in three.js, one face per step, background color and a giant word change per step, bubble rides a thin circle. GSAP and three.js load from jsDelivr. Reduced motion, no WebGL or a blocked CDN fall back to a plain list.
- Design check: `.agents/skills/impeccable` (detector hooked up in `.impeccable/` and `.codex/hooks.json`).
- Not tested on a real phone yet. Scroll through it on your phone after deploying.

## The project
- **PickMe**: "Restaurants compete for your group chat." Solo project by Udaya Raja at EEG/Hack @ Bilt (NYC, Dec 11 to 13, 2026). Submission due Sunday Dec 13, 8:00am ET (aim for 7:30am).
- A friend group texts "dinner tuesday, 6 of us?" in an iMessage group. Meatpacking restaurants' agents check real open tables through the Bilt Member MCP, send offers, then **bid against each other automatically** (within each owner's maximum discount). The group votes with a number (true majority wins) and PickMe books through Bilt.
- Tracks: Grand Prize, Bilt, Whop, String, Netlify, Vert.

## Where things live
- Code: laptop folder `C:\Users\udaya\OneDrive\Documents\bilt-group-deals`, GitHub `U-daya/PickMe` (private until submission).
- Live site (Netlify Server, project `pickme-bilt`): https://pickme-bilt.netlify.app
  - Dashboard: `/dashboard?key=` plus the DASHBOARD_KEY from Netlify env vars
  - Health: `/health`; public stats: `/public/stats`
- Deploy: `netlify deploy --prod` from the laptop folder (GitHub is NOT linked to Netlify, so `git push` alone does not deploy).
- Secrets: laptop `.env` (local) and Netlify environment variables (live). Never commit them.

## Stack
Node + TypeScript, Hono server. `src/app.ts` routes, `src/bot.ts` chat brain (offers, auction, voting, cancel, help), `src/negotiate.ts` agent bidding, `src/llm.ts` AI helper (Gemini default; `AI_PROVIDER=claude` plus `ANTHROPIC_API_KEY` for Claude), `src/offers.ts`, `src/parse.ts`, `src/bilt/*` (MCP sign-in and dining tools), `src/chat/sendblue.ts` (iMessage), `src/whop.ts` (signed webhooks turn restaurant agents on/off), `src/string.ts` (reads restaurant websites into an agent profile), `src/store.ts` (Netlify Blobs live, files locally), `src/dashboard.ts`, `src/landing.ts`. Netlify entry `netlify/server/index.ts`. Docs: `DEPLOY.md`, `docs/BILT-FEEDBACK.md` (what's missing from Bilt's MCP, for bonus points), `docs/FOLLOW-UPS.md`.

## Working and tested
- iMessage group (Sendblue free shared line +1 617 710 8960; each phone must text it once to register) into the live Netlify bot. Webhook: `https://pickme-bilt.netlify.app/webhooks/sendblue`.
- Real Bilt availability for offers; a real Bilt booking was made and cancelled (Catch NY via SevenRooms). Resy restaurants get a booking link instead (Bilt marks them redirect-only).
- Restaurant dashboard, group voting (true majority, "book 2" skips the vote), cancel, help, nightly limits, demo reset.
- Whop: product "PickMe for restaurants" (free + $29.99/month plans). A join from a second account switched a restaurant's agent on through a signed webhook. Webhook: `https://pickme-bilt.netlify.app/webhooks/whop`.
- String: "Teach agent from website" read OpenTable's Catch NY page (dishes and vibe).

## The automatic restaurant auction (newest feature)
After the opening offers, each agent sees rivals' offers and raises, holds or passes. AI (Gemini by default) decides and explains, but the discount is always clamped to the owner's "Most your agent can offer (%)" setting on the dashboard. Rounds repeat until nobody raises (max 3). Only raises are posted in the group; holds, passes and reasoning go to the dashboard feed. Opening offers no longer say "Reply N to book"; the final board asks for votes. Restaurants saved before this feature get their limits from `data/merchants.json` automatically (Catch NY 25%, The Standard Grill 15%, Serafina 25%).
Tested offline (fake Bilt and Sendblue): the no-AI rule path works, and a fake AI asking for 90% was clamped to the owner's 25%.

## Still to do (Saturday Dec 12)
1. Deploy and test the redesign (see CURRENT STATUS).
2. Get a real restaurant manager quote in Meatpacking (prepaid group of 8 on a slow Tuesday?).
3. Ask a Bilt engineer to try it.
4. Video (3 min): first 10 seconds = offers popping in and restaurants outbidding each other in iMessage; show chat and dashboard side by side; set BOOKING_MODE=live only while filming and cancel after; end with the "what's missing" slide.
5. Devpost write-up.
6. Before submitting: make the GitHub repo public, confirm no keys were committed, rotate the keys that were pasted in chat (Sendblue, Gemini, String, Whop webhook secret).

## Notes
- "Dinner Friday at 6" means 2 people at 6pm. Say "6 of us" for group size.
- Laptop and Netlify share one Bilt sign-in. Don't run both servers at once. If Bilt says the session expired, run `npm run bilt:login` locally and update BILT_REFRESH_TOKEN in Netlify env vars.
- Netlify project visibility must stay **Public**, or webhooks hit a login wall (and Sendblue can't fetch the card images).
- Cards need a public base URL. Netlify sets `URL` automatically; locally there is none, so local runs send text only. Set `OFFER_CARDS=off` to turn cards off.
- The resvg WebAssembly file is read from node_modules, or downloaded from jsDelivr if the Netlify build doesn't include it. If cards fail on Netlify, check the logs for "[card]".
- Restaurant "tags" (what the kitchen serves) in `data/merchants.json` are a best guess for the three demo restaurants. Fix them on the dashboard under Edit deal if needed.
- Fitness: the shape of Bilt's `get_classes_at_location` answer isn't documented, so `src/fitness.ts` reads common field names. If no classes show up, log the raw answer and adjust the field names.
- Don't call Bilt from a second machine while Netlify is live: the local token in tokens/bilt.json is expired, and refreshing it can break Netlify's sign-in.
