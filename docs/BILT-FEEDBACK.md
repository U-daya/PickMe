# What PickMe needed from Bilt that isn't in the Member MCP or Checkout yet

Notes from building PickMe at EEG/Hack @ Bilt (December 2026). Each item is something we hit while building, with what it would unlock.

## 1. A merchant side of the MCP
**What we hit:** Every tool acts for the signed-in member. There is no way for a restaurant to publish an offer, set rules ("groups of 6+ on Tuesdays get 15% off") or answer a request.
**What we built instead:** Our own merchant rules and agents (the PickMe dashboard), checked against real Bilt availability.
**What it would unlock:** Bilt's Neighborhood OS merchant agents (the Sendblue launch) could compete for group requests directly, with offers Bilt can verify and honor at checkout.

## 2. Group requests and multi-member bookings
**What we hit:** No tool accepts a member ID, so one sign-in books for one member. A group of 8 is booked under one person, and only that person earns points.
**What it would unlock:** "Split the table, everyone earns points." Each friend links their Bilt account once, and the booking credits everyone.

## 3. Offers that attach to a reservation
**What we hit:** `make_reservation` takes `notes`, but nothing ties a negotiated deal (discount, perk, points multiplier) to the booking. The restaurant has to trust a free-text note.
**What it would unlock:** A structured `offer_id` on the reservation that the restaurant's POS sees, and that Bilt applies when the bill is paid with Bilt.

## 4. In-app booking for Resy restaurants
**What we hit:** Resy slots come back with `booking_method: "redirect"`, so the group gets a link instead of a one-tap booking. SevenRooms and some OpenTable slots book in-app.
**What it would unlock:** One-tap booking for every restaurant in the chat.

## 5. Fitness bookings for more than one person
**What we hit:** `book_fitness_class` books one seat for the member, paid in points or credit.
**What it would unlock:** "4 spots at Saturday spin" booked for a whole friend group.

## 6. Checkout for any merchant
**What we hit:** Bilt Checkout in the hackathon is pinned to one merchant in staging, so friends can't prepay their share of a restaurant deal.
**What it would unlock:** Each friend prepays their share in the chat. Restaurants get a guaranteed table with no no-shows, which is the main reason they would offer a deal.

## 7. Ratings, reviews and price level
**What we hit:** `omnisearch` returns names, areas and cuisines, but no ratings, reviews or price level. When a group says "anywhere, best rated", there is nothing from Bilt to rank by.
**What we built instead:** Our own ranking from group ratings after dinner, how often groups picked a place, and Bilt's "similar to places this member books".
**What it would unlock:** Better picks on the first try, and price level would let PickMe match a group's budget ("cheap eats", "nice dinner").

## 8. Smaller things
- `get_reservation_availability` sometimes returns the same time twice (once per platform). A `bookable_in_app` flag per slot would save every client the `platform_info` lookup.
- No tool changes a reservation's party size or time. When a group goes from 6 to 5, PickMe can only tell the restaurant through its own dashboard; a `modify_reservation` tool would keep Bilt's record right.
- `get_classes_at_location` doesn't document its response fields (class id, start time, open spots, points price), so clients have to guess.
- A webhook for reservation changes (cancelled by the restaurant, time moved) would let the group chat stay in sync.
- Availability for large parties (8+) is often empty on weekends. A "private dining or large group" request type would route those to the restaurant directly.
