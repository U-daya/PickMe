# PickMe

**Bilt businesses compete for your group chat.**

Friends text "dinner tuesday, 6 of us?" in their iMessage group. Restaurant agents reply with competing offers, built from real Bilt availability: "pick me, pick me!" The group picks one, and it books for real through the Bilt Member MCP.

Built solo at EEG/Hack @ Bilt, December 2026.

## How it works

1. A friend asks for plans in an iMessage group (Sendblue).
2. Each restaurant's agent checks real tables through the Bilt Member MCP and builds an offer from the owner's rules.
3. Offers arrive one by one in the chat.
4. The group replies with a number, and PickMe books it through Bilt.

## Pieces

- `src/bot.ts`: the group chat brain (request, offers, pick, book)
- `src/offers.ts`: each restaurant's agent checks real Bilt tables and builds its offer
- `src/dashboard.ts`: restaurant owner dashboard at `/dashboard`
- `src/whop.ts`: Whop membership turns a restaurant's agent on or off
- `src/store.ts`: Netlify Blobs in production, local files in development
- `netlify/server/index.ts`: Netlify Server entry (see DEPLOY.md)

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and fill it in
3. `npm run bilt:login` (signs in to your own Bilt account)
4. `npm run dev`, then point a Sendblue receive webhook at `/webhooks/sendblue`
5. Open `http://localhost:3000/dashboard`
