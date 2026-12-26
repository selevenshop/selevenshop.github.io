import type { OrderReceipt } from "./order-receipt";

export const SHOP_ORDERS_REFRESH_MS = 30 * 60 * 1000;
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
export function isFreshShopOrderPage(
  value: ShopOrderPage | undefined,
  now = Date.now(),
): value is ShopOrderPage {
  return (
    !!value &&
    value.loadedAt <= now &&
    now - value.loadedAt < SHOP_ORDERS_REFRESH_MS
  );
}

// Browser memory only: never write customer data to localStorage/sessionStorage.
const clientCache = new Map<string, ShopOrderPage>();
export function readCachedShopOrders(key: string) {
  return clientCache.get(key);
}
export function rememberCachedShopOrders(key: string, value: ShopOrderPage) {
  clientCache.set(key, value);
  if (clientCache.size > 50)
    clientCache.delete(clientCache.keys().next().value!);
}
export function clearShopOrderCache() {
  clientCache.clear();
}
