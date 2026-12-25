import { readFileSync } from "node:fs";
import { createHmac, randomUUID } from "node:crypto";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
const props = new Map([
  ["ORDER_WEBHOOK_SECRET", "unit-test"],
  ["SHOP_ADMIN_EMAIL", "test@example.invalid"],
]);
const cache = new Map(),
  mails = [];
const fake = {
  PropertiesService: {
    getScriptProperties: () => ({
      getProperty: (k) => props.get(k),
      setProperty: (k, v) => props.set(k, v),
    }),
  },
  CacheService: {
    getScriptCache: () => ({
      put: (k, v) => cache.set(k, v),
      get: (k) => cache.get(k),
      remove: (k) => cache.delete(k),
    }),
  },
  Utilities: {
    getUuid: randomUUID,
    computeHmacSha256Signature: (s, k) => [
      ...createHmac("sha256", k).update(s).digest(),
    ],
    base64Encode: (s) => Buffer.from(s).toString("base64"),
    base64EncodeWebSafe: (s) => Buffer.from(s).toString("base64url"),
    formatDate: () => "",
  },
  MailApp: {
    getRemainingDailyQuota: () => 100,
    sendEmail: (...m) => mails.push(m),
  },
  jsonOutput: (v) => ({ getContent: () => JSON.stringify(v) }),
  console,
};
runInNewContext(
  readFileSync("scripts/google-sheets-order-receipt.gs", "utf8") +
    "\n" +
    readFileSync("build/SelevenPages.txt", "utf8"),
  fake,
);
const csv = () =>
  'id,slug,name,price,status,colors\n1,demo,Test,150,,"[{""name"":""Blue""}]"\n2,secret,Hidden,200,hidden,[]';
let written;
const call = (pagesAction, b = {}) =>
  fake.SelevenPages.dispatch(
    {},
    { ...b, pagesAction },
    "unit-test",
    (v) => {
      written = v;
      return fake.jsonOutput({ ok: true, orderId: v.row[0] });
    },
    csv,
  );
for (const action of [
  "orders",
  "inventory",
  "update",
  "toggleStatus",
  "add",
  "session",
  "logoutAll",
])
  assert.equal(call(action, { sessionId: "a".repeat(32) }).status, 401);
assert.equal(call("catalog").products.length, 1);
const bad = call("captcha");
assert.equal(call("send", { captchaId: bad.id, captcha: "x" }).ok, false);
assert.equal(mails.length, 0);
const { id } = call("captcha");
const captcha = [
  ...createHmac("sha256", "unit-test")
    .update("pages-v1:image:" + id)
    .digest(),
]
  .filter((n) => n < 250)
  .slice(0, 5)
  .map((n) => n % 10)
  .join("");
const send = call("send", { captchaId: id, captcha });
assert.equal(send.ok, true);
assert.equal(mails.length, 1);
assert.equal(call("send", { captchaId: id, captcha }).ok, false);
const login = {
  code: mails[0][2].match(/\d{6}/)[0],
  challengeId: send.challengeId,
};
const session = call("login", login);
assert.equal(session.ok, true);
assert.equal(call("login", login).ok, false);
assert.equal(call("inventory", session).products.length, 2);
assert.equal(call("logout", session).ok, true);
assert.equal(call("orders", session).status, 401);
const order = {
  customerName: "Test",
  phone: "0000000000",
  provinceCode: "01",
  address: "Test, Hà Nội",
  paymentMethod: "COD",
  currency: "VND",
  items: [
    {
      id: "1",
      handle: "demo",
      price: 150,
      quantity: 2,
      color: "Blue",
      warranty: "3 Tháng",
    },
  ],
  totalAmount: 38300,
  shippingFee: 38000,
};
assert.equal(call("order", { order: { ...order, totalAmount: 1 } }).ok, false);
assert.equal(call("order", { order }).ok, true);
assert.equal(written.receipt.order.totalAmount, 38300);
console.log("Pages backend checks passed");
