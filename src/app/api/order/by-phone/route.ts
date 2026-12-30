import { guard } from "@/lib/request-limit";
import { NextRequest, NextResponse } from "next/server";
import { createOrderGrant } from "@/lib/order-grant";
import { isOrderId, isOrderPhone } from "@/lib/order-receipt";

const headers = { "Cache-Control": "private, no-store" };
const unavailable = () =>
  NextResponse.json(
    { ok: false, message: "Không thể tra cứu đơn hàng. Vui lòng thử lại." },
    { status: 503, headers },
  );

export async function POST(request: NextRequest) {
  const blockedRequest = guard(request, "order/by-phone", 15);
  if (blockedRequest) return blockedRequest;
  const secret = process.env.GOOGLE_SHEET_WEBHOOK_SECRET;
  const webhookUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  if (!webhookUrl || !secret)
    return unavailable();
  try {
    const body = await request.json();
    if (!isOrderPhone(body.phone))
      return NextResponse.json(
        { ok: false, message: "Số điện thoại không hợp lệ." },
        { status: 400, headers },
      );
    const upstream = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "listOrderIdsByPhone",
        secret,
        phone: body.phone,
      }),
      cache: "no-store",
    });
    const data = await upstream.json();
    if (!upstream.ok || data?.ok !== true || !Array.isArray(data.orderIds))
      return unavailable();
    const orderIds = [...new Set(data.orderIds.filter(isOrderId))] as string[];

    const response = NextResponse.json(
      {
        ok: true,
        orders: orderIds.map((orderId) => ({ orderId })),
      },
      { headers },
    );
    if (orderIds.length) response.cookies.set("seleven_order_grant", createOrderGrant(body.phone, secret), {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/order", maxAge: 900,
    });
    return response;
  } catch {
    return unavailable();
  }
}
