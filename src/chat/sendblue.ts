// Sendblue iMessage: send to a group or a person, and parse inbound webhooks.
import "dotenv/config";
import { mirrorOut } from "../mirror.js";
import { k } from "../store.js";

const BASE = process.env.SENDBLUE_BASE_URL ?? "https://api.sendblue.co";
const headers = {
  "Content-Type": "application/json",
  "sb-api-key-id": process.env.SENDBLUE_API_KEY_ID ?? "",
  "sb-api-secret-key": process.env.SENDBLUE_API_SECRET ?? "",
};
const FROM = process.env.SENDBLUE_FROM_NUMBER ?? "";

export type Inbound = {
  text: string;
  from: string;
  groupId?: string;
  participants: string[];
  handle?: string;
  raw: any;
};

export function parseInbound(body: any): Inbound | null {
  if (!body || body.is_outbound) return null; // ignore our own messages
  if (!body.content) return null;
  return {
    text: String(body.content),
    from: body.from_number ?? body.number,
    groupId: body.group_id || undefined,
    participants: body.participants ?? [],
    handle: body.message_handle,
    raw: body,
  };
}

async function post(path: string, body: any) {
  const res = await fetch(`${BASE}${path}`, { method: "POST", headers, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Sendblue ${path} failed (${res.status}): ${JSON.stringify(json)}`);
  return json;
}

export function sendToGroup(groupId: string, content: string) {
  void mirrorOut(k(groupId), content);
  return post("/api/send-group-message", { group_id: groupId, content, from_number: FROM });
}

export function sendToPerson(number: string, content: string) {
  void mirrorOut(k(number), content);
  return post("/api/send-message", { number, content, from_number: FROM });
}

// Reply in the same place the message came from.
export function reply(msg: Inbound, content: string) {
  return msg.groupId ? sendToGroup(msg.groupId, content) : sendToPerson(msg.from, content);
}

// Text plus an image (offer cards). If the image can't be sent, the text still goes out.
// With an image the text stays one short line (the card shows the details); without one, the full text goes out
export async function replyWithImage(msg: Inbound, content: string, mediaUrl: string | null, short?: string) {
  if (!mediaUrl) return reply(msg, content);
  const full = content;
  content = short ?? content;
  try {
    const sent = msg.groupId
      ? await post("/api/send-group-message", { group_id: msg.groupId, content, media_url: mediaUrl, from_number: FROM })
      : await post("/api/send-message", { number: msg.from, content, media_url: mediaUrl, from_number: FROM });
    void mirrorOut(k(msg.groupId ?? msg.from), content, mediaUrl);
    return sent;
  } catch (e: any) {
    console.error("[sendblue] image send failed, sending text:", e.message);
    return reply(msg, full);
  }
}

// The "..." bubble while agents bid. Sendblue documents it for 1:1 chats; for groups we try anyway
// (their feature page says groups work) and fall back to one short text line if Sendblue says no.
let groupTypingRefused = false; // once Sendblue says no for groups, stop asking
export async function showTyping(msg: Inbound) {
  if (msg.groupId && groupTypingRefused) return false;
  try {
    const res: any = msg.groupId
      ? await post("/api/send-typing-indicator", { group_id: msg.groupId, from_number: FROM })
      : await post("/api/send-typing-indicator", { number: msg.from, from_number: FROM });
    const ok = !res?.status || String(res.status).toUpperCase() === "SENT";
    if (msg.groupId) { console.log("[typing] group typing indicator:", ok ? "sent" : `refused ${JSON.stringify(res).slice(0, 200)}`); if (!ok) groupTypingRefused = true; }
    return ok;
  } catch (e: any) {
    if (msg.groupId) { console.log("[typing] group typing indicator refused:", e.message.slice(0, 200)); groupTypingRefused = true; }
    return false;
  }
}
