import { listLosses } from "./losses.js";
// What PickMe did for each restaurant: groups won, seats filled (and how many on slow nights),
// estimated revenue after discounts, PickMe's fee, and ratings. Powers the dashboard's results screen.
import { listMerchants } from "./merchants.js";
import { listBookings } from "./bookings.js";

// The business model, in one place (also shown on the landing page)
export const PRICING = {
  starter: { name: "Starter", monthly: 0, perDiner: 2, blurb: "Free to join. $2 per diner, only when your agent wins the group." },
  pro: { name: "Pro", monthly: 29.99, perDiner: 1, blurb: "$29.99 a month on Whop. $1 per diner, plus points bidding and slow-night mode." },
};
export const DEFAULT_SPEND_PER_HEAD = 75; // used when String hasn't read the menu prices yet

export async function results() {
  const merchants = await listMerchants();
  const bookings = (await listBookings()).filter((b) => !b.cancelled);
  const rows = merchants.map((m) => {
    const won = bookings.filter((b) => b.merchantId === m.id);
    const seats = won.reduce((n, b) => n + b.party, 0);
    const slowSeats = won.filter((b) => b.slow).reduce((n, b) => n + b.party, 0);
    const perHead = m.profile?.entreePrice ? m.profile.entreePrice + 30 : DEFAULT_SPEND_PER_HEAD; // a main plus a drink or shared plate
    const revenue = Math.round(won.reduce((n, b) => n + b.party * perHead * (1 - b.discountPct / 100), 0));
    const discountGiven = Math.round(won.reduce((n, b) => n + b.party * perHead * (b.discountPct / 100), 0));
    const plan = m.whop?.status === "active" ? PRICING.pro : PRICING.starter;
    const fee = Math.round(seats * plan.perDiner * 100) / 100;
    const ratings = m.ratings ?? [];
    const offers = m.stats?.offers ?? 0, wins = m.stats?.wins ?? 0;
    return {
      id: m.id, name: m.name, active: m.active, plan: plan.name,
      offers, wins, winRate: offers ? Math.round((wins / offers) * 100) : 0,
      seats, slowSeats, revenue, discountGiven, kept: Math.round(revenue - fee), perHead, perHeadKnown: !!m.profile?.entreePrice, fee,
      avgDiscount: won.length ? Math.round(won.reduce((n, b) => n + b.discountPct, 0) / won.length) : null,
      rating: ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10 : null, ratingCount: ratings.length,
      beat: [...new Set(won.flatMap((b) => b.rivals))],
    };
  });
  const total = {
    groups: bookings.length, seats: rows.reduce((n, r) => n + r.seats, 0), slowSeats: rows.reduce((n, r) => n + r.slowSeats, 0),
    revenue: rows.reduce((n, r) => n + r.revenue, 0), fees: Math.round(rows.reduce((n, r) => n + r.fee, 0) * 100) / 100,
  };
  const losses = (await listLosses()).slice(0, 200);
  return { rows, total, bookings: bookings.slice(0, 20), pricing: PRICING, losses };
}
