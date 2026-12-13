# PickMe

**Your group chat asks. Nearby places compete. You're in.**

1,183 real Bilt places · live table checks · AI agents negotiate in rounds · every move logged

PickMe is a bot you add to an iMessage group. Tag it with a plan, and real places on Bilt bid for your group with discounts and Bilt points. The group votes, and PickMe books it.

[Demo video](https://www.youtube.com/watch?v=O8wWBCyFbHM) · [Live site](https://pickme-bilt.netlify.app) · [Dashboard](https://pickme-bilt.netlify.app/dashboard) · Built solo at EEG/Hack @ Bilt, December 2026

![How PickMe works: ask in the group chat, places bid, the group is booked](docs/readme/how.png)

<br>

## Why

Friend groups spend forty messages deciding where to go. Meanwhile, restaurants, bars and gyms sit half empty on a Tuesday and would happily offer a deal to fill seats. PickMe puts those two in the same conversation.

![Who gets what: the group gets a deal for free, the place fills tables and pays only when it wins, Bilt gets bookings](docs/readme/wins.png)

<br>

## The one rule the agents follow

Every place has its own AI agent. The owner sets where it starts and the most it can give. The agent fights for the group, round by round, but it can never cross that max.

![An agent's bids climbing from 20% to 30% and stopping at the owner's max](docs/readme/rule.png)

<br>

## How it's built

![iMessage talks to PickMe, PickMe talks to Bilt; Whop and the dashboard sit beside PickMe](docs/readme/built.png)

| Part | Service | What it does here |
|---|---|---|
| Chat | **Sendblue** | Sends and receives the iMessages, in groups and one to one |
| Places, tables, booking | **Bilt Member MCP** | `omnisearch` finds places, `get_reservation_availability` checks real open tables, `make_reservation` books, `get_classes_at_location` finds fitness classes |
| Understanding messages | **Gemini** | Reads what the rules miss ("me and 2 friends", "make it Friday", a bare "3") |
| The agents | **Gemini** | Each place's agent decides raise, hold or pass. Code clamps every bid to the owner's limits |
| Backup AI | **Claude** (Anthropic API) | Takes over if Gemini fails. With both off, PickMe runs on rules alone |
| Restaurant facts | **String** | Reads each place's own website (stealth browser) and pulls cuisine, signature dishes, typical main price and vibe, so offers can say "mains about $24 after the discount" |
| Payments and sign-in | **Whop** | Embedded checkout to turn an agent on, Sign in with Whop for owners, webhooks to switch agents on and off |
| Hosting | **Netlify** | Runs the app (Netlify Server) and stores sessions, places, bookings and the event log (Netlify Blobs) |
| App | TypeScript + Hono | One small server for the webhooks, dashboard and APIs |
| Chat image cards | satori + resvg | Offer cards and the golden ticket sent in the chat |
| 3D views | three.js | The sphere and each group's close-up |

<br>

## Try it

Text these in a group with PickMe:

| Text | What happens |
|---|---|
| `@PickMe italian dinner thursday, 4 of us` | Starts a plan. Also drinks, lunch, brunch |
| `@PickMe spin saturday, 3 of us` | Fitness studios bid for a group class |
| `pickme I'm vegetarian, no sushi` | PickMe remembers the group's likes |
| `yes` | Starts the bidding |
| `2` | Your vote. Majority books it |
| `@PickMe friday instead` | Searches again with the change |
| `running late` · `we're 5` · `cancel` | Help on the day |

<br>

## How it makes money

Groups pay nothing. Places pay **$29.99 a month on Whop** to turn their agent on, plus a small fee only when they win a table. We'd find them through Bilt's dining partners and neighborhood restaurant groups.

<br>

## Why groups come back

PickMe remembers each group's likes, so every new plan in the chat gets better offers. Places get repeat groups on their slow nights, and the group never has to leave the chat.

<br>

## For places: the dashboard

`/dashboard` is where owners set their deal (start, max, slow nights, groups per night), turn their agent on with Whop, and see every move their agent made and why. Rival places always show as "Rival A, B, C".

The admin view adds a 3D map of every place and group, a close-up of each negotiation, a full audit log, and two clearly labeled demo buttons: **Simulate a busy night** and **Simulate friends**. Neither one books or texts anyone.

<br>

## Run it

```bash
npm install
cp .env.example .env     # add your keys
npm run bilt:login       # sign in to Bilt
npm run dev              # http://localhost:3000
```

Point a Sendblue webhook at `/webhooks/sendblue`. Deploy with `netlify deploy --prod`.

`npm run test:offline` runs the whole flow with a fake Bilt and a fake Sendblue (no keys needed).

Bookings are a dry run unless `BOOKING_MODE=live`. Setting `AI=off` runs on rules alone. Never commit `.env`.

<details>
<summary>Where things are in the code</summary>

| File | Job |
|---|---|
| `src/bot.ts` | The chat: questions, bidding rounds, votes, booking, day-of help |
| `src/parse.ts`, `src/understand.ts` | Reading plans: rules, then Gemini |
| `src/offers.ts` | Narrowing 1,000+ places and checking real tables |
| `src/negotiate.ts` | Each agent: raise, hold or pass, within limits |
| `src/fitness.ts`, `src/studios.ts` | Group workouts |
| `src/bilt/`, `src/chat/sendblue.ts` | Bilt and iMessage connections |
| `src/dashboard.ts` | The dashboard |
| `src/whop*.ts` | Payments and sign-in |
| `src/simulate.ts`, `src/mirror.ts` | Demo tools: busy night, live chat mirror |

</details>

<br>

## What we would ask Bilt for

While building, we hit a few things the Member MCP and Checkout can't do yet (a merchant side, group bookings where everyone earns points, deals attached to a reservation, ratings and price level). The full list, with what each would unlock: [docs/BILT-FEEDBACK.md](docs/BILT-FEEDBACK.md).

<br>

## Honest notes

The places, open tables and booking flow come from real Bilt data. The deal settings are sample numbers for the demo.
