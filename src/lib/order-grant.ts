import { createHmac, timingSafeEqual } from "node:crypto";
import { isOrderPhone } from "./order-search";

function sign(payload: string, secret: string) {
  return createHmac("sha256", secret).update("order-grant:v1:" + payload).digest("base64url");
}

export function createOrderGrant(phone: string, secret: string) {
  const payload = phone + "." + (Math.floor(Date.now() / 1000) + 900);
  return payload + "." + sign(payload, secret);
}

export function orderGrantPhone(grant: string | undefined, secret: string) {
  if (!grant || !/^0[0-9]{9}\.[0-9]{10}\.[A-Za-z0-9_-]{43}$/.test(grant)) return "";
  const [phone, expires, signature] = grant.split(".");
  const expected = sign(phone + "." + expires, secret);
  if (!isOrderPhone(phone) || Number(expires) <= Date.now() / 1000 ||
      !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return "";
  return phone;
}
