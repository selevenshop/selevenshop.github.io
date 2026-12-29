"use client";

import { useSyncExternalStore } from "react";
import { PRODUCTS, type Product } from "@/data/products";

const initial = { products: PRODUCTS, isFetching: true };
const serverSnapshot = () => initial;

function catalogStore(includeHidden: boolean) {
  const listeners = new Set<() => void>();
  const url = includeHidden ? "/api/products?includeHidden=1" : "/api/products";
  let state = initial;
  let loadedAt = 0;
  let running = false;
  let dirty = false;
  let retained = false;
  function resetIfUnused() {
    if (includeHidden && !retained && !listeners.size) {
      state = initial;
      loadedAt = 0;
    }
  }
  function retain() {
    retained = true;
    return () => {
      retained = false;
      resetIfUnused();
    };
  }
  let stop: (() => void) | undefined;

  async function refresh() {
    if (!listeners.size || (!includeHidden && document.hidden) || running) return;
    if (!dirty && loadedAt && (includeHidden || Date.now() - loadedAt < 30000)) return;
    running = true;
    dirty = false;
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error("Catalog unavailable");
      const products: Product[] = await res.json();
      if (!Array.isArray(products)) throw new Error("Invalid catalog");
      loadedAt = Date.now();
      state = { products, isFetching: false };
      return true;
    } catch {
      if (state.isFetching) state = { ...state, isFetching: false };
    } finally {
      running = false;
      resetIfUnused();
      listeners.forEach((notify) => notify());
      if (dirty) void refresh();
    }
  }
  function invalidate() {
    dirty = true;
    void refresh();
  }
  function subscribe(notify: () => void) {
    listeners.add(notify);
    if (listeners.size === 1) {
      const channel =
        includeHidden || typeof BroadcastChannel === "undefined"
          ? null
          : new BroadcastChannel("seleven-products");
      if (channel) channel.onmessage = invalidate;
      if (!includeHidden) {
        document.addEventListener("visibilitychange", refresh);
        window.addEventListener("focus", refresh);
      }
      window.addEventListener("seleven:products-updated", invalidate);
      const timer = includeHidden ? undefined : window.setInterval(refresh, 60000);
      void refresh();
      stop = () => {
        window.clearInterval(timer);
        channel?.close();
        document.removeEventListener("visibilitychange", refresh);
        window.removeEventListener("focus", refresh);
        window.removeEventListener("seleven:products-updated", invalidate);
        resetIfUnused();
      };
    }
    return () => {
      listeners.delete(notify);
      if (!listeners.size) stop?.();
    };
  }
  async function sync() {
    if (running || document.hidden) return false;
    dirty = true;
    return refresh();
  }
  return { subscribe, snapshot: () => state, retain, sync };
}
const catalog = catalogStore(false);
const inventory = catalogStore(true);
export const syncInventory = inventory.sync;
export const retainShopInventory = inventory.retain;
export function useProducts(options?: { includeHidden?: boolean }) {
  const store = options?.includeHidden ? inventory : catalog;
  return useSyncExternalStore(store.subscribe, store.snapshot, serverSnapshot);
}
