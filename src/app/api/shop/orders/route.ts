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
    const { draft, originalId, version, page, query, stage } =
      await request.json();
    if (saving && !deleting && Number(draft?.shippingSupport) > 0) {
      const capability = await fetch(url, {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pagesAction: "authStatus" }),
      });
      const status = await capability.json();
      if (!capability.ok || status.shippingSupportVersion !== 1)
        return fail(
          "Apps Script chưa hỗ trợ lưu Hỗ Trợ Ship. Vui lòng cập nhật script trước khi lưu.",
          409,
        );
    }
    const fields = saving
      ? { draft, originalId, version }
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
