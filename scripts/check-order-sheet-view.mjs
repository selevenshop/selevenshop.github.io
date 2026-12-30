import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
const receipt = {
  orderId: "A1B2C3D4",
  order: {
    customerName: "Test",
    phone: "0900000000",
    address: "Mock address",
    note: "Mock note",
    paymentMethod: "COD",
    paidAmount: 38000,
    shippingFee: 38000,
    totalAmount: 998000,
    stage: "Đã Giao",
    items: [
      {
        title: "G102",
        color: "Đen",
        option: "Cũ 98%",
        warranty: "3 Tháng",
        quantity: 2,
        price: 250000,
      },
      {
        title: "G304",
        color: "Đen",
        option: "Cũ 98%",
        warranty: "3 Tháng",
        quantity: 1,
        price: 460000,
      },
    ],
  },
};
const raw = [
  receipt.orderId,
  "G102\nĐen · Cũ 98% · 3 Tháng\n250.000 ₫ × 2\n\nG304\nĐen · Cũ 98% · 3 Tháng\n460.000 ₫ × 1\nTiền ship: 38.000 ₫\nTổng thanh toán: 998.000 ₫",
  "COD\nThu khi nhận hàng: 960.000 ₫\nTiền cọc: 38.000 ₫\nTrạng thái: Đã Giao",
  "Test\n0900000000\nMock address",
  "Mock note",
];
const values = [
  ["ID", "SẢN PHẨM", "HÌNH THỨC THANH TOÁN", "THÔNG TIN KHÁCH HÀNG", "GHI CHÚ"],
  [...raw],
];
const notes = [
  Array(5).fill(""),
  ["SELEVEN_RECEIPT_V1:" + JSON.stringify(receipt), "", "", "", ""],
];
const hidden = [];
let insertions = 0;
const range = (r, c, n = 1, w = 1) => {
  const select = (data) =>
    Array.from({ length: n }, (_, i) =>
      Array.from({ length: w }, (_, j) => data[r + i - 1]?.[c + j - 1] ?? ""),
    );
  const write = (data, rows) => {
    for (let i = 0; i < n; i++) {
      data[r + i - 1] ??= [];
      for (let j = 0; j < w; j++) data[r + i - 1][c + j - 1] = rows[i][j];
    }
  };
  const o = {
    getDisplayValues: () => select(values),
    getRichTextValues: () => select(values),
    getRichTextValue: () => select(values)[0][0],
    getDisplayValue: () => select(values)[0][0],
    getValue: () => select(values)[0][0],
    getFormula: () => "",
    setRichTextValue: (v) => {
      write(values, [[v]]);
      return o;
    },
    setValue: (v) => {
      write(values, [[v]]);
      return o;
    },
    createTextFinder: (id) => ({
      matchEntireCell: () => ({
        findNext: () => {
          const i = select(values).findIndex((row) => row[0] === id);
          return i < 0 ? null : { getRow: () => r + i };
        },
      }),
    }),
    getNotes: () => select(notes),
    getBackgrounds: () => [Array(w).fill("#a0c5e5")],
    setValues: (v) => {
      write(values, v);
      return o;
    },
    setRichTextValues: (v) => {
      write(values, v);
      return o;
    },
    setNotes: (v) => {
      write(notes, v);
      return o;
    },
  };
  for (const key of [
    "setBackgrounds",
    "setFontWeight",
    "setWrap",
    "setVerticalAlignment",
    "setNumberFormat",
  ])
    o[key] = () => o;
  return o;
};
const sheet = {
  getRange: range,
  getLastRow: () => values.length,
  getMaxRows: () => 20,
  insertColumnsBefore: (col, count) => {
    insertions++;
    for (const row of [...values, ...notes])
      row.splice(col - 1, 0, ...Array(count).fill(""));
  },
  setFrozenRows() {},
  setColumnWidth() {},
  showColumns() {},
  hideColumns: (c, n) => hidden.push(c, n),
  autoResizeRows() {},
};
const props = new Map([["ORDER_WEBHOOK_SECRET", "test-only"]]);
const app = {
  PropertiesService: {
    getScriptProperties: () => ({
      getProperty: (k) => props.get(k),
      setProperty: (k, v) => props.set(k, v),
    }),
  },
  SpreadsheetApp: {
    newTextStyle: () => {
      const style = { build: () => ({}) };
      for (const key of [
        "setBold",
        "setItalic",
        "setFontSize",
        "setForegroundColor",
      ])
        style[key] = () => style;
      return style;
    },
    newRichTextValue: () => {
      let text = "";
      const b = {
        setText: (v) => {
          text = v;
          return b;
        },
        setTextStyle: () => b,
        build: () => text,
      };
      return b;
    },
    flush() {},
  },
  Utilities: { getUuid: () => "next-version" },
  jsonOutput: (v) => JSON.parse(JSON.stringify(v)),
  console,
};
runInNewContext(
  readFileSync("scripts/google-sheets-order-receipt.gs", "utf8") +
    "\n" +
    readFileSync("scripts/order-sheet-view.gs", "utf8") +
    "\n" +
    readFileSync("scripts/shop-webapp.gs", "utf8"),
  app,
);
app.jsonOutput = (v) => JSON.parse(JSON.stringify(v));
const ss = { getSheetByName: () => sheet };
const run = (preview = false) =>
  app.migrateOrderLayout_(ss, { secret: "test-only", preview });
assert.equal(app.migrateOrderLayout_(ss, { secret: "bad" }).ok, false);
assert.equal(run(true).layout, "legacy");
assert.equal(insertions, 0);
const before = [...notes[1]];
assert.equal(run().preserved, true);
assert.deepEqual(values[0].slice(0, 6), [
  "ID",
  "SẢN PHẨM",
  "THÔNG TIN KHÁCH HÀNG",
  "THANH TOÁN",
  "TRẠNG THÁI",
  "MÃ ĐƠN",
]);
assert.equal(values[1][0], receipt.orderId);
assert.equal(
  values[1][1],
  "G102 x 2\nĐen · Cũ 98% · 3 Tháng\n250.000đ\n\nG304\nĐen · Cũ 98% · 3 Tháng\n460.000đ",
);
assert.equal(values[1][2], "Test - 0900000000\nMock address\nMock note");
assert.equal(values[1][3], "COD\n38.000đ\n960.000đ");
assert.equal(values[1][4], "Đã Giao");
assert.equal(values[1][5] ?? "", "");
assert.deepEqual(values[1].slice(6, 11), raw);
assert.deepEqual(notes[1].slice(6, 11), before);
assert.deepEqual(hidden, [7, 5]);
assert.equal(app.orderStorageColumn_(sheet), 7);
values[1][5] = "MANUAL-01";
assert.equal(run().preserved, true);
assert.equal(insertions, 1);
assert.equal(values[1][5], "MANUAL-01");
const legacy = JSON.parse(JSON.stringify(app.orderViewLines_(raw, null, 7)));
assert.equal(legacy[1].map((x) => x.text).join("\n"), values[1][1]);
assert.equal(legacy[3].map((x) => x.text).join("\n"), values[1][3]);
const editedReceipt = JSON.parse(JSON.stringify(receipt));
editedReceipt.order.note = "Updated note";
const updatedRaw = [...raw];
updatedRaw[4] = "Updated note";
assert.equal(
  app.storeOrder_(sheet, {
    action: "saveOrder",
    row: updatedRaw,
    receipt: editedReceipt,
    originalId: receipt.orderId,
    version: "",
  }).ok,
  true,
);
assert.equal(values[1][5], "MANUAL-01");
assert.equal(values[1][2], "Test - 0900000000\nMock address\nUpdated note");
assert.equal(values[1][10], "Updated note");
// Simulate v9 -> v10: existing E ID should become hidden G, F remains empty.
values.splice(
  0,
  values.length,
  [
    "SẢN PHẨM",
    "THÔNG TIN KHÁCH HÀNG",
    "THANH TOÁN",
    "TRẠNG THÁI",
    "MÃ ĐƠN",
    "SẢN PHẨM",
    "HÌNH THỨC THANH TOÁN",
    "THÔNG TIN KHÁCH HÀNG",
    "GHI CHÚ",
  ],
  ["view", "view", "view", "view", ...raw],
);
notes.splice(0, notes.length, Array(9).fill(""), ["", "", "", "", ...before]);
assert.equal(run(true).layout, "intermediate");
assert.equal(run().preserved, true);
assert.equal(values[1][0], receipt.orderId);
assert.equal(values[1][5] ?? "", "");
assert.deepEqual(values[1].slice(6, 11), raw);
assert.deepEqual(notes[1].slice(6, 11), before);
const toShip = JSON.parse(JSON.stringify(receipt));
toShip.order.stage = "Đang Vận Chuyển";
const shippingRaw = [...raw];
shippingRaw[2] = raw[2].replace("Đã Giao", "Đang Vận Chuyển");
const request = {
  action: "saveOrder",
  row: shippingRaw,
  receipt: toShip,
  originalId: receipt.orderId,
  version: "",
};
assert.equal(app.storeOrder_(sheet, request).ok, false);
assert.equal(values[1][4], "Đã Giao");
assert.equal(
  app.storeOrder_(sheet, {
    ...request,
    shippingCode: "000123",
    expectedShippingCode: "",
  }).ok,
  true,
);
assert.equal(values[1][4], "Đang Vận Chuyển");
assert.equal(values[1][5], "000123");
const listed = app.listShopOrders(ss, {
  secret: "test-only",
  stage: "Đang Vận Chuyển",
});
assert.equal(listed.orders[0].shippingCode, "000123");
assert.equal(listed.orders[0].receipt.order.shippingCode, undefined);
const updated = JSON.parse(JSON.stringify(toShip));
assert.equal(
  app.storeOrder_(sheet, {
    ...request,
    receipt: updated,
    version: "next-version",
    shippingCode: "NEW",
    expectedShippingCode: "stale",
  }).status,
  409,
);
assert.equal(values[1][5], "000123");
assert.equal(
  app.storeOrder_(sheet, {
    ...request,
    receipt: updated,
    version: "next-version",
    shippingCode: "000456",
    expectedShippingCode: "000123",
  }).ok,
  true,
);
assert.equal(values[1][5], "000456");
assert.equal(
  app.storeOrder_(sheet, {
    ...request,
    receipt: updated,
    version: "next-version",
  }).ok,
  true,
);
assert.equal(values[1][5], "000456");
console.log(
  "Order sheet layout: legacy/v9 migration, final layout, snapshot/notes, manual code preservation on edit/re-run PASS",
);
