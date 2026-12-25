import { guard } from "@/lib/request-limit";
import { NextRequest, NextResponse } from "next/server";
import {
  grantReceiptAccess,
  orderAccessToken,
  receiptCookieName,
  validOrderAccessToken,
} from "@/lib/order-access";
import { isOrderId, type OrderReceipt } from "@/lib/order-receipt";
import { legacyOrderReceipt } from "@/lib/legacy-order-receipt";
import { getProductsFromSheet } from "@/lib/googleSheets";

const blocked = () =>
  NextResponse.json(
    { ok: false, message: "Không thể xác minh đơn hàng." },
    { status: 403, headers: { "Cache-Control": "private, no-store" } },
  );

export async function POST(request: NextRequest) {
  const blockedRequest = guard(request, "order/lookup", 30);
  if (blockedRequest) return blockedRequest;
  const secret = process.env.GOOGLE_SHEET_WEBHOOK_SECRET;
  const webhookUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  const accessKey = process.env.ORDER_ACCESS_SECRET;
  if (!accessKey || accessKey.length < 32 || !webhookUrl || !secret)
    return blocked();
  try {
    const body = await request.json();
    if (!isOrderId(body.orderId)) return blocked();
    const orderId = body.orderId;
    const authorized =
      body.forcePhone !== true &&
      (validOrderAccessToken(orderId, accessKey, body.accessToken) ||
        validOrderAccessToken(
          orderId,
          accessKey,
          request.cookies.get(receiptCookieName(orderId))?.value,
        ));
    const phone =
      typeof body.phone === "string" ? body.phone.replace(/[^0-9]/g, "") : "";
    if (!authorized && !/^0\d{9}$/.test(phone)) return blocked();
    const upstream = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "getOrderReceipt",
        orderId,
        secret,
        authorized,
        phone,
      }),
      cache: "no-store",
    });
    const result = await upstream.json();
    if (!upstream.ok || result?.ok !== true) return blocked();
    let receipt: OrderReceipt | null =
      result.receipt?.orderId === orderId &&
      Array.isArray(result.receipt.products)
        ? result.receipt
        : null;
    if (!receipt)
      receipt = legacyOrderReceipt(
        result.row,
        await getProductsFromSheet({ includeHidden: true }),
      );
    if (!receipt || receipt.orderId !== orderId) return blocked();
    if (!authorized) {
      // An order code can now be found from a phone number. Matching that
      // pair must never grant access to customer names, addresses or notes.
      const safeReceipt: OrderReceipt = {
        orderId,
        redacted: true,
        order: {
          createdAt: "",
          customerName: "",
          email: "",
          phone: "",
          country: "",
          address: "",
          items: receipt.order.items,
          totalAmount: receipt.order.totalAmount,
          shippingFee: receipt.order.shippingFee,
          currency: receipt.order.currency,
          paymentMethod: receipt.order.paymentMethod,
        },
        products: receipt.products,
        receiptSelected: receipt.receiptSelected,
      };
      return NextResponse.json(
        { ok: true, receipt: safeReceipt },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    const accessToken = orderAccessToken(orderId, accessKey);
    return grantReceiptAccess(
      NextResponse.json({ ok: true, receipt, accessToken }),
      orderId,
      accessToken,
      request,
    );
  } catch {
    return blocked();
  }
}
