// Whop: a restaurant pays for a PickMe membership -> its agent turns on.
// Membership ends -> its agent turns off.
import crypto from "node:crypto";
import { listMerchants, updateMerchant } from "./merchants.js";
import { getJSON, setJSON } from "./store.js";
import { logEvent } from "./events.js";

// Whop signs with Standard Webhooks headers, but uses the ws_ secret's raw bytes as the HMAC key.
export function verifyWhop(rawBody: string, headers: Record<string, string | undefined>): boolean {
  const secret = process.env.WHOP_WEBHOOK_SECRET;
  if (!secret) return true; // not configured yet: accept (demo setup)
  const id = headers["webhook-id"], ts = headers["webhook-timestamp"], sig = headers["webhook-signature"];
  if (!id || !ts || !sig) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 5 * 60) return false; // replay window
  const expected = crypto.createHmac("sha256", Buffer.from(secret, "utf8")).update(`${id}.${ts}.${rawBody}`).digest("base64");
  return sig.split(" ").some((part) => {
    const [, value] = part.split(",");
    return value && value.length === expected.length && crypto.timingSafeEqual(Buffer.from(value), Buffer.from(expected));
  });
}

type Pending = { merchantId: string; email?: string; at: string };

// The dashboard's "Join with Whop" button records who is about to pay.
export async function markPendingJoin(merchantId: string, email?: string) {
  await setJSON("whop_pending", { merchantId, email, at: new Date().toISOString() } satisfies Pending);
}

function pickEmail(data: any): string | undefined {
  return data?.user?.email ?? data?.email ?? data?.member?.email ?? data?.customer?.email ?? undefined;
}

async function findMerchantFor(data: any): Promise<string | null> {
  const list = await listMerchants();
  // 1) Explicit metadata, if the checkout link carried it
  const metaId = data?.metadata?.merchant_id ?? data?.metadata?.merchantId;
  if (metaId && list.some((m) => m.id === metaId)) return metaId;
  // 2) Same membership we saw before (renewals, cancellations)
  const byMembership = list.find((m) => m.whop?.membershipId && m.whop.membershipId === (data?.membership_id ?? data?.id));
  if (byMembership) return byMembership.id;
  // 3) Email the owner typed on the dashboard
  const email = pickEmail(data)?.toLowerCase();
  const byEmail = email && list.find((m) => m.whop?.email?.toLowerCase() === email);
  if (byEmail) return byEmail.id;
  // 4) Most recent "Join with Whop" click in the last hour
  const pending = await getJSON<Pending | null>("whop_pending", null);
  if (pending && Date.now() - Date.parse(pending.at) < 60 * 60 * 1000) return pending.merchantId;
  return null;
}

const TURN_ON = new Set(["membership.activated", "membership.went_valid", "payment.succeeded", "membership.renewed"]);
const TURN_OFF = new Set(["membership.deactivated", "membership.went_invalid", "membership.cancelled", "refund.created"]);

export async function handleWhopEvent(event: any): Promise<{ ok: boolean; note: string }> {
  const type: string = event?.type ?? event?.action ?? "";
  const data = event?.data ?? {};
  if (!TURN_ON.has(type) && !TURN_OFF.has(type)) return { ok: true, note: `ignored ${type}` };

  const merchantId = await findMerchantFor(data);
  if (!merchantId) {
    await logEvent({ type: "whop", text: `Whop ${type} received, but no restaurant matched` });
    return { ok: true, note: "no matching restaurant" };
  }

  const on = TURN_ON.has(type);
  const m = await updateMerchant(merchantId, (x) => {
    x.active = on;
    x.whop = {
      ...x.whop,
      email: pickEmail(data) ?? x.whop?.email,
      membershipId: data?.membership_id ?? (type.startsWith("membership") ? data?.id : x.whop?.membershipId),
      status: on ? "active" : "inactive",
      updatedAt: new Date().toISOString(),
    };
  });
  if (on) await setJSON("whop_pending", null);
  await logEvent({ type: "whop", merchantId, text: `${m?.name} ${on ? "joined PickMe through Whop. Agent is live" : "left PickMe. Agent turned off"}` });
  return { ok: true, note: `${m?.name} -> ${on ? "active" : "inactive"}` };
}
