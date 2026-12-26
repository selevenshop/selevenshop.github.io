import { guard } from "@/lib/request-limit";
import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { validatedOrder } from "@/lib/validate-order";
import { getProductsFromSheet } from "@/lib/product-catalog";
import type { OrderReceipt } from "@/lib/order-receipt";
import { grantReceiptAccess, orderAccessToken } from "@/lib/order-access";

const money = (amount: number) =>
  new Intl.NumberFormat("vi-VN").format(amount) + " ₫";

export async function POST(request: Request) {
  const blockedRequest = guard(request, "order", 12);
  if (blockedRequest) return blockedRequest;
  const webhookUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  const secret = process.env.GOOGLE_SHEET_WEBHOOK_SECRET;
  const accessKey = process.env.ORDER_ACCESS_SECRET;
  if (!accessKey || accessKey.length < 32 || !webhookUrl || !secret) {
    return NextResponse.json(
      { ok: false, message: "Order storage is not configured." },
      { status: 503 },
    );
  }

  try {
    const raw = await request.json().catch(() => null);
    if (
      !Array.isArray(raw?.items) ||
      !raw.items.length ||
      raw.items.length > 50
    )
      return NextResponse.json(
        { message: "Giỏ hàng không hợp lệ." },
        { status: 400 },
      );
    const catalog = await getProductsFromSheet();
    if (!catalog.length)
      return NextResponse.json(
        { message: "Chưa thể kiểm tra giá. Vui lòng thử lại." },
        { status: 503 },
      );
    const order = validatedOrder(raw, catalog);
    if (!order)
      return NextResponse.json(
        {
          message:
            "Thông tin đơn hàng hoặc giá đã thay đổi. Hãy kiểm tra lại giỏ hàng.",
        },
        { status: 400 },
      );
    const orderId = Array.from(
      { length: 4 },
      () => String.fromCharCode(65 + randomInt(26)) + randomInt(10),
    ).join("");
    const products = order.items
      .map((item) =>
        [
          item.title,
          [item.color, item.option, item.warranty].filter(Boolean).join(" · "),
          money(item.price) + " × " + item.quantity,
        ]
          .filter(Boolean)
          .join("\n"),
      )
      .join("\n\n");

    const payment =
      order.paymentMethod === "COD"
        ? [
            "COD",
            "Thu khi nhận hàng: " +
              money(order.totalAmount - order.shippingFee),
            "Tiền cọc: " + money(order.shippingFee),
          ].join("\n")
        : "Chuyển khoản\nTổng tiền chuyển khoản: " + money(order.totalAmount);

    const row = [
      orderId,
      [
        products,
        "Tiền ship: " + money(order.shippingFee),
        "Tổng thanh toán: " + money(order.totalAmount),
      ].join("\n"),
      payment,
      [order.customerName, order.phone, order.address].join("\n"),
      order.note ?? "",
    ];

    // Store the exact checkout snapshot with the private order row. This
    // includes visual product variants, not a reference to a mutable cart.
    const receipt: OrderReceipt = {
      orderId,
      order,
      products: order.items.map((item) => ({
        productId: item.id,
        title: item.title,
        model: item.model,
        color: item.color,
        option: item.option,
        warranty: item.warranty,
        price: item.price,
        quantity: item.quantity,
        currency: order.currency,
        image: item.image ?? "",
        handle: item.handle ?? "",
      })),
      receiptSelected: Boolean(order.receiptSelected),
    };
    if (JSON.stringify(receipt).length > 150000) {
      return NextResponse.json(
        { ok: false, message: "Đơn hàng quá lớn." },
        { status: 400 },
      );
    }
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ row, secret, receipt, bill:raw.bill }),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || result?.ok !== true || result.orderId !== orderId) {
      return NextResponse.json(
        { ok: false, message: "Google Sheets did not confirm the order." },
        { status: 502 },
      );
    }

    const accessToken = orderAccessToken(orderId, accessKey);
    return grantReceiptAccess(
      NextResponse.json({
        ok: true,
        mode: "google_sheet",
        orderId,
        accessToken,
      }),
      orderId,
      accessToken,
      request,
    );
  } catch {
    return NextResponse.json(
      { ok: false, message: "Could not submit the order." },
      { status: 500 },
    );
  }
}
