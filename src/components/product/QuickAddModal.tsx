"use client";

import { StoreImage } from "@/components/ui/StoreImage";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { getWarrantyOptions, isWarrantyAvailable, Product } from "@/data/products";
import { Price } from "@/components/ui/Price";
import { useCart } from "@/components/cart/CartContext";

interface QuickAddModalProps {
  product: Product;
  initialColorIdx?: number;
  onClose: () => void;
}

export function QuickAddModal({
  product,
  initialColorIdx = 0,
  onClose,
}: QuickAddModalProps) {
  const { addItem } = useCart();
  const sortedColors = product.colors.filter((color) => !color.disabled);

  const isOptionAvailable = (
    opt: NonNullable<Product["options"]>[number],
    colorName: string
  ) => !opt.availableColors || opt.availableColors.includes(colorName);

  const [colorIdx, setColorIdx] = useState(initialColorIdx);
  const [optionIdx, setOptionIdx] = useState(() => {
    const initColor = sortedColors[initialColorIdx] || sortedColors[0];
    if (!product.options || !initColor) return 0;
    const validIdx = product.options.findIndex((o) =>
      isOptionAvailable(o, initColor.name)
    );
    return validIdx !== -1 ? validIdx : 0;
  });
  const [selectedWarranty, setSelectedWarranty] = useState(
    () => getWarrantyOptions(product)[0]?.label ?? "3 Tháng"
  );

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const activeColor = sortedColors[colorIdx] || sortedColors[0];
  const activeOption = product.options?.[optionIdx];
  const finalPrice = activeOption?.price ?? product.price;
  const warrantyOptions = getWarrantyOptions(product);

  const handleSelectColor = (idx: number) => {
    const nextColor = sortedColors[idx];
    if (!nextColor) return;

    setColorIdx(idx);
    let nextOptionIdx = optionIdx;
    if (product.options && nextColor) {
      const currentOpt = product.options[optionIdx];
      if (currentOpt && !isOptionAvailable(currentOpt, nextColor.name)) {
        const firstValidIdx = product.options.findIndex((o) =>
          isOptionAvailable(o, nextColor.name)
        );
        if (firstValidIdx !== -1) {
          nextOptionIdx = firstValidIdx;
          setOptionIdx(firstValidIdx);
        }
      }
    }

    const nextOptionLabel = product.options?.[nextOptionIdx]?.label;
    if (
      !warrantyOptions.some(
        (warranty) =>
          warranty.label === selectedWarranty &&
          isWarrantyAvailable(warranty, nextColor.name, nextOptionLabel)
      )
    ) {
      setSelectedWarranty(
        warrantyOptions.find((warranty) =>
          isWarrantyAvailable(warranty, nextColor.name, nextOptionLabel)
        )?.label ?? "3 Tháng"
      );
    }
  };

  const handleSelectOption = (idx: number) => {
    const option = product.options?.[idx];
    if (!option || !isOptionAvailable(option, activeColor.name)) return;

    setOptionIdx(idx);
    if (
      !warrantyOptions.some(
        (warranty) =>
          warranty.label === selectedWarranty &&
          isWarrantyAvailable(warranty, activeColor.name, option.label)
      )
    ) {
      setSelectedWarranty(
        warrantyOptions.find((warranty) =>
          isWarrantyAvailable(warranty, activeColor.name, option.label)
        )?.label ?? "3 Tháng"
      );
    }
  };

  const handleConfirmAdd = () => {
    addItem({
      productId: activeOption ? `${product.id}-${activeOption.label}` : product.id,
      handle: product.handle,
      title: product.title,
      model: product.model,
      color: activeColor.name,
      option: activeOption?.label,
      warranty: selectedWarranty,
      price: finalPrice,
      currency: product.currency,
      image: activeColor.image,
    });
    onClose();
  };

  const modalContent = (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 lg:justify-end lg:p-6">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div className="relative z-10 w-full max-w-[575px] rounded-3xl bg-white/90 p-5 text-[#163832] shadow-2xl backdrop-blur-md animate-fade-up lg:max-w-sm">
        {/* Modal Header */}
        <div className="mb-4 flex items-center justify-between">
          <span className="text-base font-bold text-[#163832]">
            Tuỳ Chỉnh Sản Phẩm
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-full bg-black/5 p-1.5 text-[#526b66] transition-colors hover:bg-black/15 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Product Header */}
        <div className="flex items-center gap-3.5">
          <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-2xl bg-white p-1.5">
            <StoreImage
              src={activeColor.image}
              alt={product.title}
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <h3 className="flex flex-wrap items-center gap-1.5 text-base font-black text-[#163832]">
              {product.custom?.toLowerCase().includes("mod-slient") ||
              product.title.includes("Mod Slient") ? (
                <>
                  <span>{product.title.replace(" Mod Slient", "")}</span>
                  <span className="rounded-full bg-[#163832] px-2.5 py-0.5 text-xs font-bold text-white">
                    Mod Slient
                  </span>
                </>
              ) : (
                <span>{product.title}</span>
              )}
            </h3>
            <p className="mt-0.5 text-sm font-semibold text-[#163832]">
              <Price value={finalPrice} />
            </p>
          </div>
        </div>

        {/* Color Selector */}
        <div className="mt-4 border-t border-[#e6e1d8] pt-4 text-left">
          <p className="text-xs font-semibold text-[#526b66]">
            Màu Sắc : <span className="text-[#163832]">{activeColor.name}</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-start gap-3.5 py-1 pl-1.5">
            {sortedColors.map((color, idx) => (
              <button
                key={color.name}
                type="button"
                disabled={color.disabled}
                onClick={() => !color.disabled && handleSelectColor(idx)}
                title={color.disabled ? `${color.name} (Hết hàng)` : color.name}
                className={`h-6 w-6 rounded-full shadow-[inset_0_2px_4px_rgba(0,0,0,0.22)] transition-transform ${
                  color.disabled
                    ? "opacity-40 cursor-not-allowed"
                    : idx === colorIdx
                    ? "scale-110 ring-2 ring-[#163832] ring-offset-2 cursor-pointer"
                    : "hover:scale-105 cursor-pointer"
                }`}
                style={{ backgroundColor: color.hex }}
              />
            ))}
          </div>
        </div>

        {/* Option Selector */}
        {product.options && product.options.length > 0 && (
          <div className="mt-4 text-left">
            <p className="text-xs font-semibold text-[#526b66]">Phân Loại</p>
            <div className="mt-2 flex flex-wrap items-center justify-start gap-2">
              {product.options.map((opt, idx) => {
                const available = isOptionAvailable(opt, activeColor.name);
                return (
                  <button
                    key={opt.label}
                    type="button"
                    disabled={!available}
                    onClick={() => available && handleSelectOption(idx)}
                    className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors duration-500 ${
                      !available
                        ? "border-[#e5e5e3] bg-transparent text-[#999999] line-through cursor-not-allowed"
                        : idx === optionIdx
                        ? "border-[#163832] bg-[#163832] text-white cursor-pointer"
                        : "border-[#e5e5e3] bg-white text-[#163832] hover:border-[#4ba89b] hover:bg-[#4ba89b] hover:text-white cursor-pointer"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            {activeOption?.desc && (
              <p className="mt-2 text-xs italic text-[#526b66]">
                *{" "}
                {activeColor?.name?.toLowerCase() === "trắng" &&
                activeOption.desc === "Ngoại hình tạm, có vết xước hoặc bóng nhẹ"
                  ? "Ngoại hình tạm, có vết xước hoặc ố nhẹ"
                  : activeOption.desc}
              </p>
            )}
          </div>
        )}

        <div className="mt-4 text-left">
          <p className="text-xs font-semibold text-[#526b66]">Bảo Hành</p>
          <div className="mt-2 flex flex-wrap items-center justify-start gap-2">
            {warrantyOptions.map((warranty) => {
              const available = isWarrantyAvailable(
                warranty,
                activeColor.name,
                activeOption?.label
              );
              return (
                <button
                  key={warranty.label}
                  type="button"
                  disabled={!available}
                  onClick={() => available && setSelectedWarranty(warranty.label)}
                  className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors duration-500 ${
                    !available
                      ? "border-[#e5e5e3] bg-transparent text-[#999999] line-through cursor-not-allowed"
                      : warranty.label === selectedWarranty
                      ? "border-[#163832] bg-[#163832] text-white cursor-pointer"
                      : "border-[#e5e5e3] bg-white text-[#163832] hover:border-[#4ba89b] hover:bg-[#4ba89b] hover:text-white cursor-pointer"
                  }`}
                >
                  {warranty.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Confirm Button */}
        <div className="mt-5 border-t border-[#e6e1d8] pt-4">
          <button
            type="button"
            onClick={handleConfirmAdd}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#4ba89b] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#3b8d82] cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
            >
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
              <path d="M3 6h18" />
              <path d="M12 11v6" />
              <path d="M9 14h6" />
            </svg>
            <span>Thêm Giỏ Hàng</span>
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(modalContent, document.body);
}
