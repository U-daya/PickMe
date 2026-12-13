# PickMe

**Places compete for your group chat.**

Your friends text `@PickMe italian dinner Thursday` in their iMessage group. PickMe finds real places on Bilt that fit, and their AI agents outbid each other with discounts and Bilt points. The group votes with one number, and PickMe books it. No calls, no apps, no forty-message debate.

Built solo at EEG/Hack @ Bilt, New York, December 2026.

| | |
|---|---|
| Live site | https://pickme-bilt.netlify.app |
| Dashboard | https://pickme-bilt.netlify.app/dashboard |
| Built with | iMessage (Sendblue) · Bilt Member MCP · Gemini · Whop · Netlify |

---

## The problem, in one picture

```mermaid
flowchart LR
  A["Friend group<br/>'where should we eat?'<br/>40 messages, no plan"] -. never meet .- B["Restaurants, bars, gyms<br/>empty seats on a Tuesday<br/>would give a deal to fill them"]
  A --> P((PickMe))
  B --> P
  P --> C["Group gets a deal<br/>Place fills seats<br/>Bilt gets a booking"]
```

Groups waste time deciding. Places waste empty seats. PickMe connects the two in the place groups already talk: their group chat.

---

## How it works (for everyone)

1. **Ask.** Someone tags PickMe in the group: `@PickMe sushi Friday, 4 of us`.
2. **Narrow down.** PickMe looks through 1,000+ real Bilt places, keeps the ones that fit the group (food, area, size, preferences) and checks who really has a table.
3. **Compete.** The top 4 places each have an AI agent. They see each other's offers and raise their discount or Bilt points, round by round.
4. **Vote.** Everyone replies with a number. Majority wins.
5. **Book.** PickMe books it through Bilt, sends a golden "You're in" ticket, and helps on the day ("running late", "we're 5 now").

```mermaid
sequenceDiagram
  participant G as Group chat (iMessage)
  participant P as PickMe
  participant B as Bilt
  participant A as Place agents
  G->>P: @PickMe italian dinner Thursday
  P->>G: How many of you?
  G->>P: 4 of us
  P->>B: Search places + check open tables
  B-->>P: Places with real tables
  P->>G: 4 places fit. Reply yes and they fight for you.
  G->>P: yes
  loop up to 3 rounds
    P->>A: Here are your rivals' offers
    A-->>P: Raise, hold, or pass (never past the owner's limit)
  end
  P->>G: FINAL OFFERS. Vote 1, 2, 3 or 4
  G->>P: 2, 2, 2
  P->>B: Book the table
  P->>G: You're in. Golden ticket.
```

### What you can text

| You text | PickMe does |
|---|---|
| `@PickMe dinner tuesday, 6 of us` | Starts a plan (also drinks, brunch, lunch) |
| `@PickMe spin saturday, 3 of us` | Studios bid for a group workout (spin, yoga, pilates, barre, boxing, HIIT) |
| `pickme I'm vegetarian, no sushi, under $50` | Remembers what the group likes |
| `3` / `4 of us` | Answers "How many?" or changes the group size |
| `@PickMe friday instead` / `make it 8` / `lunch` | Searches again with the change |
| `yes` | Starts the bidding |
| `2` / `book 2` | Votes / books right away |
| `running late` / `we're 5` / `where are we going?` / `cancel` | Day-of help |
| `@PickMe pair` / `@PickMe unpair` | Shows this chat live on the dashboard (demo) |

---

## Who gets what (the business model)

| | Gets | Pays |
|---|---|---|
| **Friend group** | A place picked in minutes, a discount, extra Bilt points | Nothing |
| **Restaurant, bar or studio** | Groups on slow nights, an agent that bids for them within their limits | A small fee per group won, only when they win (through Whop) |
| **Bilt** | Bookings, members using points every weekend | Nothing |
| **PickMe** | The per-win fee | Hosting and AI calls |

Owners control everything from the dashboard: where the deal starts, the most it can go to, which nights are slow (the agent tries harder), a cap of groups per night, and an on/off switch. They see every move their agent made and why. Rival places always show as "Rival A, B, C".

---

## The dashboard

`/dashboard` has three views (top right, "Demo view"):

| View | What you see |
|---|---|
| **PickMe** (admin) | A 3D sphere of every place, a golden pass per group, a tab per group with a close-up and bars replaying the negotiation, "Simulate a busy night" |
| **Restaurant owner** | The place's deal settings, its agent's moves and reasons, rivals unnamed |
| **Customer** | The group chat in a phone (live, after pairing) and the golden ticket |

Plus an **Audit log** of every request, offer, raise, booking and setting change, and a **Simulate friends** button that plays the other people in the chat for demos.

---

## Under the hood

```mermaid
flowchart TB
  subgraph Chat
    IM[iMessage group] <--> SB[Sendblue]
  end
  SB -- webhook --> APP
  subgraph Netlify
    APP["Hono app (src/app.ts)"]
    BOT["Chat brain (src/bot.ts)"]
    UND["Reader (src/understand.ts)"]
    OFF["Narrow + tables (src/offers.ts)"]
    NEG["Agents (src/negotiate.ts)"]
    STORE[(Netlify Blobs)]
    DASH["Dashboard (src/dashboard.ts)"]
  end
  APP --> BOT
  BOT --> UND
  BOT --> OFF
  BOT --> NEG
  UND --> GEM[Gemini]
  NEG --> GEM
  OFF --> BILT[Bilt Member MCP]
  BOT --> BILT
  BOT --> STORE
  DASH --> STORE
  WHOP[Whop] -- payments + sign-in --> APP
```

| Piece | Tool | Why |
|---|---|---|
| Chat | Sendblue (iMessage) | Lives where groups already talk, no app to download |
| Places, tables, booking | Bilt Member MCP (`omnisearch`, `get_reservation_availability`, `make_reservation`, `get_classes_at_location`) | Real places, real open tables, real bookings |
| Understanding | Gemini (rules first, AI fills gaps) | "me and 2 friends", "make it Friday", a bare "3" read correctly |
| Agents | Gemini, clamped to owner limits | Each place decides raise, hold or pass, and can never go past its max |
| Payments + sign-in | Whop embedded checkout + Sign in with Whop | Owners pay to turn their agent on |
| Server | Hono on Netlify | One small TypeScript app |
| Storage | Netlify Blobs (local files in dev) | Sessions, places, events, bookings |
| Image cards | satori + resvg | Offer cards and the golden ticket in the chat |
| 3D | three.js | The sphere and the group close-up |

**Safety rails:** bookings are a dry run unless `BOOKING_MODE=live`. Agents never exceed the owner's max. Every AI call has a plain fallback, so PickMe still works with `AI=off`. The live mirror stores only paired chats, shows friends as "Friend 1, 2, 3" and never stores phone numbers.

---

## Run it yourself

```bash
npm install
cp .env.example .env        # fill it in (table below)
npm run bilt:login          # sign in to your Bilt account
npm run dev                 # http://localhost:3000
```

Point a Sendblue receive webhook at `/webhooks/sendblue`, then open `http://localhost:3000/dashboard`.

**Deploy:** `netlify deploy --prod` (see `DEPLOY.md`).

**Tests:** `npm run test:offline` runs the whole flow with a fake Bilt, a fake Sendblue and no AI (12 checks). `npx tsx scripts/test-ai.ts` shows how Gemini reads sample messages.

### Settings (`.env` / Netlify)

| Name | What it is |
|---|---|
| `SENDBLUE_API_KEY_ID`, `SENDBLUE_API_SECRET`, `SENDBLUE_FROM_NUMBER` | iMessage sending |
| `BILT_MCP_URL`, `BILT_CLIENT_ID`, `BILT_*_URL`, `BILT_REFRESH_TOKEN` | Bilt sign-in and tools |
| `GEMINI_API_KEY` | Understanding and agents (optional `ANTHROPIC_API_KEY` as backup) |
| `WHOP_PLAN_ID`, `WHOP_CLIENT_ID`, `WHOP_CLIENT_SECRET`, `WHOP_WEBHOOK_SECRET`, `WHOP_ADMIN_EMAILS` | Payments, sign-in, admins |
| `DASHBOARD_KEY`, `SESSION_SECRET` | Dashboard access and login cookie |
| `BOOKING_MODE` | `live` books for real; anything else is a dry run |
| `AI` | `off` turns every AI call off (rules only) |

Never commit `.env`.

### Where things are

| File | What it does |
|---|---|
| `src/bot.ts` | The chat brain: plan, questions, bidding, votes, booking, day-of help, demo friends |
| `src/parse.ts` | Reads plans with rules: day, time, size, food, area |
| `src/understand.ts` | Gemini reader for what the rules miss |
| `src/offers.ts` | Narrows 1,000+ places and checks real tables |
| `src/negotiate.ts` | Each place's agent: raise, hold or pass within limits |
| `src/fitness.ts`, `src/studios.ts` | Group workouts and studio bids |
| `src/bilt/` | Bilt sign-in and tools |
| `src/chat/sendblue.ts` | iMessage in and out |
| `src/dashboard.ts` | The dashboard (all three views) |
| `src/live.ts`, `src/simulate.ts` | Group history and "Simulate a busy night" |
| `src/mirror.ts` | Pairing code and live chat mirror |
| `src/whop*.ts` | Whop checkout, sign-in and webhooks |
| `src/card.ts` | Image cards sent in the chat |
| `scripts/test-offline.ts` | End-to-end test with fakes |

---

## Honest notes

- The places, open tables and booking flow are real Bilt data. The deal settings (discounts, points, limits) are sample numbers for the demo.
- "Simulate a busy night" and "Simulate friends" are clearly labeled demo tools. They never book or text anyone.
- Next steps: sign up real places, more cities, and owners setting deals from their phone.
