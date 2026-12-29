import { NextRequest, NextResponse } from "next/server";
import { SHOP_ORDER_COOKIE, validShopSession } from "@/lib/shop-order-auth";
import { guard } from "@/lib/request-limit";

// Both backends verify the same live Apps Script session before reading or writing.
async function orders(request: NextRequest) {
  const headers = { "Cache-Control": "private, no-store" };
  const fail = (message: string, status: number) =>
    NextResponse.json({ ok: false, message }, { status, headers });
  const token = request.cookies.get(SHOP_ORDER_COOKIE)?.value;
  if (!token || !validShopSession(token))
    return fail("Vui lòng đăng nhập.", 401);
  const deleting = request.method === "DELETE";
  const saving = deleting || request.method === "PATCH";
  if (saving) {
    const blocked = guard(request, "shop/order-save", 60);
    if (blocked) return blocked;
  }
  const url = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  if (!url) return fail("Chưa cấu hình Google Sheets.", 503);
  try {
    const { draft, originalId, version, bill, page, query, stage } =
      await request.json();
    const fields = saving
      ? { draft, originalId, version, bill }
      : { page, query, stage };
    const res = await fetch(url, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...fields,
        pagesAction: deleting ? "deleteOrder" : saving ? "saveOrder" : "orders",
        sessionId: token.split(".")[0],
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok)
      return fail(
        data.message || "Không thể xử lý đơn hàng.",
        data.status || 502,
      );
    return NextResponse.json(data, { headers });
  } catch {
    return fail("Không thể kết nối Google Sheets.", 502);
  }
}
export { orders as POST, orders as PATCH, orders as DELETE };
