import { guard } from "@/lib/request-limit";

import { sessionAction, activeSession } from "@/lib/shop-security";
import { NextRequest, NextResponse } from "next/server";
import {
  createShopSession,
  SHOP_ORDER_COOKIE,
  SHOP_ORDER_TTL,
  SHOP_OTP_COOKIE,
  readShopChallenge,
} from "@/lib/shop-order-auth";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: NextRequest) {
  const pending = readShopChallenge(
    request.cookies.get(SHOP_OTP_COOKIE)?.value,
  );
  return NextResponse.json(
    {
      authorized: await activeSession(
        request.cookies.get(SHOP_ORDER_COOKIE)?.value,
      ),
      expiresAt: pending?.expiresAt ?? 0,
    },
    { headers },
  );
}

export async function POST(request: NextRequest) {
  const secret = process.env.GOOGLE_SHEET_WEBHOOK_SECRET;
  const webhookUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  if (!secret || !webhookUrl)
    return NextResponse.json(
      { message: "Chưa cấu hình xác thực." },
      { status: 503, headers },
    );
  const challenge = readShopChallenge(
    request.cookies.get(SHOP_OTP_COOKIE)?.value,
  );
  if (!challenge)
    return NextResponse.json(
      { message: "Mã đã hết hạn. Vui lòng gửi lại mã." },
      { status: 401, headers },
    );
  const blockedRequest = guard(request, "shop/session", 15);
  if (blockedRequest) return blockedRequest;
  try {
    const { code } = await request.json();
    if (typeof code !== "string" || !/^\d{6}$/.test(code))
      return NextResponse.json(
        { message: "Mã phải gồm 6 số." },
        { status: 400, headers },
      );
    const token = createShopSession();
    if (!token) throw Error();
    const sessionId = token.split(".")[0];
    const res = await fetch(webhookUrl, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "verifyShopOtp",
        secret,
        sessionId,
        challengeId: challenge.challengeId,
        code,
      }),
    });
    const data = await res.json();
    if (!res.ok || data?.ok !== true || data.sessionId !== sessionId)
      return NextResponse.json(
        { message: "Mã không đúng hoặc đã hết hạn. Thử lại hoặc gửi mã mới." },
        { status: 401, headers },
      );

    const response = NextResponse.json({ authorized: true }, { headers });
    const secure =
      request.nextUrl.protocol === "https:" ||
      process.env.NODE_ENV === "production";
    response.cookies.set(SHOP_ORDER_COOKIE, token, {
      httpOnly: true,
      sameSite: "strict",
      secure,
      path: "/",
      maxAge: SHOP_ORDER_TTL,
    });
    response.cookies.set(SHOP_OTP_COOKIE, "", {
      httpOnly: true,
      sameSite: "strict",
      secure,
      path: "/api/shop/session",
      maxAge: 0,
    });
    return response;
  } catch {
    return NextResponse.json(
      { message: "Không thể xác thực ngay lúc này." },
      { status: 503, headers },
    );
  }
}

export async function DELETE(request: NextRequest) {
  const token = request.cookies.get(SHOP_ORDER_COOKIE)?.value;
  const all = request.nextUrl.searchParams.get("all") === "1";
  if (
    token &&
    !(await sessionAction(all ? "logoutAllShop" : "logoutShop", token))
  )
    return NextResponse.json(
      { message: "Chưa thể thu hồi phiên." },
      { status: 503, headers },
    );
  const response = NextResponse.json({ authorized: false }, { headers });
  const secure =
    request.nextUrl.protocol === "https:" ||
    process.env.NODE_ENV === "production";
  response.cookies.set(SHOP_ORDER_COOKIE, "", {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(SHOP_OTP_COOKIE, "", {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: "/api/shop/session",
    maxAge: 0,
  });
  response.cookies.set("seleven_shop_orders", "", {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: "/api/shop",
    maxAge: 0,
  });
  return response;
}
