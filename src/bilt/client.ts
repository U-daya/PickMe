// Bilt Member MCP client. Retries once with a refreshed token on auth errors.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { getAccessToken, biltConfig } from "./auth.js";

let client: Client | null = null;

async function connect(forceRefresh = false): Promise<Client> {
  const token = await getAccessToken(forceRefresh);
  const transport = new StreamableHTTPClientTransport(new URL(biltConfig.mcpUrl), {
    requestInit: { headers: { Authorization: `Bearer ${token}` } },
  });
  const c = new Client({ name: "pickme", version: "0.1.0" });
  await c.connect(transport);
  return c;
}

function isAuthError(e: unknown) {
  const m = String((e as any)?.message ?? e);
  return /401|unauthori[sz]ed|invalid_token|expired/i.test(m);
}

async function withClient<T>(fn: (c: Client) => Promise<T>): Promise<T> {
  try {
    client ??= await connect();
    return await fn(client);
  } catch (e) {
    if (!isAuthError(e)) throw e;
    await client?.close().catch(() => {});
    client = await connect(true);
    return await fn(client);
  }
}

export const listTools = () => withClient((c) => c.listTools());

export async function callTool(name: string, args: Record<string, unknown> = {}) {
  return withClient((c) => c.callTool({ name, arguments: args }));
}

export async function closeBilt() {
  await client?.close().catch(() => {});
  client = null;
}
