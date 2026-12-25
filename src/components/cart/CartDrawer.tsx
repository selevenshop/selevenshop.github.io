"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X, Plus, Minus, Trash2, ShoppingBag, Eraser } from "lucide-react";
import { useCart } from "./CartContext";
import { useProducts } from "@/hooks/useProducts";
import { QuantityInput } from "@/components/ui/QuantityInput";
import { Price } from "@/components/ui/Price";

export function CartDrawer() {
  const { products } = useProducts();
  const { items, isOpen, closeCart, updateQuantity, removeItem, totalPrice, totalItems, clearCart } =
    useCart();
  const [clearConfirmationOpen, setClearConfirmationOpen] = useState(false);
  const clearPopoverRef = useRef<HTMLDivElement>(null);

  const confirmClearCart = () => {
    clearCart();
    setClearConfirmationOpen(false);
  };

  useEffect(() => {
    if (!isOpen) setClearConfirmationOpen(false);
  }, [isOpen]);

  useEffect(() => {
    if (!clearConfirmationOpen) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (
        clearPopoverRef.current &&
        !clearPopoverRef.current.contains(event.target as Node)
      ) {
        setClearConfirmationOpen(false);
      }
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [clearConfirmationOpen]);

  return (
    <div
      className={`fixed inset-0 z-[60] flex justify-end transition-opacity duration-300 ${
        isOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
        onClick={closeCart}
      />

      {/* Drawer Panel */}
      <aside
        className={`relative z-10 flex h-full w-full max-w-md flex-col bg-[#fbf9f5] shadow-2xl transition-transform duration-400 ease-[cubic-bezier(0.32,0.72,0,1)] md:m-3 md:h-[calc(100%-1.5rem)] md:rounded-2xl md:overflow-hidden ${
          isOpen ? "translate-x-0" : "translate-x-[110%]"
        }`}
      >
        <header className="flex shrink-0 items-center justify-between border-b border-[#e5e5e3]/50 py-3 pl-6 pr-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <ShoppingBag className="size-5" />
            Giỏ Hàng ({totalItems})
          </h2>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Đóng giỏ hàng"
            className="flex size-9 items-center justify-center rounded-full border border-[#e6e1d8] bg-white text-[#163832] hover:bg-[#f3efe8]"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-6 pb-[84px] pt-4">
          {items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <div className="mb-4 rounded-full bg-[#f5f5f3] p-5">
                <ShoppingBag className="h-8 w-8 text-[#666666]" />
              </div>
              <p className="text-base font-medium text-[#1a1a1a]">Giỏ Hàng Đang Trống</p>
              <p className="mt-1 text-sm text-[#666666]">
                Các sản phẩm được thêm vào giỏ hàng sẽ hiển thị tại đây.
              </p>
              <Link
                href="/chuot/logitech-gaming"
                onClick={closeCart}
                className="mt-6 rounded-full bg-[#1a1a1a] px-6 py-2.5 text-sm font-semibold text-white hover:bg-black/85 transition-colors"
              >
                Bắt Đầu Mua Sắm
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#e5e5e3]">
              {items.map((item) => {
                const colorVariant = products.find(
                  (product) => product.handle === item.handle
                )?.colors.find((color) => color.name === item.color);

                return (
                <li key={`${item.productId}-${item.color}-${item.warranty}`} className="flex gap-4 py-4">
                  <Link
                    href={`/chuot/logitech-gaming/${item.handle}`}
                    onClick={closeCart}
                    className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-white"
                  >
                    <img
                      src={colorVariant?.image || item.image}
                      alt={item.title}
                      className="h-full w-full object-contain p-2.5"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/chuot/logitech-gaming/${item.handle}`}
                          onClick={closeCart}
                          className="text-base font-extrabold text-[#1a1a1a] hover:underline select-text"
                        >
                          {item.title}
                        </Link>
                        <button
                          onClick={() => removeItem(item.productId, item.color, item.warranty)}
                          aria-label="Remove item"
                          className="text-[#666666] hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="h-5 w-5" />
                        </button>
                      </div>
                      <div className="mt-1 flex flex-col gap-0.5 text-xs text-[#666666]">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#1a1a1a]">
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 flex-shrink-0 rounded-full shadow-[inset_0_1px_2px_rgba(0,0,0,0.22)]"
                            style={{
                              backgroundColor: colorVariant?.hex ?? "#d1d5db",
                              backgroundImage: colorVariant?.swatchImage
                                ? `url(${colorVariant.swatchImage})`
                                : undefined,
                              backgroundSize: "cover",
                            }}
                          />
                          {item.color}
                        </span>
                        {item.option && (
                          <span className="font-semibold text-[#1a1a1a]">
                            {item.option}
                          </span>
                        )}
                        <span className="font-semibold text-[#1a1a1a]">
                          Bảo Hành {item.warranty}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-[#e5e5e3] bg-white">
                        <button
                          onClick={() =>
                            updateQuantity(
                              item.productId,
                              item.color,
                              item.warranty,
                              item.quantity - 1
                            )
                          }
                          aria-label="Decrease quantity"
                          className="px-3 py-1.5 text-[#1a1a1a] hover:bg-[#f5f5f3] rounded-l-full"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <QuantityInput
                          value={item.quantity}
                          onChange={(next) =>
                            updateQuantity(
                              item.productId,
                              item.color,
                              item.warranty,
                              next
                            )
                          }
                          className="w-8 bg-transparent text-center text-sm font-medium text-[#1a1a1a] focus:outline-none"
                        />
                        <button
                          onClick={() =>
                            updateQuantity(
                              item.productId,
                              item.color,
                              item.warranty,
                              item.quantity + 1
                            )
                          }
                          aria-label="Increase quantity"
                          className="px-3 py-1.5 text-[#1a1a1a] hover:bg-[#f5f5f3] rounded-r-full"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-base font-bold">
                        <Price value={item.price * item.quantity} />
                      </p>
                    </div>
                  </div>
                </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="absolute inset-x-0 bottom-0 z-20 border-t border-[#e5e5e3]/50 bg-[#fafaf9]/80 px-6 py-3.5 backdrop-blur-md">
            <Link
              href="/checkout"
              onClick={closeCart}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1a1a1a] px-6 py-3 text-base font-semibold text-white hover:bg-black/85 transition-colors"
            >
              <Price value={totalPrice} />
              <span>-</span>
              <span>Thanh Toán</span>
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
