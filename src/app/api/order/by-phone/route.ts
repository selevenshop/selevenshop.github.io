import { receiptCookieName, validOrderAccessToken } from "@/lib/order-access";
import { guard } from "@/lib/request-limit";
import { NextRequest, NextResponse } from "next/server";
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
  const accessKey = process.env.ORDER_ACCESS_SECRET;
  if (!accessKey || accessKey.length < 32 || !webhookUrl || !secret)
    return unavailable();
  try {
    const body = await request.json();
    if (!isOrderPhone(body.phone))
      return NextResponse.json(
        { ok: false, message: "Số điện thoại không hợp lệ." },
        { status: 400, headers },
      );
    const allowed = new Set(
      request.cookies
        .getAll()
        .map((c) => c.name.slice("seleven_receipt_".length))
        .filter(
          (id) =>
            isOrderId(id) &&
            validOrderAccessToken(
              id,
              accessKey,
              request.cookies.get(receiptCookieName(id))?.value,
            ),
        ),
    );
    if (!allowed.size)
      return NextResponse.json({ ok: true, orders: [] }, { headers });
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
    // Public phone search reveals codes only. Never mint receipt access tokens here.
    return NextResponse.json(
      {
        ok: true,
        orders: orderIds
          .filter((id) => allowed.has(id))
          .map((orderId) => ({ orderId })),
      },
      { headers },
    );
  } catch {
    return unavailable();
  }
}
