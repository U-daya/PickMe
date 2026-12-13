// Sign in with Whop (OAuth 2.1 + PKCE). Restaurant owners log into their dashboard with their Whop account.
// Docs: https://docs.whop.com/developer/guides/oauth
import crypto from "node:crypto";
import type { Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";

const API = "https://api.whop.com/oauth";
export type Who = { email: string; name?: string; admin: boolean };

const b64url = (b: Buffer) => b.toString("base64url");
const secret = () => process.env.SESSION_SECRET || process.env.WHOP_CLIENT_SECRET || process.env.DASHBOARD_KEY || "pickme-dev";
const sign = (v: string) => crypto.createHmac("sha256", secret()).update(v).digest("base64url");
const redirectUri = (c: Context) => (process.env.PUBLIC_URL || new URL(c.req.url).origin).replace(/\/$/, "") + "/auth/whop/callback";
const secure = (c: Context) => new URL(c.req.url).protocol === "https:";
const admins = () => (process.env.WHOP_ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);

export const whopLoginOn = () => !!process.env.WHOP_CLIENT_ID;

// Step 1: send the owner to Whop's consent screen
export function startLogin(c: Context) {
  if (!whopLoginOn()) return c.text("Sign in with Whop is not set up yet (add WHOP_CLIENT_ID).", 503);
  const verifier = b64url(crypto.randomBytes(32));
  const state = b64url(crypto.randomBytes(16));
  const challenge = b64url(crypto.createHash("sha256").update(verifier).digest());
  setCookie(c, "pm_oauth", `${state}.${verifier}`, { httpOnly: true, secure: secure(c), sameSite: "Lax", path: "/auth", maxAge: 600 });
  const u = new URL(`${API}/authorize`);
  u.search = new URLSearchParams({
    response_type: "code", client_id: process.env.WHOP_CLIENT_ID!, redirect_uri: redirectUri(c),
    scope: "openid profile email", state, nonce: b64url(crypto.randomBytes(16)),
    code_challenge: challenge, code_challenge_method: "S256",
  }).toString();
  return c.redirect(u.toString());
}

// Step 2: Whop sends them back with a code; trade it for a token, read who they are, set a signed session
export async function finishLogin(c: Context) {
  const [state, verifier] = (getCookie(c, "pm_oauth") ?? "").split(".");
  deleteCookie(c, "pm_oauth", { path: "/auth" });
  const code = c.req.query("code");
  if (!code || !state || c.req.query("state") !== state) return c.redirect("/dashboard?login=failed");
  try {
    const body: Record<string, string> = { grant_type: "authorization_code", code, redirect_uri: redirectUri(c), client_id: process.env.WHOP_CLIENT_ID!, code_verifier: verifier };
    if (process.env.WHOP_CLIENT_SECRET) body.client_secret = process.env.WHOP_CLIENT_SECRET;
    const tok = await fetch(`${API}/token`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const t: any = await tok.json();
    if (!tok.ok || !t.access_token) throw new Error(t.error_description || t.error || `token ${tok.status}`);
    const info: any = await (await fetch(`${API}/userinfo`, { headers: { Authorization: `Bearer ${t.access_token}` } })).json();
    const email = String(info.email ?? "").toLowerCase();
    if (!email) throw new Error("Whop did not share an email");
    const payload = b64url(Buffer.from(JSON.stringify({ email, name: info.name || info.preferred_username || "", exp: Date.now() + 7 * 864e5 })));
    setCookie(c, "pm_session", `${payload}.${sign(payload)}`, { httpOnly: true, secure: secure(c), sameSite: "Lax", path: "/", maxAge: 7 * 86400 });
    return c.redirect("/dashboard");
  } catch (e: any) {
    console.error("[whop login]", e.message);
    return c.redirect("/dashboard?login=failed");
  }
}

export function logout(c: Context) { deleteCookie(c, "pm_session", { path: "/" }); return c.redirect("/dashboard"); }

// Who is calling: the dashboard key (admin), or a Whop session (admin if listed in WHOP_ADMIN_EMAILS, else an owner)
export function whoIs(c: Context): Who | null {
  const need = process.env.DASHBOARD_KEY;
  const key = c.req.header("x-dashboard-key");
  if (!need || (key && key === need)) return { email: "", admin: true };
  const raw = getCookie(c, "pm_session");
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig || sign(payload).length !== sig.length || !crypto.timingSafeEqual(Buffer.from(sign(payload)), Buffer.from(sig))) return null;
  try {
    const s = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (Date.now() > s.exp) return null;
    return { email: s.email, name: s.name, admin: admins().includes(s.email) };
  } catch { return null; }
}
