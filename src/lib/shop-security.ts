import { createHmac } from "node:crypto";
import { validShopSession } from "./shop-order-auth";

export function deviceProof(id: string) {
  const key = process.env.SHOP_SESSION_SECRET;
  if (!key || key.length < 32) throw Error("Device key missing");
  return createHmac("sha256", key)
    .update("device:" + id)
    .digest("base64url");
}
export async function sessionAction(action: string, token?: string) {
  const url = process.env.GOOGLE_SHEET_WEBHOOK_URL,
    secret = process.env.GOOGLE_SHEET_WEBHOOK_SECRET;
  if (!url || !secret || !token || !validShopSession(token)) return false;
  const sessionId = token.split(".")[0];
  try {
    const res = await fetch(url, {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, secret, sessionId }),
    });
    const data = await res.json();
    return res.ok && data.ok === true && data.sessionId === sessionId;
  } catch {
    return false;
  }
}
export const activeSession = (token?: string) =>
  sessionAction("checkShopSession", token);
