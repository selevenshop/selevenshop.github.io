import type { ReceiptProduct } from "@/lib/order-types";
import type { OrderReceipt } from "@/lib/order-receipt";
import type { OrderPayload } from "@/lib/order-types";
import type { Product } from "@/data/products";

const moneyValue = (value: string) => Number(value.replace(/[^0-9]/g, ""));
const lines = (value: string) => value.replace(/\r\n/g, "\n").split("\n");

// Older orders were recorded only as five human-readable cells. Preserve the
// original amounts/variants; look up only product artwork in the catalog.
export function legacyOrderReceipt(row: string[], catalog: Product[]): OrderReceipt | null {
  if (!Array.isArray(row) || row.length < 5) return null;
  const [orderId, productCell, paymentCell, customerCell, note] = row;
  if (![orderId, productCell, paymentCell, customerCell, note].every((v) => typeof v === "string")) return null;
  const productLines = lines(productCell);
  const shippingLine = productLines.findLast((line) => line.startsWith("Tiền ship:"));
  const totalLine = productLines.findLast((line) => line.startsWith("Tổng thanh toán:"));
  if (!shippingLine || !totalLine) return null;
  const shippingFee = moneyValue(shippingLine);
  const totalAmount = moneyValue(totalLine);
  const cutoff = productLines.lastIndexOf(shippingLine);
  const blocks = productLines.slice(0, cutoff).join("\n").trim().split(/\n\s*\n/);
  const items: OrderPayload["items"] = [];
  const products: ReceiptProduct[] = [];
  for (const block of blocks) {
    const parts = lines(block).filter(Boolean);
    const priceLine = parts.pop();
    const match = priceLine?.match(/^(.*?)\s*×\s*(\d+)$/u);
    if (!match || parts.length < 1) return null;
    const title = parts[0];
    const variants = (parts[1] ?? "").split(" · ").filter(Boolean);
    const color = variants[0] ?? "";
    const warranty = variants.length > 1 ? variants.at(-1)! : "";
    const option = variants.length > 2 ? variants.slice(1, -1).join(" · ") : undefined;
    const price = moneyValue(match[1]);
    const quantity = Number(match[2]);
    const product = catalog.find((p) => p.title.trim() === title.trim());
    const image = product?.colors.find((c) => c.name === color)?.image ?? product?.colors[0]?.image ?? "";
    const id = product?.id ?? orderId + "-" + items.length;
    const model = product?.model ?? "";
    items.push({ id, title, model, color, option, warranty, price, quantity, subtotal: price * quantity, image, handle: product?.handle });
    products.push({ productId: id, title, model, color, option, warranty, price, quantity, currency: "VND", image, handle: product?.handle ?? "" });
  }
  const [customerName = "", phone = "", ...addressLines] = lines(customerCell);
  if (!items.length || !phone) return null;
  const order: OrderPayload = {
    createdAt: "", customerName, phone, email: "", country: "Vietnam", address: addressLines.join("\n"),
    note, items, shippingFee, totalAmount, currency: "VND",
    paymentMethod: paymentCell.startsWith("COD") ? "COD" : "Chuyển Khoản",
  };
  return { orderId, order, products };
}

// Preserve older sheet rows whose formatting predates the structured receipt.
export function rawLegacyReceipt(row: string[]): OrderReceipt | null {
  if (!Array.isArray(row) || row.length < 5 || !row.every(v => typeof v === "string")) return null;
  return {
    orderId: row[0], legacyRow: row,
    order: { createdAt: "", customerName: "", email: "", phone: "", country: "",
      address: "", items: [], totalAmount: 0, shippingFee: 0, currency: "VND" },
    products: [],
  };
}
