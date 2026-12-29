import { NextRequest, NextResponse } from "next/server";
import { SHOP_ORDER_COOKIE, validShopSession } from "@/lib/shop-order-auth";
import { guard } from "@/lib/request-limit";

async function feedback(req: NextRequest) {
  const publicForm = req.method === "POST";
  const fail = (message: string, status: number) =>
    NextResponse.json({ ok: false, message }, { status });
  const token = req.cookies.get(SHOP_ORDER_COOKIE)?.value;
  if (!publicForm && (!token || !validShopSession(token)))
    return fail("Vui lòng đăng nhập.", 401);
  const blocked = guard(
    req,
    publicForm ? "feedback" : "shop-feedback",
    publicForm ? 8 : 90,
  );
  if (blocked) return blocked;
  const url = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  if (!url) return fail("Chưa cấu hình Google Sheets.", 503);
  try {
    const raw = await req.text();
    if (raw.length > 1200000) return fail("Ảnh quá lớn.", 413);
    const { id, version, name, content, images, page } = JSON.parse(raw);
    const pagesAction = publicForm
      ? "createFeedback"
      : req.method === "DELETE"
        ? "deleteFeedback"
        : req.method === "PATCH"
          ? "editFeedback"
          : id
            ? "getFeedback"
            : "listFeedback";
    const res = await fetch(url, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pagesAction,
        id,
        version,
        name,
        content,
        images,
        page,
        sessionId: publicForm ? undefined : token?.split(".")[0],
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok)
      return fail(data.message || "Không thể xử lý góp ý.", data.status || 502);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return fail("Không thể kết nối Google Sheets.", 502);
  }
}
export {
  feedback as POST,
  feedback as PUT,
  feedback as PATCH,
  feedback as DELETE,
};
