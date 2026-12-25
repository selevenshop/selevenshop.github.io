import assert from "node:assert/strict";
import { validatedOrder } from "../src/lib/validate-order.ts";
const catalog = [
  {
    id: "1",
    title: "Test",
    handle: "demo",
    price: 123,
    colors: [{ name: "Blue" }],
    options: [{ label: "XL", price: 150 }],
  },
];
const item = {
  id: "1-XL",
  handle: "demo",
  price: 150,
  quantity: 2,
  color: "Blue",
  option: "XL",
  warranty: "3 Tháng",
};
const raw = {
  customerName: "Test",
  phone: "0000000000",
  provinceCode: "01",
  address: "Test, Thành phố Hà Nội",
  paymentMethod: "COD",
  currency: "VND",
  items: [item],
  totalAmount: 38300,
  shippingFee: 38000,
};
assert.equal(validatedOrder(raw, catalog).items[0].subtotal, 300);
for (const change of [
  { price: 1 },
  { color: "Red" },
  { quantity: -1 },
  { option: "fake" },
  { warranty: "fake" },
])
  assert.equal(
    validatedOrder({ ...raw, items: [{ ...item, ...change }] }, catalog),
    null,
  );
for (const change of [
  { totalAmount: 1 },
  { shippingFee: 0 },
  { provinceCode: "79" },
])
  assert.equal(validatedOrder({ ...raw, ...change }, catalog), null);
console.log("Price and shipping checks passed");
