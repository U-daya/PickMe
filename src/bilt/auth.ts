// Bilt OAuth (PKCE) sign-in with token storage and auto-refresh.
import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { exec } from "node:child_process";
import { getJSON, setJSON } from "../store.js";

const TOKEN_FILE = path.resolve("tokens/bilt.json");

const cfg = {
  mcpUrl: process.env.BILT_MCP_URL ?? "https://mcp.bilt.com/mcp",
  clientId: process.env.BILT_CLIENT_ID ?? "hackathon-connector",
  authUrl: process.env.BILT_AUTH_URL ?? "https://www.bilt.com/realms/BILT/protocol/openid-connect/auth",
  tokenUrl: process.env.BILT_TOKEN_URL ?? "https://www.bilt.com/realms/BILT/protocol/openid-connect/token",
  redirectUri: process.env.BILT_REDIRECT_URI ?? "http://localhost:45454/callback",
  scope: process.env.BILT_SCOPE ?? "openid",
  sendResource: (process.env.BILT_SEND_RESOURCE ?? "true") === "true",
};

type Tokens = { access_token: string; refresh_token?: string; expires_at: number };

function b64url(buf: Buffer) {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Tokens live in the store (Netlify Blobs in production) and in tokens/bilt.json locally.
// On first run in production, BILT_REFRESH_TOKEN seeds the store.
async function save(t: any): Promise<Tokens> {
  const tokens: Tokens = {
    access_token: t.access_token,
    refresh_token: t.refresh_token,
    expires_at: Date.now() + (t.expires_in ?? 900) * 1000,
  };
  await setJSON("bilt_tokens", tokens);
  try {
    fs.mkdirSync(path.dirname(TOKEN_FILE), { recursive: true });
    fs.writeFileSync(TOKEN_FILE, JSON.stringify(tokens, null, 2));
  } catch { /* read-only filesystem in production is fine */ }
  return tokens;
}

async function load(): Promise<Tokens | null> {
  const stored = await getJSON<Tokens | null>("bilt_tokens", null);
  if (stored) return stored;
  try { return JSON.parse(fs.readFileSync(TOKEN_FILE, "utf8")); } catch { /* fall through */ }
  if (process.env.BILT_REFRESH_TOKEN) return { access_token: "", refresh_token: process.env.BILT_REFRESH_TOKEN, expires_at: 0 };
  return null;
}

async function tokenRequest(body: Record<string, string>) {
  if (cfg.sendResource) body.resource = cfg.mcpUrl;
  const res = await fetch(cfg.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Token request failed (${res.status}): ${JSON.stringify(json)}`);
  return json;
}

function openBrowser(url: string) {
  const cmd = process.platform === "win32" ? `start "" "${url}"`
    : process.platform === "darwin" ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => {});
}

export async function login(): Promise<Tokens> {
  const verifier = b64url(crypto.randomBytes(32));
  const challenge = b64url(crypto.createHash("sha256").update(verifier).digest());
  const state = b64url(crypto.randomBytes(16));
  const redirect = new URL(cfg.redirectUri);

  const params = new URLSearchParams({
    client_id: cfg.clientId,
    response_type: "code",
    redirect_uri: cfg.redirectUri,
    scope: cfg.scope,
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });
  if (cfg.sendResource) params.set("resource", cfg.mcpUrl);
  const url = `${cfg.authUrl}?${params}`;

  const code: string = await new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const u = new URL(req.url ?? "/", redirect.origin);
      if (u.pathname !== redirect.pathname) { res.writeHead(404).end(); return; }
      const err = u.searchParams.get("error");
      if (err) { res.end(`Sign-in failed: ${err}`); server.close(); reject(new Error(err)); return; }
      if (u.searchParams.get("state") !== state) { res.end("State mismatch"); server.close(); reject(new Error("state mismatch")); return; }
      res.end("Signed in to Bilt. You can close this tab.");
      server.close();
      resolve(u.searchParams.get("code")!);
    });
    server.listen(Number(redirect.port), redirect.hostname, () => {
      console.log("Opening Bilt sign-in. If the browser does not open, visit:\n" + url);
      openBrowser(url);
    });
  });

  const t = await tokenRequest({
    grant_type: "authorization_code",
    code,
    redirect_uri: cfg.redirectUri,
    client_id: cfg.clientId,
    code_verifier: verifier,
  });
  return await save(t);
}

export async function getAccessToken(forceRefresh = false): Promise<string> {
  const t = await load();
  if (!t) throw new Error("Not signed in. Run: npm run bilt:login");
  if (!forceRefresh && t.expires_at - 60_000 > Date.now()) return t.access_token;
  if (!t.refresh_token) throw new Error("Session expired. Run: npm run bilt:login");
  const fresh = await tokenRequest({
    grant_type: "refresh_token",
    refresh_token: t.refresh_token,
    client_id: cfg.clientId,
  });
  if (!fresh.refresh_token) fresh.refresh_token = t.refresh_token;
  return (await save(fresh)).access_token;
}

export const biltConfig = cfg;
