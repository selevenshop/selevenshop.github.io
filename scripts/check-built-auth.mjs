import { AsyncLocalStorage } from "node:async_hooks";
import assert from "node:assert/strict";
global.AsyncLocalStorage = AsyncLocalStorage;
const { NextRequest } = await import("next/server.js");
const otp = (await import("../.next/server/app/api/shop/session/otp/route.js"))
  .default.routeModule.userland;
const session = (await import("../.next/server/app/api/shop/session/route.js"))
  .default.routeModule.userland;
const orders = (await import("../.next/server/app/api/shop/orders/route.js"))
  .default.routeModule.userland;

Object.assign(process.env, {
  SHOP_SESSION_SECRET: "S".repeat(40),
  GOOGLE_SHEET_WEBHOOK_URL: "https://example.invalid",
  GOOGLE_SHEET_WEBHOOK_SECRET: "dummy",
  TURNSTILE_SECRET_KEY: "",
});
const request = (body = {}, cookie = "") =>
  new NextRequest("https://example.invalid/api/shop/session", {
    method: "POST",
    headers: { cookie, host: "example.invalid" },
    body: JSON.stringify(body),
  });
let alive = false;
global.fetch = async (_, init) => {
  const { action, sessionId, pagesAction, captcha } = JSON.parse(init.body);
  if (pagesAction === "send")
    return Response.json(
      captcha === "12345"
        ? {
            ok: true,
            challengeId: "a".repeat(32),
            expiresAt: Date.now() + 300000,
          }
        : {
            ok: false,
            captchaRequired: true,
            challenge: { id: "sample", image: "image" },
          },
    );
  if (action === "verifyShopOtp") alive = true;
  if (action === "logoutShop") alive = false;
  return Response.json({
    ok: action !== "checkShopSession" || alive,
    sessionId,
  });
};
(async () => {
  assert.equal((await orders.POST(request())).status, 401);
  const gated = await otp.POST(request({ captcha: "wrong" }));
  assert.equal(gated.status, 400);
  assert.equal((await gated.json()).challenge.id, "sample");
  const issued = await otp.POST(request({ captcha: "12345" }));
  assert.equal(issued.status, 200);
  const pending = issued.cookies.get("seleven_shop_otp").value;
  const login = await session.POST(
    request({ code: "123456" }, "seleven_shop_otp=" + pending),
  );
  assert.equal(login.status, 200);
  const cookie =
    "seleven_shop_session=" + login.cookies.get("seleven_shop_session").value;
  assert.equal(
    (await (await session.GET(request({}, cookie))).json()).authorized,
    true,
  );
  assert.equal((await session.DELETE(request({}, cookie))).status, 200);
  assert.equal(
    (await (await session.GET(request({}, cookie))).json()).authorized,
    false,
  );
  console.log(
    "Built routes passed with mock webhook. Conditional CAPTCHA challenge forwarded.",
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
