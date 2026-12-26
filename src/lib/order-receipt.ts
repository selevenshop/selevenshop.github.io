import type { CartItem } from "@/components/cart/CartContext";
import type { OrderPayload } from "@/lib/order-submission";

export interface OrderReceipt {
  orderId: string;
  order: OrderPayload;
  products: CartItem[];
  receiptSelected: boolean;
  accessToken?: string;
  redacted?: boolean;
}

const STORAGE_PREFIX = "seleven-order-receipt:";
let sessionReceipt: OrderReceipt | null = null;

import { isOrderId } from "./order-search.ts";
export { isOrderId, isOrderPhone, rememberOrderSearchPhone, getOrderSearchPhone } from "./order-search.ts";

const TOKEN_PREFIX = "seleven-order-access:";
export function rememberOrderAccess(orderId: string, token: string) {
  if (!isOrderId(orderId) || !/^[A-Za-z0-9_-]{43}$/.test(token)) return;
  try { window.sessionStorage.setItem(TOKEN_PREFIX + orderId, token); } catch {}
}

export function getOrderAccess(orderId: string): string | undefined {
  try { return window.sessionStorage.getItem(TOKEN_PREFIX + orderId) ?? undefined; } catch { return undefined; }
}


// This is a private snapshot of the completed checkout, not a public order
// lookup API. A different browser/session cannot retrieve customer details
// merely by visiting or guessing the order ID.
export function rememberOrderReceipt(receipt: OrderReceipt) {
  if (receipt.redacted) return;
  sessionReceipt = receipt;
  try {
    window.sessionStorage.setItem(STORAGE_PREFIX + receipt.orderId, JSON.stringify(receipt));
  } catch {
    // The in-memory snapshot still supports client navigation when storage is blocked.
  }
}

export function getOrderReceipt(orderId: string): OrderReceipt | null {
  if (!isOrderId(orderId)) return null;
  if (sessionReceipt?.orderId === orderId) return sessionReceipt;
  try {
    const saved = window.sessionStorage.getItem(STORAGE_PREFIX + orderId);
    if (!saved) return null;
    const receipt = JSON.parse(saved) as OrderReceipt;
    if (receipt.orderId !== orderId || !receipt.order || !Array.isArray(receipt.products)) return null;
    return receipt;
  } catch {
    return null;
  }
}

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
    // The current checkout has no bank reconciliation. Selected receipts
    // represent a customer-reported transfer, never independently verified.
    receiptSelected: receipt.receiptSelected,
  };
}
