import type { OrderReceipt } from "./order-receipt";


export type ShopOrder = {
  orderId: string;
  version?: string;
  billUrl?: string;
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
export function readCachedShopOrders(key: string) {
  return clientCache.get(key);
}

const pending = new Map<string, Promise<ShopOrderPage>>();
let controller = new AbortController();

export function loadOrderPage(page: number, query: string, stage: string) {
  const key = shopOrdersCacheKey(page, query, stage);
  const cached = clientCache.get(key);
  if (cached) return Promise.resolve(cached);
  const running = pending.get(key);
  if (running) return running;
  const { signal } = controller;
  const request = fetch("/api/shop/orders", {
    method: "POST",
    body: JSON.stringify({ page, query, stage }),
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    signal,
  }).then(async res => {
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
    const value: ShopOrderPage = { ...json, loadedAt: Date.now() };
    clientCache.set(key, value);
    if (clientCache.size > 50) {
      for (const candidate of clientCache.keys()) {
        if (!candidate.startsWith('[1,"",')) {
          clientCache.delete(candidate);
          break;
        }
      }
    }
    return value;
  }).finally(() => {
    if (!signal.aborted) pending.delete(key);
  });
  pending.set(key, request);
  return request;
}

export function clearShopOrderCache() {
  controller.abort();
  controller = new AbortController();
  pending.clear();
  clientCache.clear();
}
