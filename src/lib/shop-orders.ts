import type { OrderPayload, OrderItemPayload } from "./order-types";
import { isOrderId, isOrderPhone } from "./order-search.ts";

export const stages = [
  "Đang Xử Lí",
  "Đang Vận Chuyển",
  "Đã Giao",
  "Đã Tất Toán",
] as const;
export type Stage = (typeof stages)[number];
export const stageSlugs: Record<Stage, string> = {
  "Đang Xử Lí": "dang-xu-li",
  "Đang Vận Chuyển": "dang-van-chuyen",
  "Đã Giao": "da-giao",
  "Đã Tất Toán": "da-tat-toan",
};
export function stageFromSlug(slug: string) {
  return stages.find((stage) => stageSlugs[stage] === slug);
}
export type Payment = NonNullable<OrderPayload["paymentMethod"]>;
export type OrderDraft = Pick<
  OrderPayload,
  "customerName" | "phone" | "address" | "note" | "shippingFee" | "items"
> & {
  orderId: string;
  stage: Stage;
  paymentMethod: Payment;
  paidAmount: number;
  // The draft shippingFee is the gross fee before this support.
  shippingSupport?: number;
  shippingCode?: string;
  expectedShippingCode?: string;
};

export const itemsTotal = (items: OrderItemPayload[]) =>
  items.reduce((sum, i) => sum + i.price * i.quantity, 0);
export const orderDraftTotal = (d: OrderDraft) =>
  itemsTotal(d.items) + d.shippingFee - (d.shippingSupport ?? 0);
const money = (n: number) =>
  Number.isSafeInteger(n) && n >= 0 && n <= 999999999999;
const text = (s: string, max: number) =>
  typeof s === "string" && s.length <= max && !/[\r\n]/.test(s);
export function draftError(d: OrderDraft) {
  if (!d || (d.orderId && !isOrderId(d.orderId)))
    return "ID gồm 4 cặp chữ và số, ví dụ A1B2C3D4.";
  if (!stages.includes(d.stage)) return "Trạng thái không hợp lệ.";
  if (
    d.shippingCode !== undefined &&
    (!text(d.shippingCode, 120) ||
      [...d.shippingCode].some(
        (c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127,
      ))
  ) {
    return "Mã đơn không hợp lệ (tối đa 120 ký tự).";
  }
  if (
    !text(d.customerName, 120) ||
    !d.customerName.trim() ||
    !isOrderPhone(d.phone) ||
    !text(d.address, 500) ||
    !d.address.trim() ||
    typeof d.note !== "string" ||
    d.note.length > 1000
  )
    return "Nhập tên, số điện thoại 10 chữ số bắt đầu bằng 0 và địa chỉ.";
  if (!Array.isArray(d.items) || !d.items.length || d.items.length > 50)
    return "Đơn hàng cần từ 1 đến 50 dòng sản phẩm.";
  for (const item of d.items) {
    if (
      !item ||
      !text(item.title, 240) ||
      !item.title.trim() ||
      !text(item.color, 120) ||
      !text(item.option ?? "", 180) ||
      !text(item.warranty, 120) ||
      !text(item.id, 300) ||
      !text(item.handle ?? "", 300) ||
      !text(item.model, 200) ||
      !text(item.image ?? "", 2048) ||
      !money(item.price) ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 99
    )
      return "Kiểm tra lại tên, đơn giá và số lượng sản phẩm (1–99).";
  }
  const support = d.shippingSupport ?? 0;
  if (
    !money(support) ||
    support > d.shippingFee ||
    (support > 0 && d.paymentMethod !== "Chuyển Khoản")
  )
    return "Hỗ trợ ship phải từ 0 đến phí ship và chỉ áp dụng cho chuyển khoản đủ.";
  const total = orderDraftTotal(d);
  if (
    !money(d.shippingFee) ||
    !money(total) ||
    !money(d.paidAmount) ||
    d.paidAmount > total
  )
    return "Số tiền đã nhận và phí ship phải hợp lệ, không vượt tổng thanh toán.";
  if (
    !["COD", "Chuyển Khoản", "Thanh Toán Một Phần"].includes(d.paymentMethod) ||
    (d.paymentMethod === "Chuyển Khoản" && d.paidAmount !== total)
  )
    return "Kiểm tra lại số tiền chuyển khoản.";
  if (
    d.paymentMethod === "Thanh Toán Một Phần" &&
    (!d.paidAmount || d.paidAmount === total)
  )
    return "Số tiền trả trước phải lớn hơn 0 và nhỏ hơn tổng thanh toán.";
  return "";
}
export function snapshotOrder(d: OrderDraft, createdAt: string): OrderPayload {
  const items = d.items.map(
    ({
      id,
      title,
      model,
      color,
      option,
      warranty,
      price,
      quantity,
      image,
      handle,
    }) => ({
      id,
      title: title.trim(),
      model,
      color,
      option,
      warranty,
      price,
      quantity,
      subtotal: price * quantity,
      image,
      handle,
    }),
  );
  return {
    createdAt,
    customerName: d.customerName.trim(),
    phone: d.phone,
    address: d.address.trim(),
    note: d.note?.trim(),
    email: "",
    country: "Vietnam",
    currency: "VND",
    items,
    shippingFee: d.shippingFee - (d.shippingSupport ?? 0),
    ...((d.shippingSupport ?? 0) > 0
      ? { shippingSupport: d.shippingSupport }
      : {}),
    totalAmount: orderDraftTotal(d),
    paymentMethod: d.paymentMethod,
    paidAmount: d.paidAmount,
    stage: d.stage,
  };
}
