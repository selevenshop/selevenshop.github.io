import { activeSession } from "@/lib/shop-security";
import { NextRequest, NextResponse } from "next/server";
import { getProductsFromSheet } from "@/lib/product-catalog";
import { SHOP_ORDER_COOKIE } from "@/lib/shop-order-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const includeHidden =
    req.nextUrl.searchParams.get("includeHidden") === "1" &&
    (await activeSession(req.cookies.get(SHOP_ORDER_COOKIE)?.value));
  const products = await getProductsFromSheet({ includeHidden });
  return NextResponse.json(products, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

async function forwardToSheetWebhook(payload: Record<string, unknown>) {
  const webhookUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  if (!webhookUrl || !process.env.GOOGLE_SHEET_WEBHOOK_SECRET) {
    return NextResponse.json(
      {
        error: "Chưa cấu hình GOOGLE_SHEET_WEBHOOK_URL trong file .env.local.",
      },
      { status: 500 },
    );
  }

  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...payload,
      secret: process.env.GOOGLE_SHEET_WEBHOOK_SECRET,
    }),
    cache: "no-store",
  });

  const result = await res.json().catch(() => null);
  if (!res.ok || result?.ok !== true)
    return NextResponse.json(
      { error: "Không thể cập nhật sản phẩm." },
      { status: 502 },
    );
  console.info("shop.product", payload.action);
  return NextResponse.json({ ok: true });
}

export async function POST(req: NextRequest) {
  if (!(await activeSession(req.cookies.get(SHOP_ORDER_COOKIE)?.value)))
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  try {
    const body = await req.json();
    return await forwardToSheetWebhook({ ...body, action: "add" });
  } catch {
    return NextResponse.json(
      { error: "Payload không hợp lệ." },
      { status: 400 },
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!(await activeSession(req.cookies.get(SHOP_ORDER_COOKIE)?.value)))
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  try {
    const body = await req.json();
    return await forwardToSheetWebhook({
      ...body,
      action: body.action === "toggleStatus" ? "toggleStatus" : "update",
    });
  } catch {
    return NextResponse.json(
      { error: "Payload không hợp lệ." },
      { status: 400 },
    );
  }
}
