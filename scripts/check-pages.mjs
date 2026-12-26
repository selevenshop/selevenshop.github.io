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
const rows = [];
const sheet = {
  getLastRow: () => rows.length + 1,
  getRange: (row, col, count, width) => ({
    getDisplayValues: () =>
      rows
        .slice(row - 2, row - 2 + count)
        .map((r) => r.row.slice(col - 1, col - 1 + width)),
    createTextFinder: (id) => ({
      matchEntireCell: () => ({
        findNext: () => {
          const i = rows.findIndex((r) => r.row[0] === id);
          return i < 0 ? null : { getRow: () => i + 2 };
        },
      }),
    }),
    getNotes: () => [
      [
        "SELEVEN_RECEIPT_V1:" + JSON.stringify(rows[row - 2].receipt),
        "",
        "",
        "",
        "",
      ],
    ],
  }),
};
const call = (pagesAction, b = {}) =>
  fake.SelevenPages.dispatch(
    { getSheetByName: (name) => (name === "Order" ? sheet : null) },
    { ...b, pagesAction },
    "unit-test",
    (v) => {
      written = v;
      if (v.row) rows.push(v);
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
const submitted = call("order", { order });
assert.equal(submitted.ok, true);
assert.equal(written.receipt.order.totalAmount, 38300);
assert.equal(written.receipt.order.customerName, "Test");
const phoneResult = call("byPhone", { phone: order.phone });
// The test fixture uses a synthetic 10-digit phone only.
assert.equal(phoneResult.ok, true);
assert.deepEqual(JSON.parse(JSON.stringify(phoneResult.orders)), [
  { orderId: submitted.orderId },
]);
assert.equal(call("byPhone", { phone: "0111111111" }).orders.length, 0);
assert.equal(call("byPhone", { phone: "bad" }).ok, false);
const publicReceipt = call("lookup", { orderId: submitted.orderId });
assert.equal(publicReceipt.ok, true);
assert.equal(publicReceipt.receipt.redacted, true);
assert.equal(publicReceipt.receipt.order.customerName, "");
assert.equal(publicReceipt.receipt.order.address, "");
assert.equal(publicReceipt.receipt.order.phone, "");
assert.equal(publicReceipt.receipt.order.totalAmount, 38300);
assert.equal(publicReceipt.accessToken, undefined);
assert.equal(
  call("lookup", {
    orderId: submitted.orderId,
    accessToken: submitted.accessToken,
  }).receipt.order.customerName,
  "Test",
);
assert.equal(call("lookup", { orderId: "Z9Z9Z9Z9" }).ok, false);
assert.equal(call("orders").status, 401);
console.log("Pages backend checks passed");

// Exercise the complete Apps Script entry point with isolated test sheets.
const productData = [
  ["id", "slug", "name", "price", "status", "colors"],
  ["1", "demo", "Test", "150", "", "[]"],
  ["2", "secret", "Hidden", "200", "hidden", "[]"],
];
const productSheet = {
  getDataRange: () => ({ getDisplayValues: () => productData }),
  getLastRow: () => productData.length,
  getLastColumn: () => productData[0].length,
  getRange: (r, c, n, w) => ({
    getValues: () =>
      productData
        .slice(r - 1, r - 1 + n)
        .map((row) => row.slice(c - 1, c - 1 + w)),
    setValues: ([values]) => productData[r - 1].splice(c - 1, w, ...values),
    setValue: (v) => {
      productData[r - 1][c - 1] = v;
    },
  }),
};
let locked = false,
  locks = 0,
  noteReads = 0;
const books = {
  Product: productSheet,
  Order: {
    ...sheet,
    getRange: (r, c, n, w) => ({
      ...sheet.getRange(r, c, n, w),
      getNotes: () => {
        noteReads++;
        assert.ok(n <= 25);
        return rows
          .slice(r - 2, r - 2 + n)
          .map(({ receipt }) => [
            "SELEVEN_RECEIPT_V1:" + JSON.stringify(receipt),
            "",
            "",
            "",
            "",
          ]);
      },
    }),
  },
};
const app = {
  ...fake,
  SpreadsheetApp: {
    openById: () => ({ getSheetByName: (name) => books[name] }),
  },
  LockService: {
    getScriptLock: () => ({
      waitLock: () => {
        locked = true;
        locks++;
      },
      hasLock: () => locked,
      releaseLock: () => {
        locked = false;
      },
    }),
  },
  ContentService: {
    MimeType: {},
    createTextOutput: (text) => ({
      setMimeType: () => ({ getContent: () => text }),
    }),
  },
};
runInNewContext(readFileSync("build/WebApp.template.txt", "utf8"), app);
function post(payload) {
  const response = app.doPost({
    postData: { contents: JSON.stringify(payload) },
  });
  assert.equal(locked, false);
  return JSON.parse(response.getContent());
}
assert.ok(!app.doGet().getContent().includes("Hidden"));
assert.equal(post({ pagesAction: "catalog" }).products.length, 1);
assert.equal(locks, 0);
assert.equal(post({ action: "update" }).ok, false);
const secret = "unit-test";
assert.equal(
  post({
    action: "update",
    secret,
    id: "1",
    product: { id: "1", title: "Changed", handle: "demo" },
  }).ok,
  true,
);
assert.equal(productData[1][2], "Changed");
assert.equal(productData[1][3], "150");
assert.equal(
  post({ action: "toggleStatus", secret, id: "1", status: "hidden" }).ok,
  true,
);
assert.equal(post({ pagesAction: "catalog" }).products.length, 0);
for (let i = 0; i < 60; i++) {
  const id = "A" + Math.floor(i / 10) + "B" + (i % 10) + "C1D2";
  rows.push({
    row: [id, "", "", i % 29 === 0 ? "match" : "", ""],
    receipt: { orderId: id },
  });
}
const page = post({ action: "listShopOrders", secret, page: 1 });
assert.equal(page.orders.length, 25);
assert.equal(noteReads, 1);
assert.equal(page.total, 61);
assert.equal(
  post({ action: "listShopOrders", secret, page: 3 }).orders.length,
  11,
);
const sparse = post({ action: "listShopOrders", secret, query: "match" });
assert.equal(sparse.orders.length, 3);
for (const item of [...page.orders, ...sparse.orders])
  assert.equal(item.receipt.orderId, item.row[0]);
console.log(
  "Web app catalog, mutations, locks, pagination and receipt batching passed",
);
