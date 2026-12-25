"use client";

import { useEffect, useState } from "react";
import { PRODUCTS, type Product } from "@/data/products";

let cachedProducts: Product[] | null = null;
let cachedAllProducts: Product[] | null = null;

export function useProducts(options?: { includeHidden?: boolean }): {
  products: Product[];
  isFetching: boolean;
} {
  const includeHidden = !!options?.includeHidden;
  const cached = includeHidden ? cachedAllProducts : cachedProducts;

  const [products, setProducts] = useState<Product[]>(
    () => cached ?? PRODUCTS
  );
  const [isFetching, setIsFetching] = useState(() => cached === null);

  useEffect(() => {
    let cancelled = false;
    const url = includeHidden
      ? "/api/products?includeHidden=1"
      : "/api/products";
    let inFlight = false;

    const refreshProducts = async (showLoading = false) => {
      if (inFlight) return;
      inFlight = true;
      if (showLoading) setIsFetching(true);

      try {
        const res = await fetch(url, { cache: "no-store" });
        const data: Product[] | null = res.ok ? await res.json() : null;
        if (!cancelled && Array.isArray(data) && data.length > 0) {
          if (includeHidden) {
            cachedAllProducts = data;
          } else {
            cachedProducts = data;
          }
          setProducts(data);
        }
      } catch {
        // Giữ nguyên dữ liệu hiện tại nếu lỗi mạng.
      } finally {
        inFlight = false;
        if (!cancelled && showLoading) setIsFetching(false);
      }
    };

    const initialCached = includeHidden ? cachedAllProducts : cachedProducts;
    void refreshProducts(initialCached === null);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") void refreshProducts();
    };
    const handleProductsUpdated = () => void refreshProducts();
    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("seleven-products")
        : null;
    if (channel) channel.onmessage = handleProductsUpdated;

    window.addEventListener("focus", handleProductsUpdated);
    window.addEventListener("seleven:products-updated", handleProductsUpdated);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    const refreshTimer = window.setInterval(() => void refreshProducts(), 30000);

    return () => {
      cancelled = true;
      window.clearInterval(refreshTimer);
      window.removeEventListener("focus", handleProductsUpdated);
      window.removeEventListener("seleven:products-updated", handleProductsUpdated);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      channel?.close();
    };
  }, [includeHidden]);

  return { products, isFetching };
}
