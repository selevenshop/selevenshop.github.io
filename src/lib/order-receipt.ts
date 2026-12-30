import type { ReceiptProduct } from "@/lib/order-types";
import type { OrderPayload } from "@/lib/order-types";

export interface OrderReceipt {
  orderId: string;
  order: OrderPayload;
  products: ReceiptProduct[];
  redacted?: boolean;
  legacyRow?: string[];
}

export { isOrderId, isOrderPhone } from "./order-search.ts";

export function getReceiptAmounts(receipt: OrderReceipt) {
  const { order } = receipt;
  const itemTotal = order.items.reduce((sum, item) => sum + item.subtotal, 0);
  const isCOD = order.paymentMethod === "COD";
  const paid = order.paidAmount ?? (isCOD ? order.shippingFee : order.totalAmount);
  return {
    itemTotal,
    shippingFee: order.shippingFee,
    total: order.totalAmount,
    isCOD,
    deposit: isCOD ? paid : 0,
    dueOnDelivery: order.totalAmount - paid,
    transferAmount: isCOD ? 0 : paid,
  };
}
