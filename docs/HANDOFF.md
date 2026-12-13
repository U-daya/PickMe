# PickMe handoff (start here in a new chat)

Upload this file to a new chat, or say: "Read docs/HANDOFF.md in my bilt-group-deals folder and continue from NEXT STEPS."

Last updated: Saturday Dec 12, 2026, 11:05 PM ET.
Deadline: Devpost submission **Sunday Dec 13, 8:00 AM ET** (aim for 7:30 AM). Udaya is coding until about midnight.

---

## 1. What PickMe is

PickMe is an iMessage bot for friend groups. Someone tags it in the group ("@PickMe italian dinner thursday, 6 of us"). PickMe filters 1,000+ real Bilt places down to the ones that fit, asks one question if needed ("Where?"), then the top 4 places' **agents send offers and outbid each other** (discount, Bilt points, perks), always within each owner's limits. The group votes with a number and PickMe books through Bilt. Restaurants, bars and fitness studios pay on Whop to turn their agent on, and manage it from a dashboard. Built solo by Udaya Raja at EEG/Hack @ Bilt (NYC, Dec 11 to 13, 2026).

Tracks: Bilt, Whop, String, Netlify (plus Grand Prize).

---

## 2. Where everything is

| Thing | Where |
|---|---|
| Code (laptop) | `C:\Users\udaya\OneDrive\Documents\bilt-group-deals` |
| GitHub | `U-daya/PickMe` (private until submission) |
| Branch | **`fomo-redesign`** (all work). `main` = older version. `design-3d` = old pyramid design. |
| Live site | https://pickme-bilt.netlify.app (Netlify project `pickme-bilt`, Netlify Server, scales to zero) |
| Dashboard | https://pickme-bilt.netlify.app/dashboard (Sign in with Whop, or the dashboard key) |
| Big-screen auction | https://pickme-bilt.netlify.app/live |
| Server logs | https://app.netlify.com/projects/pickme-bilt/server?panel=logs |
| Deploy | `netlify deploy --prod` from the laptop folder (VS Code terminal). GitHub is NOT linked to Netlify. |
| Secrets | Laptop `.env` and Netlify env vars. Never commit. Never paste in chat. |

**Git state:** everything tonight is committed on `fomo-redesign` (see section 9 for the list). **Nothing is pushed to GitHub yet.**
**Deploy state:** the live site is still around commit `d6fcb54`. **None of tonight's dashboard work is live.** Deploy before testing for real.

---

## 3. Udaya's rules (follow these in every output)

**Writing**
- Simple, plain words. Reads like Udaya wrote it. No em dashes. Nothing that reads as AI.
- Minimal text everywhere (site, chat messages, dashboard). Headings and visuals over paragraphs.
- Spell out abbreviations. Tables for plans and results.

**Design**
- Colors only: red `#D93B24` (darker `#BF2F1A`, use for text-on-red, it passes contrast), near-black `#0B0B0C`, paper `#F5F1E8`, gold `#FFC21A`. (iMessage blue/gray only inside chat bubbles.)
- Fonts only: Anton (headlines), Inter Tight (text), DM Mono (numbers/labels). Self-hosted from `/fonts/`.
- No gradients (except the golden ticket), no glass blur, no purple, no emoji icons, no "AI" boxes.
- No real place names on visitor pages (home page). No numbers on the golden ticket.
- iMessage parts must look exactly like iMessage.
- "Click here to try PickMe" bar pinned bottom middle on every page.
- Run the design checker after design changes: `sh .agents/skills/impeccable/scripts/impeccable detect --json <folder>` (save the page HTML into a folder first). The old ticker "marquee" warning is gone because the ticker was removed.

**Process (important, learned tonight)**
- **For design/UI work: ask clarifying questions and give options IN WORDS first, before sketching or building anything.** Udaya said this directly. Then show 2 to 4 options. Build only after he picks.
- When showing visual options, render them on the real page with test data and send stills or GIFs.
- Never merge to `main` or deploy without asking. Commit on `fomo-redesign`.
- Never run a normal `npm install` from Claude's Linux VM inside the Windows folder (breaks esbuild). Udaya runs `npm install` on the laptop. (Claude can copy the repo to its own workspace and test there.)
- Don't call Bilt from a second machine while Netlify is live (shared sign-in can break).
- Udaya prefers being asked over guessing. When a request is vague ("make it realistic", "it should be separate"), ask one short multiple-choice question.

---

## 4. How the chat works (group flow, unchanged tonight)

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
- If an area is named or few places fit: no "Where?", instead "101 checked → 80 fit → 5 open. Reply yes and the top 4 fight for you."
- Workouts: "@PickMe spin saturday, 3 of us" → studios bid with Bilt points + perks.
- Other messages: "pickme I'm vegetarian" (preferences), "running late", "we're 5", "where are we going", rating 1 to 5 the next day, "cancel".
- Typing bubble: Sendblue refuses it in group chats, so groups get "They're bidding..." instead.

Filters (in order): open that day → group size → kind of place → group's no-gos → cuisine → area → nightly cap → real tables on Bilt (12 best checked, 4 at a time) → top 4 compete.

---

## 5. Data: what's real

| | Real? |
|---|---|
| ~1,000+ places across 20 NYC neighborhoods | **Real**, from Bilt omnisearch (dashboard "Add Bilt places", admin only) |
| Open tables / class spots | **Real**, checked live on Bilt |
| Bookings | **Real** when `BOOKING_MODE=live` (demo mode otherwise) |
| Agent reasoning | **Real** (Gemini decides each move, clamped to owner limits) |
| Each place's deal (discount, perk, points, slow nights, limits) | **Made up** (seeded per place). Say this in the video. |

---

## 6. Whop (done and working; payment test still to do)

| Piece | Status |
|---|---|
| Product | "PickMe for restaurants", $29.99/month, plan `plan_rQtCIL1JQJLNe` (`WHOP_PLAN_ID`) |
| OAuth app | "PickMe", client ID `app_7xf6MXjeefw4gJ`, redirect `https://pickme-bilt.netlify.app/auth/whop/callback` |
| Netlify env | `WHOP_PLAN_ID`, `WHOP_CLIENT_ID`, `WHOP_CLIENT_SECRET`, `WHOP_ADMIN_EMAILS=123udayaraja@gmail.com`, `SESSION_SECRET`, `PUBLIC_URL` |
| Webhook | `/webhooks/whop`, "Payments and memberships" events |
| Sign in with Whop | Tested. Admin sees everything. Owner sees only places where `whop.email` = their email. |
| Embedded checkout | Opens inside the dashboard ("Turn on with Whop"). **Final payment test not done yet** (Udaya wants it last). |
| Owner rule | Owners can't switch an unpaid agent on (402). Only a Whop payment or an admin can. |

---

## 7. Bilt track notes

Judged on: real Bilt member problem, how much works end to end, would they build it. Bonus: gaps in MCP/Checkout → `docs/BILT-FEEDBACK.md`. Add: no ratings/reviews/price level in the Member MCP; Checkout is one merchant only, guest mode (friends can't prepay their share). Don't put the Bilt PDF (has a client secret) in the repo or video.

---

## 8. The dashboard (rebuilt tonight, `src/dashboard.ts`)

### What it is for (decided)
**Mainly for judges watching the demo.** In 5 seconds they should get: what the agent is thinking, the money it brought in, and the deal and how to change it. Two or three sections, not everything at once. Laptop/big screen only (the phone only matters for the iMessages).

### Owner view (a restaurant signed in with Whop; admin can open any place from Market)
- **Top bar:** PickMe, place name, **Dashboard | Audit log** tabs, agent on/off switch, "Paid on Whop" or a red "Turn on with Whop" button, live dot ("Live auction" / "Quiet"), booking mode, sign out.
- **How it works strip** (new owners, dismissible): 1 Set your deal, 2 Friends ask @PickMe, 3 Your agent bids for you never past your max, 4 The group books on Bilt.
- **Left: Your deal.** Bullets (Who, Opens with, Can go up to, Tries hardest, Perk), then "Change it": discount start → max, points start → max (− / + steppers), perk, slow nights. "More settings" folds away raise-with, smallest group, groups per night, open nights, menu (String "Teach agent"), add place.
  - Edits are **instant**: the bullet updates before the server answers, the changed line flashes, "Saved" shows, a toast offers **Undo**; if saving fails it rolls back.
- **Middle: What your agent is thinking.** "The pull": the competing places sit around an oval and the group of friends (dots) drifts toward the best deal with momentum. Rivals are unnamed for owners ("Rival A"). Under it: one line ("The group is leaning to Rival A: 22% + 4x vs your 19% + 4x. Your agent can still go to 24% and 5x."), "Your agent is deciding" with moving dots, then the agent's reasoning feed (newest first, new lines type in).
- **Right: What it brought in.** Seats filled (slow-night seats), money from groups, what you kept after discounts and the PickMe fee, groups coming in.
- **Audit log tab:** every event, newest first, filters (Group requests, Offers and raises, Bookings, Setting changes, Other), search. Setting changes are logged ("Owner changed Max discount 22% to 24%"). Owners only see their own places; rival names are replaced with "a rival".

### Admin view (dashboard key or admin Whop email)
- **Market tab:** strip of totals (groups booked, seats, slow-night seats, money to restaurants, our fees, paying on Whop, close losses), places list (search, "Add Bilt places", add by name; click a place to open its owner view, "Market" button to go back).
- **"Deals, live" sphere (canvas, latest design):** restaurants are separate lights spread evenly on a slowly turning 3D sphere (never linked to each other). **Each group asking for plans is "your golden pass": a thick 3D rounded-rectangle card** (PICKME, card chip, "PARTY OF 6", day and time). The places bidding for a group connect to its pass with lines: stronger offer = brighter/thicker, a raise sends a gold pulse up the line and out to the rivals, a drop-out's line goes dashed, the winner's line turns gold. While bidding the pass is antique gold; **when booked it turns bright gold, a sheen sweeps across it, and the winner's name prints on it.** The live group sits at the core; earlier groups sit around it, smaller and dimmer. Live bidders are labeled with name + offer.
- **"Agents negotiating, live trace":** sequence trace with one lane for PickMe and one per competing agent (lane names pinned). Every row is a real logged message with real time and time since the previous row: request, each offer, each raise broadcast to rivals, each hold/drop-out with its reason, the booking. Footer: messages, raises, dropped out, average time between agent moves.
- Top places table (offers, won, win rate, seats, money, close losses) and Groups list with "Reminder" / "Ask rating" buttons.

### Design decisions made tonight (don't re-propose rejected ones)
| Tried | Verdict |
|---|---|
| Control Center tiles (Idea B) | Rejected: "I don't like tiles" |
| Ticker tape across the top | Rejected |
| Marketing-style big headline page | Rejected: "this is a dashboard, not a website" |
| Deal written as one sentence | Rejected → bullet points |
| Bars race | Replaced by the pull (owner) |
| Floating orbs / swarm | Rejected: wanted agent-to-agent communication |
| Speech-bubble agent network | "Looks animated" → wanted realistic |
| Network-to-hub picture | Replaced by the sphere |
| Links between restaurants | Rejected: "they're different places" |
| Cubes, tickets, crystals, coins, orbs | Rejected |
| Table with chairs, constellation people, silhouette, chat bubble, cloche | Rejected (group object must be one solid object, nothing circling it, not round like the nodes, and work for any place, not just restaurants) |
| **3D rounded-rectangle "golden pass"** | **Current choice** |

### Backend added tonight
| What | Where |
|---|---|
| `GET /api/mine` (owner-safe live auction with rivals unnamed, own rows/bookings/losses/events; admin can pass `?id=`) | `src/app.ts` |
| `GET /api/audit` (full event log; owners filtered + rival names hidden; admin all or `?id=`) | `src/app.ts` |
| Rule changes logged as `change` events | `src/app.ts` PATCH `/api/merchants/:id` |
| **Bug fix:** saving one rule used to reset max discount / max points (old values were lost). Fixed with `prev = x.rules`. | `src/app.ts` |
| Losses saved per losing bidder (gap to winner, at its limit, held back on a non-slow night) | `src/losses.ts`, called in `bot.ts` booking; cleared on reset |
| Results rows now include `discountGiven` and `kept` | `src/results.ts` |
| Event log keeps 500 (was 60); `/api/state` returns the latest 80 | `src/events.ts`, `src/app.ts` |

### Gotcha for whoever edits dashboard.ts
The whole page is inside a TypeScript template string. **The browser script cannot use backticks, `${`, or backslashes** (they get eaten: `\d` becomes `d`, `\(` becomes `(`). Use `[0-9]`, `[+]`, `[(]` in regexes, and real characters instead of escapes. After editing, check the script parses:
`npx tsx -e 'import("./src/dashboard.ts").then(m=>{[...m.dashboardHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((x,i)=>{try{new Function(x[1]);console.log(i,"ok")}catch(e){console.log(i,"ERR",e.message)}})})'`

### How it was tested
Claude copied the repo to its cloud workspace, ran `npm run test:offline` (10 checks pass), started the server with `STORAGE=file DASHBOARD_KEY=k123 PORT=8787 AI=off TEST_FAKE_BILT=1 npx tsx src/server.ts`, seeded a fake live auction in `data/store/live_auction.json` plus events, and drove it with Playwright (owner = signed `pm_session` cookie for `owner@test.com`). Test data uses fake names ("Place 42"); the live site has the real places.

---

## 9. Commits tonight (all on `fomo-redesign`, not pushed)

| Commit | What |
|---|---|
| `694740f` | Tiles + ticker version (superseded) + owner-safe `/api/mine` |
| `b9aaf0b` | Judges' layout (deal / thinking / money), losses, max-reset bug fix |
| `690f665` | Race, bullets, deciding dots, audit log tab, setting changes logged, rival names hidden |
| `8b2a965` | The pull (owner), swarm (admin, superseded) |
| `271a57c` | Instant edits + Undo, reconnecting state, how-it-works strip, agent talk (superseded) |
| `7dfa818` | Network + live trace |
| `394c62e` | Deal sphere with cubes (superseded) |
| (next) | Golden pass + this handoff |
| `f0b929e` | Demo view switch (PickMe / Restaurant owner / Customer), group tabs, full-screen negotiation, customer phone mock |
| `fd1eddf` | Bid graph (superseded) |
| `09d89b7` | Bars replaying live (negotiation), sphere: no center pass, drag to rotate |
| `07ed9e2` | "Simulate a busy night" (8 made-up groups, tagged SIMULATED, Clear removes them) |
| `bcd2411` | Smarter understanding with Gemini (see section 13) |
| `cb6ffb3` | Live phone mirror with pairing code; options on their own lines in texts |

`.git` contains `stale*-lock` files that Claude moved aside (it can't delete in this folder). They are safe to delete.

---

## 10. Code map

| File | What |
|---|---|
| `src/app.ts` | All routes (webhooks, dashboard API incl. `/api/mine`, `/api/audit`, auth, fonts, cards, import) |
| `src/bot.ts` | Chat brain: tag check, "Where?", offers, auction, votes, booking, follow-ups, studios |
| `src/offers.ts` | `rankPlaces`, `areaChoices`, `checkTables`, offer text |
| `src/negotiate.ts` | Agent bidding decisions (AI, clamped to owner limits), `dealValue`, `limits` |
| `src/losses.ts` | Why a place lost a group (new) |
| `src/live.ts`, `src/livepage.ts` | Live auction state + big-screen page |
| `src/results.ts` | Per-place results and pricing |
| `src/events.ts` | Event log (500) |
| `src/dashboard.ts` | The dashboard (section 8) |
| `src/whop.ts`, `src/whopauth.ts`, `src/whopreturn.ts` | Whop webhook, Sign in with Whop, checkout return |
| `src/card.ts` | Image cards (offer, final board, golden ticket) |
| `src/landing.ts`, `src/home3d.ts`, `src/ui.ts` | Home page, 3D golden ticket, fonts + try bar |
| `scripts/test-offline.ts` | `npm run test:offline` (fake Bilt + Sendblue, no AI). 12 checks pass. |
| `scripts/test-ai.ts` | Run on the laptop: shows how Gemini reads sample messages (Claude's VM can't reach Google) |
| `src/understand.ts` | Gemini reader: fills gaps in tagged requests, reads unclear tagged replies |
| `src/simulate.ts` | "Simulate a busy night" (no Bilt, AI, bookings or texts) |
| `src/mirror.ts` | Pairing code + live phone mirror |

---

## 11. NEXT STEPS (in order)

1. **Deploy** (ask Udaya first; he runs it): `netlify deploy --prod` from VS Code. Nothing from tonight is live yet.
2. **Real end-to-end test** in the iMessage group, with the dashboard open (owner view and admin Market):
   - `@PickMe italian dinner thursday, 6 of us` → answer "Where?" → vote
   - `@PickMe drinks in williamsburg friday, 4 of us` → `yes` → vote
   - `@PickMe spin saturday, 3 of us` → `yes` → vote
   - Check: the golden pass appears, lines connect, pulses on raises, gold on booking; trace rows match; owner's pull + reasoning + Undo work.
3. Also test: `@PickMe korean dinner monday` (no size) → "How many of you?" → `3`; then `@PickMe make it tuesday`; then `4 of us`. And `@PickMe pair` → type the code in Customer view → chat shows live → `@PickMe unpair`.
   Run `npx tsx scripts/test-ai.ts` on the laptop to check Gemini reads things right.
4. Maybe: owner view could also show the trace (rivals unnamed). Udaya hasn't answered.
5. **Whop payment test (last):** incognito → owner account → add a Meatpacking place → "Turn on with Whop" → pay with free trial → agent turns on. Record it for the video. Cancel the test membership before Dec 19.
6. `git push -u origin fomo-redesign` (merge to main only when Udaya says).
7. Video (3 min): iMessage flow → dashboard (sphere + trace, owner view) → "1,000+ real Bilt places, deals are sample settings" → Whop sign-in + checkout + unlock → who pays / how much / how we find restaurants → Bilt "what's missing" slide. Use `BOOKING_MODE=live` only while filming, then cancel.
8. Devpost write-up covering all four tracks.
9. Before submitting: rotate every key pasted in chat (Sendblue, Gemini, String, Whop webhook secret, Whop client secret, SESSION_SECRET), confirm no keys in git, make the repo public, cancel the test Whop trial.

---

## 12. Known issues / gotchas

- Netlify project must stay **Public** (webhooks and card images).
- Bilt token: laptop copy is expired. Don't refresh it locally while Netlify is live.
- Whop sign-in only works on the main URL, not draft deploy URLs.
- Owners need a Whop email NOT in `WHOP_ADMIN_EMAILS` to see the owner view.
- Git from Claude's VM leaves lock files (it can't delete in OneDrive). If git says "File exists", delete `.git/index.lock`.
- OneDrive syncing `node_modules` causes "Delete these items?" prompts (e.g. 211 Sora font files from another project). Choose Keep. Long term, move code out of OneDrive.
- The "Where?" question only shows when more than 8 places fit and no area was named.

- **Don't press "Simulate a busy night" during a real iMessage test.** It takes over the live auction, and the real group stops updating on the dashboard.

---

## 13. Added after 11 PM (Dec 12)

- **Demo view switch** (top right, admin only, labeled "Demo view"): PickMe (sphere + group tabs; a tab opens that group's negotiation full screen as bars that replay), Restaurant owner (follows the open tab's leading place), Customer (phone with the group's thread + golden ticket on red).
- **Sphere:** no special pass in the middle, all passes the same; drag with the mouse to turn it.
- **Simulate a busy night:** gold button left of the tabs.
- **Understanding:** PickMe asks "How many of you?" when the size is missing. "3 of us", "we're 3", "me and 2 friends" are sizes, never votes. Tagged changes ("@PickMe friday instead", "make it 8", "later", "lunch", "in soho") search again. "4 of us" works untagged. Gemini fills gaps in tagged requests and reads unclear tagged replies (vote, size, change, yes/no, chatter); rules run first and win. Nothing open near the time → checks the rest of the day; nothing at all → "Another time or day?" and a reply like "friday" searches again.
- **Live mirror:** `@PickMe pair` → 4-digit code (30 min) → type it in Customer view. Friends show as Friend 1, 2, 3 (numbers hashed, phone numbers scrubbed from text), last 80 messages, only paired chats. Stop or `@PickMe unpair` deletes it.
- **Texts:** options are on their own lines ("Where?" list), blank line before "Reply yes".
