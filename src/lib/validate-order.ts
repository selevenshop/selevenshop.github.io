import {
  getWarrantyOptions,
  isWarrantyAvailable,
  type Product,
} from "../data/products.ts";
import type { OrderPayload } from "./order-submission";

export function validatedOrder(
  raw: OrderPayload,
  catalog: Product[],
): OrderPayload | null {
  const text = (s: unknown, max: number) =>
    typeof s === "string" &&
    s.trim().length > 0 &&
    s.length <= max &&
    !/[\r\n]/.test(s);
  if (
    !raw ||
    !text(raw.customerName, 120) ||
    !text(raw.address, 500) ||
    typeof raw.phone !== "string" ||
    !/^0\d{9}$/.test(raw.phone) ||
    typeof raw.provinceCode !== "string" ||
    !/^\d{2}$/.test(raw.provinceCode) ||
    (raw.note !== undefined &&
      (typeof raw.note !== "string" || raw.note.length > 1000)) ||
    (raw.paymentMethod !== "COD" && raw.paymentMethod !== "Chuyển Khoản") ||
    raw.currency !== "VND" ||
    !Array.isArray(raw.items) ||
    !raw.items.length ||
    raw.items.length > 50
  )
    return null;
  const city = raw.address
    .split(",")
    .at(-1)
    ?.trim()
    .toLowerCase()
    .replace(/^thành phố /, "");
  const code = city === "hà nội" ? "01" : city === "hồ chí minh" ? "79" : null;
  if (
    code ? raw.provinceCode !== code : ["01", "79"].includes(raw.provinceCode)
  )
    return null;
  const shippingFee = code ? 38000 : 40000;
  const items: OrderPayload["items"] = [];
  let totalAmount = shippingFee;
  for (const item of raw.items) {
    if (
      !item ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 99
    )
      return null;
    const product = catalog.find(
      (p) => p.handle === item.handle && p.status !== "hidden",
    );
    if (!product) return null;
    const color = product.colors.find(
      (c) => !c.disabled && c.name === item.color,
    );
    const option = product.options?.find((o) => o.label === item.option);
    if (
      !color ||
      (product.options?.length ? !option : item.option != null) ||
      (option?.availableColors && !option.availableColors.includes(color.name))
    )
      return null;
    const id = option ? product.id + "-" + option.label : product.id;
    const price = option?.price ?? product.price;
    if (
      item.id !== id ||
      !Number.isSafeInteger(price) ||
      price <= 0 ||
      price !== item.price ||
      !getWarrantyOptions(product).some(
        (w) =>
          w.label === item.warranty &&
          isWarrantyAvailable(w, color.name, option?.label),
      )
    )
      return null;
    const subtotal = price * item.quantity;
    totalAmount += subtotal;
    items.push({
      id,
      title: product.title,
      model: product.model,
      color: color.name,
      option: option?.label,
      warranty: item.warranty,
      price,
      subtotal,
      quantity: item.quantity,
      image: color.image,
      handle: product.handle,
    });
  }
  if (
    !Number.isSafeInteger(totalAmount) ||
    totalAmount !== raw.totalAmount ||
    shippingFee !== raw.shippingFee
  )
    return null;
  return {
    createdAt: new Date().toISOString(),
    customerName: raw.customerName.trim(),
    email: "",
    phone: raw.phone,
    country: "Vietnam",
    address: raw.address.trim(),
    note: raw.note,
    items,
    totalAmount,
    shippingFee,
    currency: "VND",
    paymentMethod: raw.paymentMethod,
    receiptSelected: raw.receiptSelected === true,
  };
}
