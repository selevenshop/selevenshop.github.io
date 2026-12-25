import assert from "node:assert/strict";
import { getOrderReceipt, getReceiptAmounts, isOrderId, rememberOrderReceipt, getOrderSearchPhone, rememberOrderSearchPhone } from "../src/lib/order-receipt.ts";

const data = new Map();
globalThis.window = { sessionStorage: {
  getItem: (key) => data.get(key) ?? null,
  setItem: (key, value) => data.set(key, value),
} };
const orderId = "B8B4J3O9";
const items = Array.from({ length: 5 }, (_, index) => ({
  id: `test-${index}`, title: `Test ${index}`, model: "Test", color: "Đen", warranty: "3 Tháng",
  price: 100000, quantity: index + 1, subtotal: 100000 * (index + 1),
}));
const itemTotal = 1500000;
const shippingFee = 38000;
const receipt = {
  orderId,
  order: {
    createdAt: "2026-12-22T00:00:00Z",
    customerName: "TEST",
    phone: "0000000000",
    email: "",
    country: "Vietnam",
    address: "TEST",
    items, currency: "VND", shippingFee, totalAmount: itemTotal + shippingFee, paymentMethod: "COD",
  },
  products: items.map((item) => ({ ...item, productId: item.id, image: "", handle: item.id, currency: "VND" })),
  receiptSelected: true,
};
assert.equal(isOrderId(orderId), true);
assert.equal(isOrderId("invalid"), false);
rememberOrderReceipt(receipt);
assert.equal(getOrderReceipt(orderId).products.length, 5);
assert.equal(getOrderReceipt("A1B2C3D4"), null);
assert.deepEqual(getReceiptAmounts(receipt), {
  itemTotal, shippingFee, total: itemTotal + shippingFee, isCOD: true, deposit: shippingFee,
  dueOnDelivery: itemTotal, transferAmount: 0, receiptSelected: true,
});
const transfer = { ...receipt, order: { ...receipt.order, paymentMethod: "Chuyển Khoản" }, receiptSelected: false };
assert.deepEqual(getReceiptAmounts(transfer), {
  itemTotal, shippingFee, total: itemTotal + shippingFee, isCOD: false, deposit: 0,
  dueOnDelivery: 0, transferAmount: itemTotal + shippingFee, receiptSelected: false,
});
console.log("Order receipt checks passed: all products, COD, bank transfer, private session lookup");

const { orderAccessToken, validOrderAccessToken } = await import("../src/lib/order-access.ts");
const token = orderAccessToken(orderId, "test-secret-only");
assert.equal(validOrderAccessToken(orderId, "test-secret-only", token), true);
assert.equal(validOrderAccessToken("A1B2C3D4", "test-secret-only", token), false);
assert.equal(validOrderAccessToken(orderId, "other-secret", token), false);
assert.equal(validOrderAccessToken(orderId, "test-secret-only", ""), false);
const { legacyOrderReceipt } = await import("../src/lib/legacy-order-receipt.ts");
const old = legacyOrderReceipt([orderId, "TEST A\nĐen · Test · 3 Tháng\n100.000 ₫ × 2\n\nTEST B\nTrắng · 3 Tháng\n50.000 ₫ × 1\nTiền ship: 38.000 ₫\nTổng thanh toán: 288.000 ₫", "COD\nThu khi nhận hàng: 250.000 ₫\nTiền cọc: 38.000 ₫", "TEST\n0000000000\nĐịa chỉ thử", "Không giao hàng"], []);
assert.equal(old.products.length, 2);
assert.equal(old.order.totalAmount, 288000);
assert.equal(old.order.shippingFee, 38000);
assert.equal(old.products[0].quantity, 2);
console.log("Legacy receipt and scoped access token checks passed");

const redactedId = "A1B2C3D4";
rememberOrderReceipt({ ...receipt, orderId: redactedId, redacted: true });
assert.equal(getOrderReceipt(redactedId), null);
rememberOrderSearchPhone(redactedId, "0000000000");
assert.equal(getOrderSearchPhone(redactedId), "0000000000");
assert.equal(getOrderSearchPhone("B1B2C3D4"), undefined);
console.log("Public lookup does not save a private receipt grant.");
