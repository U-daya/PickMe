# PickMe redesign: master prompt

Paste everything below into Claude Code, opened in the PickMe project folder.

---

You are redesigning PickMe, an iMessage bot where restaurants, bars and studios outbid each other for a friend group's plans, built on Bilt. The app works. This job is the look and feel of everything people see, plus one feature (studios bidding). Read `docs/HANDOFF.md` first.

## Before you start

- Work on a new branch: `git checkout design-3d`, then `git checkout -b fomo-redesign`. Commit at the end of each section below so any part can be undone.
- Look at the two approved previews in `docs/design-previews/`: `ticket-hero.png` (the home page top) and `tonight-board.png` (the section below it). The `.html` files next to them are rough working versions you can copy from. These are the direction. Match them, then make them better.
- Use the impeccable skill in `.agents/skills/impeccable` and run its detector on every page when you finish. Fix everything it finds.

## The feeling

In the first 3 seconds, a visitor should feel they are missing out: other friend groups are getting fought over right now, and theirs isn't. Not "a nice app". Urgency, a little jealousy, and fun.

Reference: premium 3D product launch sites (one hyper-real object, huge bold type, a full-screen color, very few words). Think product reel, not SaaS template.

## Hard rules

1. **No real names or places on any page.** No real restaurant names (not Serafina, Catch NY, The Standard Grill), no neighborhood names (no Meatpacking), no real people. Use made-up places only: Sable, Nonna Vee, Hollis Bar, Little Saint, Marrow Room, Nightjar, Rhythm Ride, Hudson Barre. Anything that shows example activity gets a small "Example" label so nobody thinks it's real data.
2. **No numbers on the golden ticket.** It says "You're in." and "Won the bidding". Numbers are fine on the live board (times, group sizes, "2 groups bidding"), because a live board needs them.
3. **Everything chat-like must look exactly like iMessage**, not like generic boxes: iMessage blue (#0A84FF) for sent bubbles, gray (#E9E9EB) with black text for received, 18px corner radius, the little curved tail on the last bubble in a run, sender name in small text above, "Delivered" under the last sent bubble. Use real iOS proportions. No cards with shadows pretending to be messages.
4. **No AI tells:** no purple gradients, no gradient text, no row of same-size cards with an icon, heading and text, no little labels above headings, no glassy decoration, no emoji used as icons. The only gradients allowed are real lighting on 3D materials.
5. **Keep every link, route and API exactly as they are.** `/`, `/dashboard`, `/live`, `/card/...`, `/webhooks/...`, `/api/...` must all keep working. This is a redesign, not a rewrite of the backend.
6. **Write simply.** Short sentences, plain words, no em dashes, no hype words like "revolutionary" or "seamless".

## Look

| Part | Choice |
|---|---|
| Headline font | Anton (tall, condensed, bold). All caps for big headlines. |
| Body and UI font | Inter Tight (500, 700, 800) |
| Data font | DM Mono, only for the live board (times, bids, statuses) |
| Ticket screen | Tomato red #E5432C, with the big background words one shade darker (#C7341F) |
| Board and dashboard | Near-black #0B0B0C, warm white text #F5F1E8, board tiles gold #FFC21A |
| Status colors | Red #FF453A for "groups bidding", green #32D74B for "open", gray with a line through for "claimed" |
| The ticket | Real gold foil: rich gold (#F2C452 to #B07A12 across the face), dark brown engraved text #2A1702, gold metal edges |

Self-host the fonts with `@fontsource` packages (`@fontsource/anton`, `@fontsource/inter-tight`, `@fontsource/dm-mono`) instead of Google Fonts, and update `scripts/build-card-fonts.mjs` so the iMessage image cards use them too. Remove Unbounded, Sora and the old Bricolage leftovers.

## The "Click here to try PickMe" bar (every page)

- An iMessage compose bar pinned to the bottom middle of the screen on **every page** (home, dashboard, live). It never scrolls away.
- Looks like iOS: a round "+" on the left, a rounded text field that says "Click here to try PickMe", and the blue round send arrow on the right. Frosted dark backing so it reads on red, black or white.
- On a phone, tapping it opens Messages with a new text to the PickMe number (from `SENDBLUE_FROM_NUMBER`) with "dinner tuesday?" already typed (`sms:` link).
- On a laptop, tapping it opens a small sheet with a QR code that does the same thing on your phone, plus the number written out.
- On the dashboard, keep it but make sure it never covers buttons or the table (add bottom padding to the page).

## Home page (`src/landing.ts`, `src/howit.ts`)

Order, top to bottom:

1. **Golden ticket hero** (match `ticket-hero.png`)
   - Full-screen red. Huge "THEY FIGHT FOR YOU." in Anton behind everything, one shade darker than the red.
   - One hyper-real golden ticket in the middle, built in three.js (shape: rounded rectangle with a half-circle notch on each side, beveled gold edges, foil face with engraved text). Text on it: "PICKME · RESERVED", big "YOU'RE IN.", "Tuesday · Dessert on the house", and on the stub past the dashed tear line: "WON" over "the bidding".
   - Studio lighting so the foil catches real highlights, a soft shadow under it. It tilts slightly toward the mouse on laptops, and turns gently as you scroll. The ticket must never cover the chat bubbles; on phones put the bubbles under it.
   - Left side: a short real-looking iMessage thread. "Dinner crew" sends "dinner tuesday?", PickMe answers "Places are fighting over you." then "We have a winner. Dessert's on them.", and the group sends "LOCK IT IN" with "Delivered" under it. The bubbles appear one by one as the page loads.
   - Top left: "PICKME" in Anton. Top right: "LIVE TONIGHT" with a small pulsing red dot.
2. **Tonight's board** (match `tonight-board.png`)
   - Near-black. Headline "TONIGHT'S PLANS ARE BEING FOUGHT OVER." with "FOUGHT OVER." in gold. Under it: "Restaurants, bars and studios are outbidding each other for groups right now. Your group chat isn't in the room."
   - A departure-board table with columns Place, Plan, Time, Best bid, Group, Status. Place names are split-flap tiles. 8 rows mixing dinner, drinks, brunch, spin and barre, using the made-up places from rule 1. Bids like "25% off + dessert", "5x Bilt points", "Rent credit", "First round free", "Free smoothies".
   - Make it feel live: every few seconds one row's tiles flip to a new bid, a "2 groups bidding" goes to "claimed by [crew name]", and an "open" countdown ticks down. Crew names are made up: Jess's crew, the roommates, birthday girls, office friends.
   - Small "Example" label in the corner of the board.
3. **How it works** stays, but restyle it to this new world: replace the 3D pyramid with the same golden ticket going through four steps as you scroll (the chat ask, places bidding, the group votes, "You're in."). Keep the four step texts. Keep the reduced-motion fallback as a plain list.
4. **For places / pricing:** keep the Starter vs Pro table and the FAQ text, restyled to the black board look (DM Mono for the numbers, Anton headings). Change wording from "restaurants" to "places" where it means all of them.
5. Footer: one line, "Built at EEG/Hack @ Bilt."

## Dashboard (`src/dashboard.ts`)

- Same near-black board world. It's a tool, so keep it calm and easy to scan: Anton only for the page title and section names, Inter Tight for everything else, DM Mono for numbers in the results table.
- Results at the top as one line of totals, then the table, then upcoming groups. Restaurant cards below, then the live feed on the right.
- The live feed must look like a real iMessage thread (group requests as gray received bubbles, offers as blue, wins as a small gold "booked" bubble, agent reasoning as small gray notes in between), not colored boxes.
- Keep every form, button and setting working exactly as now.

## Live auction page (`src/livepage.ts`)

- Make it the big-screen version of the board: black, split-flap place names, bars growing as bids rise, statuses flipping. The ask at the top in Anton. Each place's last move and reason in DM Mono under its row.
- It still reads `/api/live` and still needs the dashboard key.

## iMessage image cards (`src/card.ts`)

- The offer card, the final board card and the "booked" card get the new look: offer and final board as black board cards with gold split-flap place names; "booked" as the golden ticket ("YOU'RE IN.", place and day, perk, no numbers).
- Same sizes and same `saveCard`/`renderCard` flow. Keep plain-text fallback if a card fails.

## New feature: studios bid too (`src/fitness.ts`, `src/bot.ts`, `src/negotiate.ts`)

Today, workouts ("spin saturday, 3 of us") just list classes with room for the group. Make studios compete like restaurants:

- Give each studio an agent with owner rules (perk like "free smoothies", max Bilt points multiplier, slow days), stored like restaurant rules. Add made-up demo studios in test mode only; real studio IDs come from Bilt as today.
- After the classes are listed, studios see each other's offers and raise their points or perk, using the same auction loop and limits as restaurants. Post raises in the chat the same way.
- The group votes the same way. Booking stays as it is (live mode books the organizer's seat, others get told to book theirs).
- Show studio bids on `/live` and in the dashboard feed.
- Add it to the offline test and make sure it passes.

## Checking your work

1. `npx tsc --noEmit` passes.
2. The offline end-to-end test (fake Bilt, fake Sendblue, AI off) passes, including the new studio bidding.
3. Screenshot every page at laptop (1440 wide) and phone (390 wide) sizes, look at them, and fix anything that overlaps, gets cut off or looks off. Check the pinned bar on every page.
4. With reduced motion turned on, nothing animates and everything is still readable.
5. Search every page for "Serafina", "Catch", "Standard Grill", "Meatpacking": there must be zero matches in anything visitors see.
6. Run the impeccable detector on all pages and fix every finding.
7. Commit on `fomo-redesign`. Do not merge into `main` and do not deploy to production. Update `docs/HANDOFF.md` with what changed and how to go back.
