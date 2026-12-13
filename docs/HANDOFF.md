# PickMe handoff (start here in a new chat)

Upload this file to a new chat, or say: "Read docs/HANDOFF.md in my bilt-group-deals folder and continue from section 11, What's left."

**Last updated:** Sunday Dec 13, 2026, 3:10 AM ET.
**Deadline:** Devpost submission **Sunday Dec 13, 8:00 AM ET**. Aim for 7:30 AM.
**State in one line:** everything is built and committed. GitHub (`main` and `fomo-redesign`) and the live site have almost all of it; the newest commits need one more deploy and push (section 2). What's left is testing, filming and submitting.

---

## 1. What PickMe is

PickMe is an iMessage bot for friend groups.

1. Someone tags it in the group: `@PickMe italian dinner thursday, 4 of us`.
2. PickMe narrows 1,000+ real Bilt places to the ones that fit. It asks "How many of you?" or "Where?" when it needs to.
3. The top 4 places' AI agents outbid each other with discounts, Bilt points and perks, never past each owner's limit.
4. The group votes with one number. PickMe books through Bilt and sends a golden "You're in" ticket.
5. It also works for bars (drinks) and fitness studios (spin, yoga, pilates, barre, boxing, HIIT).

Places pay on Whop to turn their agent on and manage it from a dashboard. Built solo by Udaya Raja at EEG/Hack @ Bilt, NYC, Dec 11 to 13, 2026.

**Tracks:** Bilt, Whop, String, Netlify, plus Grand Prize.

---

## 2. Where everything is

| Thing | Where |
|---|---|
| Code (laptop) | `C:\Users\udaya\OneDrive\Documents\bilt-group-deals` |
| GitHub | `U-daya/PickMe` (make it **public** before submitting) |
| Branches | `fomo-redesign` (all work) and `main` (same as `fomo-redesign` up to c1b6da7). `design-3d` is an old design |
| Live site | https://pickme-bilt.netlify.app |
| Dashboard | https://pickme-bilt.netlify.app/dashboard (Sign in with Whop as admin, or open once with `?key=` and the dashboard key) |
| Server logs | https://app.netlify.com/projects/pickme-bilt/server?panel=logs |
| Video script | Claude Doc "PickMe demo video script": https://claude.ai/artifact/1QLCoju3Dk6F7uCkv7esVm |
| README pictures | `docs/readme/*.png` (made from an HTML page in Claude's workspace) |
| Secrets | Laptop `.env` and Netlify env vars. Never commit, never paste in chat |

**Deploy:** `netlify deploy --prod` from the laptop folder (VS Code terminal). GitHub is **not** linked to Netlify, so pushing does not deploy.

**Push both branches:**
```
git push origin fomo-redesign
git push origin fomo-redesign:main
```

**Newest commits not yet on GitHub or live (as of 3:10 AM):** Overview with the Places pop-up and the sphere drag fix (`9ae4888`), the README rewrite (`3cf6e3b`), the README services table (`e7e02ce`) and this handoff. Run the deploy and both pushes once.

---

## 3. Udaya's rules (follow in every output)

**Writing**
- Simple, plain words, like Udaya wrote it. **No em dashes.** Nothing that reads as AI.
- Minimal text everywhere: site, chat messages, dashboard.
- Spell out abbreviations. Tables for plans and results.

**Design**
- Colors: red `#D93B24` (darker `#BF2F1A`), near-black `#0B0B0C`, paper `#F5F1E8`, gold `#FFC21A`, muted grey `#9A958C`. iMessage blue and grey only inside chat bubbles.
- Fonts: Anton (headlines), Inter Tight (text), DM Mono (numbers, labels). Self-hosted from `/fonts/`.
- No gradients (except golden tickets), no glass blur, no purple, no emoji icons, no "AI" boxes.
- **No rounded pills.** Labels are small uppercase DM Mono with a square marker. Active tabs get a gold underline.
- No real place names on the home page. No numbers on the golden ticket.
- iMessage parts must look exactly like iMessage.
- The "Click here to try PickMe" bar stays pinned bottom middle on every page.

**Process**
- **For design or UI work: give options in words first (a short multiple-choice question), build only after he picks.** He often answers in his own words; follow what he wrote.
- When he says "keep it as before", revert just that part.
- Show stills only when useful. Don't spam screenshots.
- Commit on `fomo-redesign`. Ask before merging to `main` or deploying (he approved pushing to `main` once tonight).
- Never run `npm install` from Claude's Linux VM inside the Windows folder (breaks esbuild). Claude works in its own copy at `$HOME/work/pm`, then copies files into the project.
- Don't call Bilt from a second machine while Netlify is live (shared sign-in can break).
- Never put the Bilt PDF (it has a client secret) in the repo or the video.

---

## 4. The chat flow

```
Friends chat normally                     -> PickMe stays quiet (no tag)
@PickMe korean dinner monday              -> "How many of you?"
3                                         -> 3 people (a bare number answers the question)
PickMe: 14 korean spots fit. Where?
        1  Williamsburg
        2  Chelsea
        3  SoHo
        4  Anywhere (best rated)
2                                         -> checks real tables in Chelsea
PickMe: 38 checked -> 14 fit -> 4 open
        Reply yes and the top 4 fight for you.
yes                                       -> offer cards arrive, then "They're bidding..."
PickMe: [final offers card] Final. Vote: reply 1, 2, 3 or 4
2 / 2                                     -> "+1 Place (1/2)", then booked
PickMe: [golden ticket] You're in. Place, Mon 7:30 PM.
```

| Text | Result |
|---|---|
| `@PickMe ...plan...` | New plan. Rules read it, Gemini fills gaps ("me and 2 friends" = 3) |
| `3`, `4 of us`, `we're 3` | Group size, never a vote |
| `@PickMe friday instead`, `make it 8`, `later`, `lunch`, `in soho` | Searches again with the change |
| `yes` / `no` | Start or drop the bidding |
| `2` / `book 2` | Vote / book now |
| `pickme I'm vegetarian, no sushi` | Group preferences |
| `running late`, `we're 5`, `where are we going?`, `cancel`, rating 1 to 5 | Day-of help |
| `@PickMe pair` / `@PickMe unpair` | Live mirror on the dashboard (4-digit code, good for 30 min) |

- Nothing open near the time asked: PickMe checks the rest of that day and says "Nothing around 7:30 PM. These are open other times." Nothing all day: "Another time or day?", and a reply like "friday" searches again.
- Unclear tagged replies go to Gemini (`readReply`): vote, size, area, yes, no, change or chatter.
- Sendblue refuses typing bubbles in groups, so groups get "They're bidding...".

---

## 5. Data: what's real

| | Real? |
|---|---|
| 1,000+ places across NYC neighborhoods | **Real**, from Bilt omnisearch ("Add Bilt places" in the Places pop-up, admin only) |
| Open tables and class spots | **Real**, checked live on Bilt |
| Bookings | **Real** only when `BOOKING_MODE=live`. Otherwise demo bookings (the ticket says DEMO) |
| Agent reasoning | **Real** (Gemini, clamped to owner limits in code) |
| Place facts (dishes, prices, vibe) | **Real** when read from the place's website with String |
| Deal settings (discount, perk, points, slow nights, limits) | **Sample numbers.** Say so in the video |

---

## 6. Services and settings

| Service | Used for | Key settings |
|---|---|---|
| Sendblue | iMessage in and out | `SENDBLUE_API_KEY_ID`, `SENDBLUE_API_SECRET`, `SENDBLUE_FROM_NUMBER` |
| Bilt Member MCP | `omnisearch`, `get_reservation_availability`, `make_reservation`, `get_classes_at_location` | `BILT_*`, `BILT_REFRESH_TOKEN` (lasts about 5 days) |
| Gemini | Understanding + agents (default) | `GEMINI_API_KEY`, optional `GEMINI_MODEL` |
| Claude | Backup AI, or main with `AI_PROVIDER=claude` | `ANTHROPIC_API_KEY`. Udaya applied for $25 EEGhacks credits at 3 AM; they arrive in 1 to 2 business days, so **not before the deadline**. Keep Gemini as main |
| String | Reads each place's website | `STRING_API_KEY` |
| Whop | Checkout, Sign in with Whop, webhooks | `WHOP_PLAN_ID=plan_rQtCIL1JQJLNe`, `WHOP_CLIENT_ID=app_7xf6MXjeefw4gJ`, `WHOP_CLIENT_SECRET`, `WHOP_WEBHOOK_SECRET`, `WHOP_ADMIN_EMAILS=123udayaraja@gmail.com` |
| Netlify | Hosting (Netlify Server) + Netlify Blobs storage | project `pickme-bilt` |
| Other | | `DASHBOARD_KEY`, `SESSION_SECRET`, `BOOKING_MODE` (`live` or dry), `AI=off` (rules only), `PUBLIC_URL` |

Get the dashboard key on the laptop with `netlify env:get DASHBOARD_KEY`.

---

## 7. The dashboard (`src/dashboard.ts`)

**Header (same in every view, one line):** paddle logo (the P of PICKME is a bidding paddle), page title in grey (Overview or the place name), Dashboard / Audit log tabs, "Live auction" (only while one runs), then a boxed **Demo view** switch (PickMe, Restaurant owner, Customer), booking mode (gold square = demo, green = live), Home, Reset demo (red).

| View | What's there |
|---|---|
| **PickMe (Overview)** | Stats strip. Group tabs row with a **Places (N)** pop-up button, **Simulate a busy night** and **Clear**. The **3D sphere** fills the centre: a hovering ball of pulsing red embers (three.js) with each place as a light, a golden pass per group, and bid lines. Drag to turn it (up turns up). Right column: every agent's reasoning |
| **A group's tab** | Full width. A **close-up**: the golden pass hovering over red embers, its places around it, bids flowing along the lines, the winner moving in and turning gold. Below it, **bars replaying** the negotiation (Replay button, time slider in m:ss) |
| **Restaurant owner** | Follows the open group's leading place. Agent on/off and "Turn on with Whop" in a bar under the header. Left: the deal and its settings. Right: "What your agent is thinking" (the pull view) and every move with reasons. **Rivals always show as Rival A, B, C, even for the admin.** No money column (removed on purpose) |
| **Customer** | Red screen: a phone with the group chat (live when paired, rebuilt from data otherwise) and the golden ticket. Pairing box: type the 4-digit code from `@PickMe pair` |

**Demo tools (admin only):**
- **Simulate friends** (gold button next to the try bar, every screen): made-up friends answer whatever PickMe is waiting for in the paired chat (size, area, yes, then enough votes to book). Their messages only show on the dashboard phone; PickMe's replies go to the real chat.
- **Simulate a busy night:** 8 made-up groups across the real places, tagged SIMULATED. No Bilt calls, no AI, no bookings, no texts. **Don't press it during a real chat test**: it takes over the live auction. Film it last.
- **Reset demo:** clears groups, events and bookings for a clean start.
- `/live` (old big screen) is removed and redirects to the home page.

---

## 8. Code map

| File | Job |
|---|---|
| `src/app.ts` | All routes: webhooks, dashboard APIs, `/api/mine` (owner-safe), `/api/audit`, `/api/auctions`, `/api/sim/*`, `/api/mirror/*` |
| `src/bot.ts` | The chat: questions, replan, bidding rounds, votes, booking, day-of help, `simulateFriends` |
| `src/parse.ts` | Rules: `parsePlan`, `partyFrom`, `changesIn`, `dayFrom` |
| `src/understand.ts` | Gemini: `understandPlan`, `readReply` |
| `src/offers.ts` | `rankPlaces`, `areaChoices`, `checkTables` (has a whole-day option) |
| `src/negotiate.ts` | Agents: raise, hold, pass within limits |
| `src/live.ts` | Live auction + history of the last 20 groups |
| `src/simulate.ts` | Simulate a busy night |
| `src/mirror.ts` | Pairing code and live mirror (hashed phones, Friend 1, 2, 3, last 80 messages) |
| `src/events.ts` | Event log (500 lines, tagged by group) |
| `src/string.ts` | Reads place websites with String |
| `src/ui.ts` | Fonts, try bar, the paddle logo (`logoSvg`, `logoHtml`) |
| `src/landing.ts`, `src/home3d.ts` | Home page and its 3D golden ticket |
| `src/whop*.ts` | Whop checkout, sign-in, webhooks |
| `src/card.ts` | Image cards in the chat |
| `scripts/test-offline.ts` | `npm run test:offline`, fake Bilt + Sendblue, no AI. **12 checks pass** |
| `scripts/test-ai.ts` | Run on the laptop: how Gemini (or Claude with `AI_PROVIDER=claude`) reads sample messages |

**Editing `dashboard.ts`:** the whole page is a TypeScript template string. The browser script must not contain backticks, `${` or backslashes (use `[0-9]`, `[+]`, `[(]` in regexes). After each edit, check both scripts parse:
```
npx tsx -e 'import("./src/dashboard.ts").then(m=>{[...m.dashboardHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((x,i)=>{try{new Function(x[1]);console.log(i,"ok")}catch(e){console.log(i,"ERR",e.message)}})})'
```
The 3D canvas is opaque on purpose: added-up glow on a see-through canvas turned white on Udaya's graphics card.

---

## 9. Tonight's commits (after 11 PM), newest first

| Commit | What |
|---|---|
| `e7e02ce` | README: every service and what it does; String and Netlify in the picture |
| `9ae4888` | Overview: sphere in the centre, Places pop-up, drag direction fixed |
| `3cf6e3b` | README rewritten around four pictures |
| `c1b6da7` | Paddle logo (D shape, no number), grey page title |
| `39abf44` | One-line header in every view, owner bar under it, no "Quiet", no "out" on sphere labels |
| `a14d2bb` | Header groups and dividers |
| `b7792d5`, `7ada558` | Rivals stay hidden; move list falls back to the live state |
| `c98813c` | Fix white 3D background |
| `333ec70`, `31e2df6` | Red-only embers; close-up embers, hover, pulse; owner money column removed |
| `98c96bb` | 3D ember sphere |
| `ff3f7ec` | Winner shown right when a dropped place is picked; replay time m:ss; commas |
| `514881f` | Owner view shows the latest group that place bid in |
| `a4c25a1`, `3ef0d81` | Simulate friends |
| `0bd5c39` | No pills: mono labels, gold underlines |
| `59c7d92` | `/live` removed |
| `fb20772` | Group close-up |
| `cb6ffb3` | Live mirror + pairing; options on their own lines in texts |
| `bcd2411` | Smarter understanding (How many of you, changes, other times) |
| `07ed9e2` | Simulate a busy night |
| `09d89b7`, `fd1eddf`, `f0b929e` | Bars replay, sphere drag, Demo view switch |

`.git` has many `stale*-lock` files Claude moved aside (it can't delete in OneDrive). Safe to delete.

---

## 10. Demo video

Use the Claude Doc "PickMe demo video script". It's a 3-minute business pitch with **Do** lines (what to click) and the lines to say, in 8 scenes: problem, idea, live demo, booking, tech, business model, at scale, close.

**Before recording:** deploy, open the dashboard, press Reset demo, text `@PickMe pair` and type the code under Customer.

**Real Bilt booking on camera (optional):** `netlify env:set BOOKING_MODE live`, deploy, film with a group of 2, then text `cancel`, set `BOOKING_MODE dry`, deploy again. Places that book through Resy send a link instead.

---

## 11. What's left (in order)

1. [ ] `netlify deploy --prod`, then `git push origin fomo-redesign` and `git push origin fomo-redesign:main`.
2. [ ] Quick check on the live site: sphere centred, Places pop-up, close-up on a group tab, owner view rivals hidden, Customer pairing, Simulate friends through to a booking. Then Reset demo.
3. [ ] Film the video from the script doc. Film Simulate a busy night last.
4. [ ] Whop payment test (Udaya wanted it last): incognito, owner account, "Turn on with Whop", free trial, agent turns on. Optional on camera.
5. [ ] Devpost write-up covering Bilt, Whop, String, Netlify and Grand Prize. Not started. Use the README and the script.
6. [ ] Add Bilt feedback to `docs/BILT-FEEDBACK.md`: no ratings, reviews or price level in the Member MCP; Checkout is one merchant, guest only (friends can't prepay their share).
7. [ ] **Before submitting:** rotate every key pasted in chat (Sendblue, Gemini, String, Whop webhook secret, Whop client secret, `SESSION_SECRET`, dashboard key), redeploy, confirm no keys in git, make the repo public, cancel the test Whop trial.

---

## 12. Known issues and gotchas

- The Netlify project must stay public (webhooks and card images).
- Bilt refresh token lasts about 5 days. Don't refresh it locally while Netlify is live.
- Whop sign-in only works on the main URL, not draft deploy URLs.
- Owners need a Whop email that's not in `WHOP_ADMIN_EMAILS` to see the true owner view.
- If git says "File exists": delete `.git/index.lock` (and `.git/HEAD.lock`).
- OneDrive may ask to delete files in `node_modules`: choose Keep. Long term, move the code out of OneDrive.
- The event log keeps 500 lines; Simulate a busy night uses about 140. The owner move list falls back to the saved group state when its lines roll off.
- Netlify Blobs writes are read-then-write. Two groups at the same second could drop an event line (rare, harmless).
- The Customer phone without pairing is rebuilt from data, so wording can differ slightly from the real chat. Pairing shows the real messages.
