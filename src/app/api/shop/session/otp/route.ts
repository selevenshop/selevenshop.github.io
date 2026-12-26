import { guard } from "@/lib/request-limit";
import { deviceProof, activeSession } from "@/lib/shop-security";
import { NextRequest, NextResponse } from "next/server";
import {
  readShopChallenge,
  SHOP_OTP_COOKIE,
  SHOP_OTP_TTL,
  SHOP_ORDER_COOKIE,
} from "@/lib/shop-order-auth";

const headers = { "Cache-Control": "private, no-store" };
async function handle(request: NextRequest, send: boolean) {
  const blocked = guard(request, send ? "otp" : "captcha", send ? 12 : 30);
  if (blocked) return blocked;
  try {
    if (
      send &&
      (await activeSession(request.cookies.get(SHOP_ORDER_COOKIE)?.value))
    )
      return NextResponse.json({ authorized: true }, { headers });
    const url = process.env.GOOGLE_SHEET_WEBHOOK_URL;
    if (!url || !process.env.SHOP_SESSION_SECRET) throw Error();
    const body = send ? await request.json() : {};
    const previous = readShopChallenge(
      request.cookies.get(SHOP_OTP_COOKIE)?.value,
    )?.challengeId;
    const res = await fetch(url, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({
        pagesAction: send ? "send" : "captcha",
        captcha: body.captcha,
        captchaId: body.captchaId,
        previous,
      }),
    });
    const data = await res.json();
    if (!res.ok || data.ok !== true)
      return NextResponse.json(
        {
          message: data.message || "Chưa thể xác thực. Hãy tải lại ảnh.",
          retryAfter: data.retryAfter,
          captchaRequired: data.captchaRequired,
          challenge: data.challenge,
        },
        { headers, status: data.retryAfter ? 429 : 400 },
      );
    if (!send)
      return NextResponse.json({ id: data.id, image: data.image }, { headers });
    if (!/^[a-f0-9]{32}$/.test(data.challengeId)) throw Error();
    const raw =
      data.challengeId +
      "." +
      Math.floor(Math.min(data.expiresAt, Date.now() + 300000) / 1000);
    const response = NextResponse.json(
      { ok: true, retryAfter: 60, expiresAt: data.expiresAt },
      { headers },
    );
    response.cookies.set(
      SHOP_OTP_COOKIE,
      raw + "." + deviceProof("otp:" + raw),
      {
        httpOnly: true,
        sameSite: "strict",
        secure:
          request.nextUrl.protocol === "https:" ||
          process.env.NODE_ENV === "production",
        path: "/api/shop/session",
        maxAge: SHOP_OTP_TTL,
      },
    );
    return response;
  } catch {
    return NextResponse.json(
      { message: "Không thể kết nối dịch vụ xác thực." },
      { status: 503, headers },
    );
  }
}
export const GET = (request: NextRequest) => handle(request, false);
export const POST = (request: NextRequest) => handle(request, true);
