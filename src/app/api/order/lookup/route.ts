import { orderGrantPhone } from "@/lib/order-grant";
import { guard } from "@/lib/request-limit";
import { NextRequest, NextResponse } from "next/server";
import { isOrderId, type OrderReceipt } from "@/lib/order-receipt";
import { legacyOrderReceipt, rawLegacyReceipt } from "@/lib/legacy-order-receipt";
import { getProductsFromSheet } from "@/lib/product-catalog";

const headers = { "Cache-Control": "private, no-store" };
const blocked = () => NextResponse.json(
  { ok: false, message: "Không tìm thấy đơn hàng." }, { status: 403, headers },
);

export async function POST(request: NextRequest) {
  const limited = guard(request, "order/lookup", 30);
  if (limited) return limited;
  const secret = process.env.GOOGLE_SHEET_WEBHOOK_SECRET;
  const url = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  if (!secret || !url) return blocked();
  try {
    const { orderId } = await request.json();
    const grant = request.cookies.get("seleven_order_grant")?.value;
    const phone = orderGrantPhone(grant, secret);
    if (!phone) return blocked();
    if (!isOrderId(orderId)) return blocked();
    const upstream = await fetch(url, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "getOrderReceipt", orderId, secret, grant, authorized: true }),
      cache: "no-store",
    });
    const result = await upstream.json();
    if (!upstream.ok || result?.ok !== true) return blocked();
    // Verify ownership locally as well, including older Apps Script deployments.
    const storedPhone = String(result.row?.[3] ?? "").split(/\r?\n/)[1]?.replace(/\D/g, "") || result.receipt?.order?.phone;
    if (storedPhone !== phone) return blocked();
    let receipt: OrderReceipt | null = result.receipt?.orderId === orderId
      ? result.receipt : null;
    if (!receipt && Array.isArray(result.row)) {
      try {
        receipt = legacyOrderReceipt(result.row, await getProductsFromSheet({ includeHidden: true }));
      } catch {}
      receipt ??= rawLegacyReceipt(result.row);
    }
    if (!receipt || receipt.orderId !== orderId) return blocked();
    return NextResponse.json({ ok: true, receipt }, { headers });
  } catch { return blocked(); }
}
