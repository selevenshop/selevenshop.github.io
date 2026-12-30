import type { OrderReceipt } from "./order-receipt";

export type ShopOrder = {
  orderId: string;
  version?: string;
  shippingCode?: string;
  row: string[];
  receipt: OrderReceipt | null;
};
export type ShopOrderPage = {
  orders: ShopOrder[];
  total: number;
  page: number;
  pageSize: number;
  loadedAt: number;
};

export function shopOrdersCacheKey(page: number, query: string, stage: string) {
  return JSON.stringify([page, query, stage]);
}
// Browser memory only: never write customer data to localStorage/sessionStorage.
const clientCache = new Map<string, ShopOrderPage>();
function createdTime(item: ShopOrder) {
  const time = Date.parse(item.receipt?.order?.createdAt ?? "");
  return Number.isFinite(time) ? time : -Infinity;
}

function selectPage(data: ShopOrderPage, page: number, stage: string) {
  if (stage !== "Đã Tất Toán") return data;
  const start = (page - 1) * data.pageSize;
  return {
    ...data,
    page,
    orders: data.orders.slice(start, start + data.pageSize),
  };
}

export function readCachedShopOrders(
  page: number,
  query: string,
  stage: string,
) {
  const data = clientCache.get(shopOrdersCacheKey(1, query, stage));
  return data && selectPage(data, page, stage);
}

const pending = new Map<string, Promise<ShopOrderPage>>();
let controller = new AbortController();

export function loadOrderPage(page: number, query: string, stage: string) {
  const key = shopOrdersCacheKey(1, query, stage);
  const cached = clientCache.get(key);
  if (cached) return Promise.resolve(selectPage(cached, page, stage));
  const running = pending.get(key);
  if (running) return running.then((data) => selectPage(data, page, stage));
  const { signal } = controller;
  async function fetchBatch(page: number): Promise<ShopOrderPage> {
    const res = await fetch("/api/shop/orders", {
      method: "POST",
      body: JSON.stringify({ page, query, stage }),
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      signal,
    });
    if (res.status === 401) {
      if (!signal.aborted) {
        clearShopOrderCache();
        throw Error("Vui lòng đăng nhập lại.");
      }
      signal.throwIfAborted();
    }
    const json = await res.json();
    signal.throwIfAborted();
    if (!res.ok || !Array.isArray(json.orders))
      throw Error(json.message || "Không thể tải đơn hàng.");
    if (!Number.isInteger(json.pageSize) || json.pageSize < 1)
      throw Error("Kích thước trang không hợp lệ.");
    return json;
  }

  async function load(): Promise<ShopOrderPage> {
    const first = await fetchBatch(1);
    const orders = [...first.orders];
    for (
      let next = 2;
      next <= Math.ceil(first.total / first.pageSize);
      next++
    ) {
      const batch = await fetchBatch(next);
      orders.push(...batch.orders);
    }
    signal.throwIfAborted();
    // Sheet row order can differ from creation order. Sort before paginating.
    if (stage) orders.sort((a, b) => createdTime(b) - createdTime(a));
    const value = { ...first, orders, loadedAt: Date.now() };
    clientCache.set(key, value);
    if (clientCache.size > 50) {
      const oldest = clientCache.keys().next().value;
      if (oldest !== undefined) clientCache.delete(oldest);
    }
    return value;
  }
  const request = load().finally(() => {
    if (!signal.aborted) pending.delete(key);
  });
  pending.set(key, request);
  return request.then((data) => selectPage(data, page, stage));
}

export function clearShopOrderCache() {
  controller.abort();
  controller = new AbortController();
  pending.clear();
  clientCache.clear();
}
