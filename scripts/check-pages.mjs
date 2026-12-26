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
const historyKey = "SHOP_OTP_SEND_HISTORY_V1";
const noon = Date.parse("2026-12-26T12:00:00+07:00");
let clock = noon;
fake.Date = class extends Date {
  static now() {
    return clock;
  }
};
for (let i = 0; i < 5; i++) {
  assert.equal(call("send").ok, true);
  clock += 3601000;
}
assert.equal(mails.length, 5);
const sixth = call("send");
assert.equal(sixth.ok, false);
assert.equal(sixth.captchaRequired, true);
assert.ok(sixth.challenge.image);
assert.equal(mails.length, 5);
clock = noon + 12 * 3600000;
assert.equal(call("send").ok, true);
mails.length = 0;
props.set(
  historyKey,
  JSON.stringify([1, 2, 3, 4, 5].map((i) => noon - i * 3600000)),
);
clock = noon;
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
fake.Date = Date;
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

// Exercise admin writes through the production dispatch and mocked Sheets ranges.
const sessionId = "9".repeat(32);
props.set("SHOP_SESSIONS", JSON.stringify({ [sessionId]: Date.now() + 60000 }));
app.SpreadsheetApp.newRichTextValue = () => ({
  setText: (value) => ({ build: () => value }),
});
app.SpreadsheetApp.flush = () => {};
const readRange = books.Order.getRange;
books.Order.getRange = (r, c, n, w) => ({
  ...readRange(r, c, n, w),
  getRichTextValues() {
    return [rows[r - 2].row];
  },
  setRichTextValues([values]) {
    rows[r - 2] = { row: values };
    return this;
  },
  setWrap() {
    return this;
  },
  setVerticalAlignment() {
    return this;
  },
  setNotes([notes]) {
    rows[r - 2].receipt = JSON.parse(
      notes
        .filter(Boolean)
        .map((s) => s.slice("SELEVEN_RECEIPT_V1:".length))
        .join(""),
    );
    return this;
  },
});
const draft = {
  orderId: "Z7Y6X5W4",
  stage: "Đang Xử Lí",
  customerName: "Test",
  phone: "0000000000",
  address: "Test",
  note: "Test",
  items: [
    {
      id: "1",
      model: "demo",
      title: "Mouse",
      option: "Custom",
      color: "Black",
      warranty: "3 Tháng",
      price: 220000,
      quantity: 2,
      subtotal: 1,
    },
  ],
  paymentMethod: "COD",
  shippingFee: 38000,
  paidAmount: 38000,
  billUrl: "https://drive.google.com/file/d/test/view",
};
const submit = (changes = {}, params = {}) =>
  post({
    pagesAction: "saveOrder",
    sessionId,
    draft: { ...draft, ...changes },
    ...params,
  });
const list = (stage) =>
  post({ pagesAction: "orders", sessionId, stage, query: "Mouse" });
assert.equal(submit({}, { sessionId: "" }).status, 401);
assert.equal(submit({ paidAmount: -1 }).ok, false);
assert.equal(submit({ billUrl: "https://example.invalid/" }).ok, false);
assert.equal(submit().ok, true);
assert.equal(submit().status, 409);
const existing = list("Đang Xử Lí").orders[0];
assert.equal(existing.receipt.order.totalAmount, 478000);
assert.equal(existing.receipt.order.items[0].subtotal, 440000);
assert.equal(existing.billUrl, draft.billUrl);
assert.equal(existing.receipt.admin, undefined);
const lookup = post({ pagesAction: "lookup", orderId: draft.orderId });
assert.equal(lookup.ok, true);
assert.equal(JSON.stringify(lookup).includes("drive.google.com"), false);
const authLookup = post({
  action: "getOrderReceipt",
  secret,
  orderId: draft.orderId,
  authorized: true,
});
assert.equal(authLookup.receipt.admin, undefined);
productData[1][3] = "999999";
const editing = { originalId: draft.orderId, version: existing.version };
assert.equal(
  submit(
    {
      stage: "Đang Vận Chuyển",
      paymentMethod: "Thanh Toán Một Phần",
      paidAmount: 100000,
      createdAt: "2000",
    },
    editing,
  ).ok,
  true,
);
assert.equal(submit({}, editing).status, 409);
assert.equal(list("Đang Xử Lí").total, 0);
const edited = list("Đang Vận Chuyển").orders[0];
assert.equal(edited.receipt.order.createdAt, existing.receipt.order.createdAt);
assert.equal(edited.receipt.order.items[0].price, 220000);
assert.equal(edited.receipt.order.paidAmount, 100000);
const renamed = "X9X8X7X6";
assert.equal(
  submit(
    { stage: "Đã Giao", orderId: renamed },
    { ...editing, version: edited.version },
  ).ok,
  true,
);
assert.equal(submit().status, 409);
assert.equal(list("Đã Giao").orders[0].orderId, renamed);
assert.equal(post({ pagesAction: "lookup", orderId: draft.orderId }).ok, false);
console.log(
  "Order editing, conflict checks, status filters, snapshots and private bill links passed",
);

const files = [];
app.Utilities.base64Decode = (data) => Array.from(Buffer.from(data, "base64"));
app.Utilities.newBlob = (bytes, type, name) => ({ bytes, type, name });
app.Drive = {
  Files: {
    create: (meta, blob) => {
      files.push({ meta, blob });
      return { id: "fake-file-" + files.length };
    },
  },
};
const bill = Buffer.from([
  255,
  216,
  255,
  ...Array(150).fill(0),
  255,
  217,
]).toString("base64");
const billDraft = { orderId: "X4Y3X2Z1", billUrl: "" };
assert.equal(submit(billDraft, { bill: "bad" }).status, 422);
assert.equal(files.length, 0);
assert.equal(submit(billDraft, { bill }).ok, true);
assert.equal(files.length, 2);
assert.equal(files[1].meta.parents[0], "fake-file-1");
assert.equal(
  list("Đang Xử Lí").orders[0].billUrl,
  "https://drive.google.com/file/d/fake-file-2/view",
);
assert.equal(
  JSON.stringify(
    post({ pagesAction: "lookup", orderId: billDraft.orderId }),
  ).includes("fake-file"),
  false,
);
assert.equal(JSON.stringify(rows.at(-1)).includes(bill), false);
productData[1] = ["1", "demo", "Test", "150", "", '[{"name":"Blue"}]'];
cache.clear();
const newOrder = post({ pagesAction: "order", order: { ...order, bill } });
assert.equal(newOrder.ok, true);
assert.equal(files.length, 3);
assert.equal(
  rows.at(-1).receipt.admin.billUrl,
  "https://drive.google.com/file/d/fake-file-3/view",
);
assert.equal(
  JSON.stringify(
    post({
      pagesAction: "lookup",
      orderId: newOrder.orderId,
      accessToken: newOrder.accessToken,
    }),
  ).includes("fake-file"),
  false,
);
console.log(
  "Storefront and admin uploads, private Drive links and invalid bill rejection passed",
);
