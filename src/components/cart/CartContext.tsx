"use client";

import React, { createContext, useContext, useEffect, useState } from "react";


export interface CartItem {
  productId: string;
  handle: string;
  title: string;
  model: string;
  color: string;
  option?: string;
  warranty: string;
  price: number;
  currency: string;
  image: string;
  quantity: number;
}

interface CartContextValue {
  hydrated: boolean;
  items: CartItem[];
  isOpen: boolean;
  totalItems: number;
  totalPrice: number;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number, openDrawer?: boolean) => void;
  removeItem: (productId: string, color: string, warranty: string) => void;
  updateQuantity: (
    productId: string,
    color: string,
    warranty: string,
    quantity: number
  ) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

const STORAGE_KEY = "seleven_cart_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const syncedItems = React.useRef<CartItem[] | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
        if (Array.isArray(saved) && saved.length) {
          setItems(saved.map(item => ({ ...item, warranty: item.warranty || "3 Tháng" })));
        }
      } catch {
        // Storage may be disabled.
      }
      setHydrated(true);
    });

    const syncCart = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      try {
        if (event.storageArea !== localStorage) return;
        const updated = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
        if (!Array.isArray(updated)) return;
        syncedItems.current = updated;
        setItems(updated);
      } catch {
        // Keep the current cart if storage is unavailable.
      }
    };
    window.addEventListener("storage", syncCart);
    return () => { active = false; window.removeEventListener("storage", syncCart); };
  }, []);

  useEffect(() => {
    if (!hydrated || items === syncedItems.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items, hydrated]);

  const openCart = () => setIsOpen(true);
  const closeCart = () => setIsOpen(false);

  const addItem = (newItem: Omit<CartItem, "quantity">, quantity = 1, openDrawer = true) => {
    setItems((prev) => {
      const idx = prev.findIndex(
        (i) =>
          i.productId === newItem.productId &&
          i.color === newItem.color &&
          i.warranty === newItem.warranty
      );
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: updated[idx].quantity + quantity,
        };
        return updated;
      }
      return [...prev, { ...newItem, quantity }];
    });
    if (openDrawer) {
      setIsOpen(true);
    }
  };

  const removeItem = (productId: string, color: string, warranty: string) => {
    setItems((prev) =>
      prev.filter(
        (i) =>
          !(
            i.productId === productId &&
            i.color === color &&
            i.warranty === warranty
          )
      )
    );
  };

  const updateQuantity = (
    productId: string,
    color: string,
    warranty: string,
    quantity: number
  ) => {
    if (quantity <= 0) {
      removeItem(productId, color, warranty);
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId && i.color === color && i.warranty === warranty
          ? { ...i, quantity }
          : i
      )
    );
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        hydrated,
        items,
        isOpen,
        totalItems,
        totalPrice,
        openCart,
        closeCart,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
