# PickMe

**Your group chat asks. Nearby places compete. You're in.**

PickMe is a bot you add to an iMessage group. Tag it with a plan, and real places on Bilt bid for your group with discounts and Bilt points. The group votes, and PickMe books it.

[Live site](https://pickme-bilt.netlify.app) · [Dashboard](https://pickme-bilt.netlify.app/dashboard) · Built solo at EEG/Hack @ Bilt, December 2026

![How PickMe works: ask in the group chat, places bid, the group is booked](docs/readme/how.png)

## Why

Friend groups spend forty messages deciding where to go. Meanwhile, restaurants, bars and gyms sit half empty on a Tuesday and would happily offer a deal to fill seats. PickMe puts those two in the same conversation.

![Who gets what: the group gets a deal for free, the place fills tables and pays only when it wins, Bilt gets bookings](docs/readme/wins.png)

## The one rule the agents follow

Every place has its own AI agent. The owner sets where it starts and the most it can give. The agent fights for the group, round by round, but it can never cross that max.

![An agent's bids climbing from 20% to 30% and stopping at the owner's max](docs/readme/rule.png)

## How it's built

![iMessage talks to PickMe, PickMe talks to Bilt; Whop and the dashboard sit beside PickMe](docs/readme/built.png)

| Part | Built with |
|---|---|
| Chat | iMessage through Sendblue |
| Places, open tables, booking | Bilt Member MCP: `omnisearch`, `get_reservation_availability`, `make_reservation`, `get_classes_at_location` |
| Understanding messages | Rules first, Gemini for the tricky ones ("me and 2 friends", "make it Friday") |
| The agents | Gemini, clamped to each owner's limits in code |
| Payments and sign-in | Whop embedded checkout and Sign in with Whop |
| App and storage | TypeScript, Hono, Netlify, Netlify Blobs |
| Chat image cards, 3D views | satori + resvg, three.js |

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

## For places: the dashboard

`/dashboard` is where owners set their deal (start, max, slow nights, groups per night), turn their agent on with Whop, and see every move their agent made and why. Rival places always show as "Rival A, B, C".

The admin view adds a 3D map of every place and group, a close-up of each negotiation, a full audit log, and two clearly labeled demo buttons: **Simulate a busy night** and **Simulate friends**. Neither one books or texts anyone.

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

## Honest notes

The places, open tables and booking flow come from real Bilt data. The deal settings are sample numbers for the demo.
