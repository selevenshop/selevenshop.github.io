import { activeSession } from "@/lib/shop-security";
import { NextRequest, NextResponse } from "next/server";
import { SHOP_ORDER_COOKIE } from "@/lib/shop-order-auth";
import { isOrderId, type OrderReceipt } from "@/lib/order-receipt";
import { legacyOrderReceipt } from "@/lib/legacy-order-receipt";
import { getProductsFromSheet } from "@/lib/product-catalog";
import {
  isFreshShopOrderPage,
  shopOrdersCacheKey,
  type ShopOrderPage,
} from "@/lib/shop-orders-cache";

const orderCache = new Map<string, ShopOrderPage>();

const headers = { "Cache-Control": "private, no-store" };
const unavailable = () =>
  NextResponse.json(
    { message: "Không thể tải đơn hàng từ Google Sheets." },
    { status: 502, headers },
  );

export async function POST(request: NextRequest) {
  const session = request.cookies.get(SHOP_ORDER_COOKIE)?.value;
  if (!(await activeSession(session))) {
    return NextResponse.json(
      { message: "Vui lòng đăng nhập quản lý đơn hàng." },
      { status: 401, headers },
    );
  }
  const secret = process.env.GOOGLE_SHEET_WEBHOOK_SECRET;
  const webhookUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  if (!secret || !webhookUrl) return unavailable();
  try {
    const body = await request.json();
    const page = Number.isSafeInteger(body.page)
      ? Math.max(1, Math.min(10000, body.page))
      : 1;
    const query =
      typeof body.query === "string" ? body.query.trim().slice(0, 100) : "";
    const prefix = session + ":";
    const key = prefix + shopOrdersCacheKey(page, query);
    // Cache belongs to the verified private session, not the public storefront.
    for (const [k, value] of orderCache)
      if (
        !isFreshShopOrderPage(value) ||
        (body.refresh === true && k.startsWith(prefix))
      )
        orderCache.delete(k);
    const cached = orderCache.get(key);
    if (isFreshShopOrderPage(cached))
      return NextResponse.json(cached, { headers });

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({ action: "listShopOrders", secret, page, query }),
    });
    const result = await response.json();
    if (!response.ok || result?.ok !== true || !Array.isArray(result.orders))
      return unavailable();
    const catalog = result.orders.some(
      (item: { receipt?: OrderReceipt }) => !item.receipt,
    )
      ? await getProductsFromSheet({ includeHidden: true }).catch(() => [])
      : [];
    const orders = result.orders.flatMap(
      (item: { row: string[]; receipt?: OrderReceipt }) => {
        if (!Array.isArray(item.row) || !isOrderId(item.row[0])) return [];
        const receipt =
          item.receipt?.orderId === item.row[0] &&
          Array.isArray(item.receipt.products)
            ? item.receipt
            : legacyOrderReceipt(item.row, catalog);
        return [{ orderId: item.row[0], receipt, row: item.row }];
      },
    );
    const data: ShopOrderPage = {
      orders,
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
      loadedAt: Date.now(),
    };
    orderCache.set(key, data);
    if (orderCache.size > 100)
      orderCache.delete(orderCache.keys().next().value!);
    return NextResponse.json(data, { headers });
  } catch {
    return unavailable();
  }
}
