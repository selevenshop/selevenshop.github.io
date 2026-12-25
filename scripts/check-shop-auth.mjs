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
const separator = "-----------------------";
const fixture = [
  "A1B2C3D4",
  "G102\nĐen · Cũ 98% · 3 Tháng\n250.000 ₫ × 1\nTiền ship: 38.000 ₫\nTổng thanh toán: 288.000 ₫",
  "Chuyển khoản\nTổng tiền chuyển khoản: 288.000 ₫",
  "Test\n0000000000\nĐịa chỉ thử nghiệm",
  "Ghi chú thử nghiệm",
];
assert.equal(fake.sendShopOrderNotification(fixture), true);
assert.equal(messages.at(-1)[2], [
  "A1B2C3D4",
  "G102 Đen\nCũ 98% · 3 Tháng\n250.000 ₫ × 1\nShip : 38.000 ₫\nTổng TT : 288.000 ₫",
  "Test - 0000000000\nĐịa chỉ thử nghiệm",
  "Chuyển Khoản\n288.000 ₫",
].join("\n\n" + separator + "\n\n") + "\n\n" + separator + "\nGHI CHÚ\nGhi chú thử nghiệm");
const cod = fake.formatShopOrderNotification([
  fixture[0], "G203\nTím · 3 Tháng\n250.000 ₫ × 2\n\n" + fixture[1],
  "COD\nThu khi nhận hàng: 750.000 ₫\nTiền cọc: 38.000 ₫", fixture[3], "",
]);
assert.ok(cod.includes("G203 Tím\n3 Tháng\n250.000 ₫ × 2\n\nG102 Đen"));
assert.ok(cod.includes("COD\nThu khi nhận hàng: 750.000 ₫\nTiền cọc: 38.000 ₫"));
assert.equal(cod.split(separator).length, 5);
assert.ok(cod.endsWith("GHI CHÚ\n"));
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
