import { guard } from "@/lib/request-limit";
import { activeSession, sessionAction } from "@/lib/shop-security";
import { NextRequest, NextResponse } from "next/server";
import { createShopSession, SHOP_ORDER_COOKIE, SHOP_ORDER_TTL } from "@/lib/shop-order-auth";

const headers = { "Cache-Control": "private, no-store" };
export async function GET(request: NextRequest) {
  return NextResponse.json({ authorized: await activeSession(request.cookies.get(SHOP_ORDER_COOKIE)?.value) }, { headers });
}
export async function POST(request: NextRequest) {
  const blocked = guard(request, "shop/totp", 10);
  if (blocked) return blocked;
  const url = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  if (!url) return NextResponse.json({message:"Chưa cấu hình xác thực."}, {status:503, headers});
  try {
    const {code} = await request.json();
    if (typeof code !== "string" || !/^\d{6}$/.test(code))
      return NextResponse.json({message:"Nhập mã 6 số."}, {status:400, headers});
    const token = createShopSession();
    if (!token) throw Error();
    const sessionId = token.split(".")[0];
    const res = await fetch(url, { method:"POST", cache:"no-store",
      headers:{"Content-Type":"text/plain"}, body:JSON.stringify({pagesAction:"login", code, sessionId}) });
    const data = await res.json();
    if (!res.ok || !data.ok || data.sessionId !== sessionId) {
      if (!data.message) {
        const statusResponse = await fetch(url, { method: "POST", cache: "no-store",
          headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ pagesAction: "authStatus" }) });
        const status = await statusResponse.json();
        if (status.authVersion !== "totp-v1")
          return NextResponse.json({ message: "Apps Script chưa được cập nhật sang Google Authenticator." }, { status: 503, headers });
        if (!status.configured)
          return NextResponse.json({ message: "Chưa thiết lập SHOP_TOTP_SECRET trong Apps Script." }, { status: 503, headers });
      }
      return NextResponse.json({message:data.message || "Không thể xác thực."}, {status:data.status || 401, headers});
    }
    const response = NextResponse.json({authorized:true}, {headers});
    response.cookies.set(SHOP_ORDER_COOKIE, token, {httpOnly:true, sameSite:"strict",
      secure:request.nextUrl.protocol === "https:" || process.env.NODE_ENV === "production",
      path:"/", maxAge:SHOP_ORDER_TTL});
    return response;
  } catch {
    return NextResponse.json({message:"Không thể kết nối dịch vụ xác thực."}, {status:503, headers});
  }
}
export async function DELETE(request: NextRequest) {
  const token = request.cookies.get(SHOP_ORDER_COOKIE)?.value;
  const all = request.nextUrl.searchParams.get("all") === "1";
  if (token && !(await sessionAction(all ? "logoutAllShop" : "logoutShop", token)))
    return NextResponse.json({message:"Không thể đăng xuất lúc này."}, {status:503, headers});
  const response = NextResponse.json({authorized:false}, {headers});
  response.cookies.set(SHOP_ORDER_COOKIE, "", {path:"/", maxAge:0, httpOnly:true, sameSite:"strict"});
  return response;
}
