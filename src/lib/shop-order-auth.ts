import { randomBytes, createHmac, timingSafeEqual } from "node:crypto";

export const SHOP_ORDER_COOKIE = "seleven_shop_session";
export const SHOP_ORDER_TTL = 8 * 60 * 60;

function signature(expires: string) {
  const secret = process.env.SHOP_SESSION_SECRET;
  if (!secret || secret.length < 32) return "";
  return createHmac("sha256", secret)
    .update("shop-email-session:v2:" + expires)
    .digest("base64url");
}
export function createShopSession(now = Date.now()) {
  const expires = String(Math.floor(now / 1000) + SHOP_ORDER_TTL);
  const id = randomBytes(16).toString("hex");
  const sig = signature(id + "." + expires);
  return sig ? id + "." + expires + "." + sig : "";
}
export function validShopSession(token: unknown, now = Date.now()) {
  if (
    typeof token !== "string" ||
    !/^[a-f0-9]{32}\.\d{10}\.[A-Za-z0-9_-]{43}$/.test(token)
  )
    return false;
  const [id, expires, sig] = token.split(".");
  const expected = signature(id + "." + expires);
  return Boolean(
    expected &&
    Number(expires) > now / 1000 &&
    Number(expires) <= Math.floor(now / 1000) + SHOP_ORDER_TTL &&
    timingSafeEqual(Buffer.from(sig), Buffer.from(expected)),
  );
}
