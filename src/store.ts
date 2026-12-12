// Tiny JSON store. Uses Netlify Blobs when running on Netlify, local files otherwise.
// Netlify Server scales to zero when idle, so nothing important can live only in memory.
import fs from "node:fs";
import path from "node:path";

type Backend = {
  get(key: string): Promise<any | null>;
  set(key: string, value: any): Promise<void>;
  del(key: string): Promise<void>;
  list(prefix: string): Promise<string[]>;
};

const fileBackend = (dir: string): Backend => ({
  async get(key) {
    try { return JSON.parse(fs.readFileSync(path.join(dir, `${key}.json`), "utf8")); } catch { return null; }
  },
  async set(key, value) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${key}.json`), JSON.stringify(value, null, 2));
  },
  async del(key) {
    try { fs.unlinkSync(path.join(dir, `${key}.json`)); } catch { /* already gone */ }
  },
  async list(prefix) {
    try { return fs.readdirSync(dir).filter((f) => f.startsWith(prefix) && f.endsWith(".json")).map((f) => f.slice(0, -5)); } catch { return []; }
  },
});

let backend: Backend | null = null;

async function getBackend(): Promise<Backend> {
  if (backend) return backend;
  const onNetlify = !!(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT || process.env.SITE_ID);
  if (onNetlify && process.env.STORAGE !== "file") {
    try {
      const { getStore } = await import("@netlify/blobs");
      const store = getStore({ name: "pickme", consistency: "strong" });
      backend = {
        async get(key) { return (await store.get(key, { type: "json" })) ?? null; },
        async set(key, value) { await store.setJSON(key, value); },
        async del(key) { await store.delete(key); },
        async list(prefix) { return (await store.list({ prefix })).blobs.map((b) => b.key); },
      };
      console.log("[store] using Netlify Blobs");
      return backend;
    } catch (e: any) {
      console.error("[store] Blobs unavailable, falling back to files:", e.message);
    }
  }
  backend = fileBackend(path.resolve("data/store"));
  return backend;
}

export async function getJSON<T>(key: string, fallback: T): Promise<T> {
  const v = await (await getBackend()).get(key);
  return (v ?? fallback) as T;
}

export async function setJSON(key: string, value: unknown) {
  await (await getBackend()).set(key, value);
}

// Safe key for things like group ids
export const k = (s: string) => s.replace(/[^a-zA-Z0-9_-]/g, "_");

export async function delKey(key: string) {
  await (await getBackend()).del(key);
}

export async function listKeys(prefix: string): Promise<string[]> {
  return (await getBackend()).list(prefix);
}
