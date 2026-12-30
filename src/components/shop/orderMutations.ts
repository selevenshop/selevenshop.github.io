import {
  draftError,
  stages,
  type OrderDraft,
  type Stage,
} from "@/lib/shop-orders";
import type { ShopOrder } from "@/lib/shop-orders-cache";

export function initialDraft(item: ShopOrder | null): OrderDraft {
  const o = item?.receipt?.order;
  const [customerName = "", phone = "", ...address] = (
    item?.row[3] ?? ""
  ).split("\n");
  const shippingSupport = o?.shippingSupport ?? 0;
  const shippingFee = (o?.shippingFee ?? 0) + shippingSupport;
  const paymentMethod =
    o?.paymentMethod ??
    (item?.row[2]?.startsWith("COD") ? "COD" : "Chuyển Khoản");
  return {
    orderId: item?.orderId ?? "",
    customerName: o?.customerName ?? customerName,
    phone: o?.phone ?? phone,
    address: o?.address ?? address.join(", "),
    note: o?.note ?? item?.row[4] ?? "",
    items: o?.items ?? [],
    shippingFee,
    shippingSupport,
    paymentMethod,
    paidAmount:
      o?.paidAmount ??
      (paymentMethod === "COD" ? shippingFee : (o?.totalAmount ?? 0)),
    stage: o?.stage ?? stages[0],
  };
}

async function writeOrder(item: ShopOrder | null, draft?: OrderDraft) {
  const response = await fetch("/api/shop/orders", {
    method: draft ? "PATCH" : "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      draft,
      originalId: item?.orderId,
      version: item?.version ?? "",
    }),
  });
  const result = await response.json();
  if (
    !response.ok ||
    !result.ok ||
    !result.orderId ||
    (item && result.orderId !== item.orderId)
  ) {
    throw Error(
      result.message ||
        (draft ? "Không thể lưu đơn hàng." : "Không thể xóa đơn hàng."),
    );
  }
}

export function saveOrder(item: ShopOrder | null, draft: OrderDraft) {
  return writeOrder(item, draft);
}

export function deleteOrder(item: ShopOrder) {
  return writeOrder(item);
}

export async function applyOrderAction(
  item: ShopOrder,
  next: Stage | "delete",
) {
  if (next === "delete") return deleteOrder(item);
  const draft = { ...initialDraft(item), stage: next };
  const problem = draftError(draft);
  if (problem) throw Error(problem);
  return saveOrder(item, draft);
}

export async function applyOrderBatch(
  selected: ShopOrder[],
  action: Stage | "delete",
  progress: (done: number) => void,
) {
  // Sheets writes share a script lock. Keep them sequential.
  const failed = new Set<string>();
  let reason = "";
  for (const [i, item] of selected.entries()) {
    try {
      await applyOrderAction(item, action);
    } catch (error) {
      failed.add(item.orderId);
      reason ||=
        error instanceof Error ? error.message : "Không thể cập nhật đơn hàng.";
    }
    progress(i + 1);
  }
  return { failed, reason };
}
