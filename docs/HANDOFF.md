# PickMe handoff (start here in a new chat)

Paste this whole file into a new chat, or say: "Read docs/HANDOFF.md in my bilt-group-deals folder and continue from NEXT STEPS."

Last updated: Saturday Dec 12, 2026, 9:20 PM ET.
Deadline: Devpost submission Sunday Dec 13, 8:00 AM ET (aim for 7:30 AM).

---

## 1. What PickMe is (one paragraph)

PickMe is an iMessage bot for friend groups. Someone tags it in the group ("@PickMe italian dinner thursday, 6 of us"). PickMe filters 1,000+ real Bilt places down to the ones that fit, asks one question if needed ("Where?"), and then the top 4 places' agents send offers and **outbid each other** (discount, Bilt points, perks) within each owner's limits. The group votes with a number and PickMe books through Bilt. Restaurants and fitness studios pay on Whop to turn their agent on, and manage it from a dashboard. Built solo by Udaya Raja at EEG/Hack @ Bilt (NYC, Dec 11 to 13, 2026).

Tracks: Bilt, Whop, String, Netlify (plus Grand Prize).

---

## 2. Where everything is

| Thing | Where |
|---|---|
| Code (laptop) | `C:\Users\udaya\OneDrive\Documents\bilt-group-deals` |
| GitHub | `U-daya/PickMe` (private until submission) |
| Current branch | **`fomo-redesign`** (all tonight's work). `main` = older version. `design-3d` = old pyramid design. |
| Live site | https://pickme-bilt.netlify.app (Netlify project `pickme-bilt`, Netlify Server) |
| Dashboard | https://pickme-bilt.netlify.app/dashboard (Sign in with Whop, or the dashboard key) |
| Big-screen auction | https://pickme-bilt.netlify.app/live |
| Server logs | https://app.netlify.com/projects/pickme-bilt/server?panel=logs |
| Deploy | `netlify deploy --prod` from the laptop folder. GitHub is NOT linked to Netlify. |
| Secrets | Laptop `.env` and Netlify env vars. Never commit. Never paste in chat. |

**Git state:** latest commit on `fomo-redesign` is `b8afeeb` (one-screen dashboard). Nothing is pushed to GitHub yet. Run `git push -u origin fomo-redesign` when ready.

**Deploy state:** last deploys were around commit `d6fcb54`. The last two commits (smaller import clicks, one-screen dashboard) may not be live. Run `netlify deploy --prod` to be sure.

---

## 3. Udaya's rules (follow these in every output)

**Writing**
- Simple, plain words. Reads like Udaya wrote it. No em dashes. Nothing that reads as AI.
- **Minimal text everywhere** (site, chat messages, dashboard). Headings and visuals over paragraphs.
- Spell out abbreviations. Tables for plans and results.

**Design**
- Colors only: red `#D93B24` (darker `#BF2F1A`), near-black `#0B0B0C`, paper `#F5F1E8`, gold `#FFC21A`. (iMessage blue/gray only inside chat bubbles.)
- Fonts only: Anton (headlines), Inter Tight (text), DM Mono (numbers/labels). Self-hosted from `/fonts/`.
- No gradients (except the golden ticket), no glass blur, no purple, no emoji icons, no "AI" boxes.
- No real place names on visitor pages (home page). Use kinds of places ("ITALIAN", "ROOFTOP BAR") or made-up names. No numbers on the golden ticket.
- iMessage parts must look exactly like iMessage.
- "Click here to try PickMe" bar pinned bottom middle on every page.
- Run the impeccable detector after design changes: `sh .agents/skills/impeccable/scripts/impeccable detect --json <folder>`.

**Process**
- Show previews before big design changes. Udaya likes to see 2 to 3 options.
- Never merge to `main` or deploy without asking. Commit on `fomo-redesign`.
- Never run a normal `npm install` from Claude's Linux VM inside the Windows folder (breaks esbuild). Udaya runs `npm install` on the laptop.
- Don't call Bilt from a second machine while Netlify is live (shared sign-in can break).

---

## 4. How the chat works now (group flow)

```
Friends chat normally             → PickMe stays quiet (no tag)
@PickMe italian dinner thursday, 6 of us
PickMe: 14 italian spots fit. Where?
        1 West Village · 2 Chelsea · 3 Williamsburg · 4 Anywhere (best rated)
Someone: 2                          → top 4 in Chelsea with real open tables send offer cards
PickMe: They're bidding...          → raises happen quietly (shown on /live and dashboard)
PickMe: [final offers card] Final. Vote: reply 1, 2, 3 or 4
Votes:  +1 Serafina Meatpacking (1/2)
PickMe: [golden ticket card] You're in. Serafina Meatpacking, Thu 7:30 PM.
```
- If an area is named ("in williamsburg") or few places fit, there's no "Where?" question. Instead: "101 checked → 80 fit → 5 open. Reply yes and the top 4 fight for you."
- Workouts: "@PickMe spin saturday, 3 of us" → studios narrowed the same way → "Reply yes" → studios bid with Bilt points + perks.
- Other messages: "pickme I'm vegetarian" (preferences), "running late", "we're 5", "where are we going", rating 1 to 5 the next day, "cancel".
- Every text is one short line. Image cards carry the details. If a card fails, the full text goes out instead.
- Typing bubble: Sendblue refuses it in group chats ("You must specify a number"), so groups get "They're bidding..." instead. Works in 1:1 chats.

**Filters (in order):** open that day → group size → kind of place for the occasion → group's no-gos → cuisine they named → area they named → nightly cap → real tables on Bilt (12 best checked, 4 at a time) → top 4 compete.
**"Best rated" (Anywhere):** Bilt has no ratings or reviews, so PickMe uses group ratings after dinner, how often groups picked the place, and Bilt's "similar to places this member books".

---

## 5. Data: what's real

| | Real? |
|---|---|
| ~1,000+ places (restaurants, bars, cafes, fitness studios) across 20 NYC neighborhoods | **Real**, from Bilt's omnisearch |
| Open tables / class spots | **Real**, checked live on Bilt |
| Bookings | **Real** when `BOOKING_MODE=live` (demo mode otherwise) |
| Each place's deal (discount, perk, points, slow nights, limits) | **Made up** (seeded per place). Owners would set their own. Say this in the video. |

Import: dashboard button "+ Bilt places" (admin only). 12 searches per click, 3 at a time, saved after each round. Wait ~15 seconds between clicks (Bilt allows 60 calls/minute). Progress shows "% of areas searched".

---

## 6. Whop (done and working)

| Piece | Status |
|---|---|
| Product | "PickMe for restaurants", $29.99/month (store whop.com/pickme-4860). Free option was deleted. |
| Plan ID | `plan_rQtCIL1JQJLNe` (in Netlify as `WHOP_PLAN_ID`) |
| OAuth app | "PickMe", Confidential, client ID `app_7xf6MXjeefw4gJ`, redirect `https://pickme-bilt.netlify.app/auth/whop/callback`, permission `oauth:token_exchange` added |
| Netlify env vars set | `WHOP_PLAN_ID`, `WHOP_CLIENT_ID`, `WHOP_CLIENT_SECRET`, `WHOP_ADMIN_EMAILS=123udayaraja@gmail.com`, `SESSION_SECRET`, `PUBLIC_URL` |
| Webhook | `https://pickme-bilt.netlify.app/webhooks/whop`, "Payments and memberships" events |
| Sign in with Whop | **Tested.** Admin (123udayaraja) sees everything. Owner (udayaraja3004 / "udayaraja09") sees only their own places. |
| Embedded checkout | **Opens inside the dashboard** ("Turn on with Whop"). Shows "7 days free, then $29.99" if the free trial is on. Final payment test NOT done yet (Udaya wants it last). |
| Owner rules | Owners can't switch an unpaid agent on. Only a Whop payment or an admin can. |

Whop rubric (30 pts): API integration (embedded checkout + Sign in with Whop = 8 to 10 tier), build, problem/user, how it makes money (who pays, how much, how we find customers), demo (must show checkout + unlock in the video).

---

## 7. Bilt track notes

Judged on: real Bilt member problem, how much works end to end, would they build it. Bonus: what's missing from MCP/Checkout → `docs/BILT-FEEDBACK.md`. Add these gaps found tonight:
- No ratings, reviews or price level for places in the Member MCP (hard to pick "best").
- Typing indicator / group features (Sendblue side, not Bilt).
- Checkout is one merchant only, guest mode, so friends can't prepay their share.

Bilt Checkout is not used (fits one test merchant only). Don't put the Bilt PDF (has a client secret) in the repo or video.

---

## 8. The restaurant dashboard (in progress: decision needed)

Current live version (`b8afeeb`): one-screen "control center" with places list + search, selected place, top places + groups, live feed. **Udaya didn't like it.** He wants a control center that is **very easy to understand** and shows **every feature at a glance**, with two views (owner view and admin view).

Three previews made (made-up restaurant "Nonna Vee", sample numbers), saved in `docs/design-previews/dashboard-ideas/`:

| Idea | File | Summary |
|---|---|---|
| A. Trading terminal | `idea-a-trading-terminal.png/.html` | Ticker tape, 3 big numbers, chart "your offer vs best other offer", demand by hour, tonight's tables strip |
| B. Control Center tiles (recommended) | `idea-b-control-center-tiles.png/.html` | iPhone Control Center style: one tile per feature (agent on, paid, slow nights, live auction, max discount/points sliders, perk, menu, tonight, who's asking, money, rating) |
| C. Now / Tonight / Your deal | `idea-c-now-tonight-deal.png/.html` | Headline "You're winning 2 of 3 groups right now." + 3 columns |

**Waiting on Udaya to pick one (or mix, e.g. B + A's ticker).** Then build both owner and admin views. Admin view = same style, whole market (ticker of all bids, top movers, volume, leaderboard). Features each tile needs (all exist in the API already): agent on/off, Whop paid status + "Turn on with Whop", deal (discount → max, points → max, min group, groups per night, bids with), perk, slow nights + open nights, menu from website (String "Teach agent"), live auction for this place (from `/api/live`), offers/won/seats/revenue/rating (from `/api/results`), upcoming groups (+ reminder/rating buttons for admin), add restaurant, import (admin).
Note: a true "your offer vs best other offer" chart needs per-place bid history, which isn't stored yet (events only).

---

## 9. Code map

| File | What |
|---|---|
| `src/app.ts` | All routes (webhooks, dashboard API, auth, fonts, cards, import) |
| `src/bot.ts` | Chat brain: tag check, "Where?", "Reply yes", offers, auction, votes, booking, follow-ups, studios |
| `src/offers.ts` | `rankPlaces` (filters, no Bilt calls), `areaChoices`, `checkTables` (real tables), offer text |
| `src/negotiate.ts` | Agent bidding decisions (AI, clamped to owner limits) |
| `src/parse.ts` | "dinner tuesday, 6 of us" → request (day, party, occasion, cuisine, area) |
| `src/importer.ts` | Bulk import of Bilt places in batches |
| `src/fitness.ts`, `src/studios.ts` | Studios: shortlist, classes, studio deals |
| `src/whop.ts`, `src/whopauth.ts`, `src/whopreturn.ts` | Whop webhook, Sign in with Whop, checkout return page |
| `src/card.ts` | Image cards (offer, final board, golden ticket) |
| `src/dashboard.ts` | Dashboard page (to be rebuilt per section 8) |
| `src/landing.ts`, `src/home3d.ts`, `src/ui.ts` | Home page, 3D golden ticket, shared fonts + try bar |
| `src/livepage.ts`, `src/live.ts` | Big-screen auction page |
| `src/chat/sendblue.ts` | iMessage send, image send, typing indicator |
| `scripts/test-offline.ts` | `npm run test:offline` (fake Bilt + Sendblue, no AI). **10 checks pass.** |

---

## 10. NEXT STEPS (in order)

1. **Dashboard:** Udaya picks A, B or C (or a mix) → build owner + admin views → screenshot check (internal) → commit.
2. `netlify deploy --prod`, then test in the iMessage group:
   - `@PickMe italian dinner thursday, 6 of us` → answer "Where?" → vote
   - `@PickMe drinks in williamsburg friday, 4 of us` → `yes` → vote
   - `@PickMe spin saturday, 3 of us` → `yes` → vote
3. **Whop payment test (last):** incognito → owner account → add a Meatpacking place (e.g. "STK Meatpacking", "Sirrah") → "Turn on with Whop" → pay with free trial → agent turns on. **Record it for the video.** Cancel the test membership before Dec 19.
4. `git push -u origin fomo-redesign` (and merge to main after Udaya says so).
5. Video (3 min): tag PickMe in iMessage → "Where?" → offers → final card → vote → golden ticket; dashboard + /live side by side; "1,000+ real Bilt places, deals are sample settings"; Whop sign-in + checkout + unlock; who pays / how much / how we find restaurants; Bilt "what's missing" slide. Use `BOOKING_MODE=live` only while filming, then cancel.
6. Devpost write-up covering all four tracks.
7. Before submitting: rotate every key pasted in chat (Sendblue, Gemini, String, Whop webhook secret, **Whop client secret**, **SESSION_SECRET**), confirm no keys in git, make the repo public, cancel the test Whop trial.

---

## 11. Known issues / gotchas

- Netlify project visibility must stay **Public** (webhooks and card images).
- Bilt token: laptop copy is expired. Don't refresh it locally while Netlify is live.
- Whop sign-in only works on the main URL (redirect must match exactly), not on draft deploy URLs.
- Owners need a Whop account email that is NOT in `WHOP_ADMIN_EMAILS` to see the owner view.
- `git` from Claude's VM can leave `.git/index.lock` if interrupted. Delete it if git says "File exists".
- The "Where?" question only shows when more than 8 places fit and no area was named.
- Places that need groups of 5+ drop out for small groups (seen in logs). That's the filters working.
