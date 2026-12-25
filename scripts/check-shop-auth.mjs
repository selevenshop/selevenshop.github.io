import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";
import { runInNewContext } from "node:vm";
import {
  createShopSession,
  validShopSession,
  readShopChallenge,
  SHOP_ORDER_TTL,
} from "../src/lib/shop-order-auth.ts";

process.env.SHOP_SESSION_SECRET = "x".repeat(32);

const now = Date.now();
const token = createShopSession(now);
assert.equal(validShopSession(token, now), true);
assert.equal(validShopSession(token, now + (SHOP_ORDER_TTL + 1) * 1000), false);
assert.equal(
  validShopSession(token.slice(0, -1) + (token.endsWith("a") ? "b" : "a"), now),
  false,
);
const raw = "a".repeat(32) + "." + Math.floor(now / 1000 + 300);
assert.equal(readShopChallenge(raw, now), null);
assert.equal(
  readShopChallenge(
    raw +
      "." +
      createHmac("sha256", process.env.SHOP_SESSION_SECRET)
        .update("device:otp:" + raw)
        .digest("base64url"),
    now,
  ).challengeId,
  "a".repeat(32),
);
assert.equal(
  readShopChallenge("a".repeat(32) + "." + Math.floor(now / 1000 - 1), now),
  null,
);

const props = new Map([
  ["SHOP_ADMIN_EMAIL", "shop@example.com"],
  ["ORDER_WEBHOOK_SECRET", "unit-test-secret"],
]);
const records = new Map(),
  messages = [];
let time = now;
const fake = {
  PropertiesService: {
    getScriptProperties: () => ({
      getProperty: (key) => props.get(key),
      setProperty: (k, v) => props.set(k, v),
    }),
  },
  CacheService: {
    getScriptCache: () => ({
      get: (k) => records.get(k),
      put: (k, v) => records.set(k, v),
      remove: (k) => records.delete(k),
    }),
  },
  Utilities: {
    computeHmacSha256Signature: (data, secret) =>
      createHmac("sha256", secret).update(data).digest(),
    base64EncodeWebSafe: (bytes) => Buffer.from(bytes).toString("base64url"),
    formatDate: (date) =>
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      }).format(date) +
      " " +
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Ho_Chi_Minh",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(date),
  },
  MailApp: {
    getRemainingDailyQuota: () => 100,
    sendEmail: (...args) => messages.push(args),
  },
  Date: class extends Date {
    static now() {
      return time;
    }
    constructor(value) {
      super(value ?? time);
    }
  },
  jsonOutput: (x) => x,
  console,
};
runInNewContext(
  readFileSync(
    new URL("./google-sheets-order-receipt.gs", import.meta.url),
    "utf8",
  ),
  fake,
);
const request = {
  sessionId: "1".repeat(32),
  secret: "unit-test-secret",
  challengeId: "a".repeat(32),
  code: "123456",
};
assert.equal(fake.requestShopOtp({ ...request, secret: "wrong" }).ok, false);
assert.equal(fake.requestShopOtp(request).ok, true);
assert.equal(messages.length, 1);
assert.equal(
  messages[0][2],
  "Mã Đăng Nhập Seleven : 123456\nThời Hạn : " +
    fake.Utilities.formatDate(new Date(now + 300000)) +
    "\nSố Lần Nhận Mã & Thông Báo Đơn Hàng Còn Lại : 99/100",
);
assert.ok(
  fake.requestShopOtp({ ...request, challengeId: "b".repeat(32) }).retryAfter >
    0,
);
assert.equal(fake.verifyShopOtp({ ...request, code: "000000" }).ok, false);
assert.equal(fake.verifyShopOtp(request).ok, true);
assert.equal(fake.verifyShopOtp(request).ok, false);
time += 61_000;
const request2 = { ...request, challengeId: "b".repeat(32) };
assert.equal(fake.requestShopOtp(request2).ok, true);
for (let n = 0; n < 5; n++)
  assert.equal(fake.verifyShopOtp({ ...request2, code: "000000" }).ok, false);
assert.equal(fake.verifyShopOtp(request2).ok, false);
assert.equal(
  fake.sendShopOrderNotification([
    "TEST-ID",
    "TEST PRODUCT",
    "TEST PAYMENT",
    "TEST CUSTOMER",
    "TEST NOTE",
  ]),
  true,
);
assert.equal(
  messages.at(-1)[2],
  "ID\nTEST-ID\n\nSẢN PHẨM\nTEST PRODUCT\n\nTHÔNG TIN KHÁCH HÀNG\nTEST CUSTOMER\n\nHÌNH THỨC THANH TOÁN\nTEST PAYMENT\n\nGHI CHÚ\nTEST NOTE",
);
console.log(
  "Shop authentication tests passed: signed session, expiration, one-time code, retry limit, mail field order.",
);
const dispatch = (action, extra = {}) =>
  fake.dispatchShopSecurity({ ...request, action, ...extra });
assert.equal(dispatch("checkShopSession").ok, true);
assert.equal(dispatch("checkShopSession", { secret: "wrong" }).ok, false);
assert.equal(dispatch("logoutShop").ok, true);
assert.equal(dispatch("checkShopSession").ok, false);
time += 61000;
const third = { ...request, challengeId: "c".repeat(32) };
assert.equal(fake.requestShopOtp(third).ok, true);
time += 61000;
const fourth = {
  ...request,
  challengeId: "d".repeat(32),
  previous: third.challengeId,
  newDevice: true,
};
assert.equal(fake.requestShopOtp(fourth).ok, true);
assert.equal(fake.verifyShopOtp(third).ok, false);
assert.equal(fake.verifyShopOtp(fourth).ok, true);
assert.match(messages.at(-1)[1], /Thiết bị mới/);
time += 61000;
const fifth = {
  ...request,
  challengeId: "e".repeat(32),
  sessionId: "2".repeat(32),
};
assert.equal(fake.requestShopOtp(fifth).ok, true);
assert.equal(fake.verifyShopOtp(fifth).ok, true);
time += 61000;
assert.equal(fake.requestShopOtp(request).ok, false);
assert.equal(dispatch("logoutAllShop").ok, true);
assert.equal(
  dispatch("checkShopSession", { sessionId: fifth.sessionId }).ok,
  false,
);
console.log("Resend, hourly quota and session revocation checks passed");
