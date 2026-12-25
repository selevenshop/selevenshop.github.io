import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextResponse } from "next/server";

export function orderAccessToken(orderId: string, secret: string): string {
  return createHmac("sha256", secret).update("seleven:order-access:v1:" + orderId).digest("base64url");
}

export function validOrderAccessToken(orderId: string, secret: string, candidate: unknown): boolean {
  if (typeof candidate !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(candidate)) return false;
  const expected = Buffer.from(orderAccessToken(orderId, secret));
  const actual = Buffer.from(candidate);
  return actual.length === expected.length && timingSafeEqual(expected, actual);
}

export function receiptCookieName(orderId: string) {
  return "seleven_receipt_" + orderId;
}

export function grantReceiptAccess(response: NextResponse, orderId: string, token: string, request: Request) {
  response.cookies.set(receiptCookieName(orderId), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: new URL(request.url).protocol === "https:" || process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 90,
    path: "/api/order",
  });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
