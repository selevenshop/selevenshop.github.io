import assert from "node:assert/strict";
import { orderCopyContent, copyOrderContent } from "../src/lib/order-copy.ts";

const first = {
  id: "fixture-1",
  title: "G102",
  model: "G102",
  color: "Đen",
  option: "Cũ 98%",
  warranty: "3 Tháng",
  price: 250000,
  quantity: 1,
  subtotal: 250000,
};
const second = {
  ...first,
  id: "fixture-2",
  title: "G304",
  color: "Trắng",
  option: "Cũ 90%",
  price: 100000,
  subtotal: 100000,
};
const item = {
  orderId: "A1B2C3D4",
  row: [],
  receipt: {
    orderId: "A1B2C3D4",
    order: {
      customerName: "Khách Test",
      phone: "0900000000",
      address: "Địa chỉ mẫu",
      createdAt: "2026-12-30T00:00:00Z",
      items: [first],
      totalAmount: 288000,
      shippingFee: 38000,
      paidAmount: 38000,
      paymentMethod: "COD",
    },
    products: [],
  },
};
const suffix = "\nKhách Test - 0900000000\nĐịa chỉ mẫu";
const single = "G102 Đen, Cũ 98%, BH 3 Tháng thu 250K, Freeship" + suffix;
assert.equal(orderCopyContent(item).text, single);
assert.equal(
  orderCopyContent(item).html,
  "G102 Đen, Cũ 98%, BH 3 Tháng thu 250K, Freeship<br><strong>Khách Test - 0900000000</strong><br><strong>Địa chỉ mẫu</strong>",
);
const editOrder = (fields) => ({
  ...item,
  receipt: { ...item.receipt, order: { ...item.receipt.order, ...fields } },
});
const multi =
  "G102 Đen, Cũ 98%, BH 3 Tháng\nG304 Trắng, Cũ 90%, BH 3 Tháng\nthu 250K, Freeship" +
  suffix;
assert.equal(
  orderCopyContent(
    editOrder({
      items: [first, second],
      totalAmount: 388000,
      paidAmount: 138000,
      paymentMethod: "Thanh Toán Một Phần",
    }),
  ).text,
  multi,
);
assert.equal(
  orderCopyContent(
    editOrder({
      items: [first, second],
      totalAmount: 388000,
      paidAmount: 388000,
      paymentMethod: "Chuyển Khoản",
    }),
  ).text,
  multi.replace("250K", "0K"),
);
assert.equal(
  orderCopyContent(editOrder({ totalAmount: 288000, paidAmount: 288000 })).text,
  single.replace("250K", "0K"),
);
assert.equal(
  orderCopyContent(editOrder({ totalAmount: 288000, paidAmount: 37500 })).text,
  single.replace("250K", "250,5K"),
);
assert.ok(
  orderCopyContent(
    editOrder({ items: [{ ...first, quantity: 2, warranty: "BH 3 Tháng" }] }),
  ).text.startsWith("G102 Đen x2, Cũ 98%, BH 3 Tháng"),
);
const legacy = {
  orderId: item.orderId,
  receipt: null,
  row: [
    item.orderId,
    "G102\nĐen · Cũ 98% · 3 Tháng\n250.000 ₫ × 1\nTiền ship: 38.000 ₫\nTổng thanh toán: 288.000 ₫",
    "COD\nThu khi nhận hàng: 200.000 ₫\nTiền cọc: 88.000 ₫",
    "Khách Test\n0900000000\nĐịa chỉ mẫu",
    "",
  ],
};
assert.equal(orderCopyContent(legacy).text, single.replace("250K", "200K"));
assert.throws(() => orderCopyContent({ ...item, receipt: null }));
assert.throws(() => orderCopyContent(editOrder({ paidAmount: 300000 })));
assert.ok(
  orderCopyContent(editOrder({ address: "<script> & test" })).html.includes(
    "&lt;script&gt; &amp; test",
  ),
);

let payload;
Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: {
    clipboard: {
      async write(items) {
        payload = items[0].data;
      },
    },
  },
});
globalThis.ClipboardItem = class {
  constructor(data) {
    this.data = data;
  }
};
assert.equal(await copyOrderContent(orderCopyContent(item), null), true);
assert.equal(await payload["text/plain"].text(), single);
assert.equal(await payload["text/html"].text(), orderCopyContent(item).html);
let plain;
navigator.clipboard.write = async () => {
  throw Error("unsupported");
};
navigator.clipboard.writeText = async (text) => {
  plain = text;
};
assert.equal(await copyOrderContent(orderCopyContent(item), null), true);
assert.equal(plain, single);
console.log(
  "Order copy checks passed: single/multi-line, COD/transfer/partial, legacy amount, rich/plain clipboard",
);
