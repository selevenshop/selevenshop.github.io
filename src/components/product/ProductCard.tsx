"use client";

import { StoreImage, catalogImage } from "@/components/ui/StoreImage";
import React, { useState } from "react";
import Link from "next/link";
import { Product } from "@/data/products";
import { Price } from "@/components/ui/Price";
import { QuickAddModal } from "@/components/product/QuickAddModal";

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

export function ProductCard({ product, priority }: ProductCardProps) {
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const availableColors = product.colors.filter((c) => !c.disabled);
  const sortedColors = availableColors;
  const activeColor = availableColors[selectedColorIdx] || product.colors[0];

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickAddOpen(true);
  };

  return (
    <div className="group flex flex-col select-none">
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-white">
        <Link
          href={`/chuot/${product.collectionHandle}/${product.handle}`}
          className="block h-full w-full p-5 sm:p-9"
        >
          {!imgLoaded && (
            <div className="pointer-events-none absolute inset-0 rounded-2xl bg-[#f3efe8] animate-pulse" />
          )}
          <StoreImage loading={priority ? "eager" : "lazy"}
            src={activeColor?.image || "/images/placeholder.svg"}
            alt={`${product.title} - ${activeColor?.name ?? ""}`}
            draggable={false}
            onLoad={() => setImgLoaded(true)}
            className={`pointer-events-none h-full w-full object-contain transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105 ${
              imgLoaded ? "opacity-100" : "opacity-0"
            }`}
          />
        </Link>

        {product.badge && (
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {product.badge
              .split(",")
              .map((b) => b.trim())
              .filter(Boolean)
              .map((b) => {
                const labelMap: Record<string, string> = {
                  old: "Cũ",
                  new: "Mới",
                  "old-new": "Cũ & Mới",
                };
                const label = labelMap[b.toLowerCase()] ?? b;
                return (
                  <span
                    key={b}
                    className="rounded-full bg-[#f7c644] px-2 py-0.5 text-[10px] font-bold text-[#163832] sm:px-2.5 sm:py-1 sm:text-xs"
                  >
                    {label}
                  </span>
                );
              })}
          </div>
        )}

        <button
          onClick={handleQuickAdd}
            aria-label="Thêm Giỏ Hàng"
            title="Thêm Giỏ Hàng"
            className="absolute bottom-2 right-2 flex h-8 w-8 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#4ba89b] p-0 text-xs font-bold text-white transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-[#3b8d82] md:bottom-3 md:right-3 md:h-9 md:w-9 lg:h-auto lg:w-auto lg:translate-y-3 lg:px-4 lg:py-3 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5"
            >
              {/* Exact Lucide ShoppingBag outline */}
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
              <path d="M3 6h18" />
              {/* Plus sign inside the bag */}
              <path d="M12 11v6" />
              <path d="M9 14h6" />
            </svg>
            <span className="hidden lg:inline">Thêm Giỏ Hàng</span>
        </button>

        {/* Minimalist playful specs stacked at bottom-left of image */}
        <div className="pointer-events-none absolute left-3 top-10 flex flex-col items-start gap-1.5 text-xs font-semibold text-[#526b66] sm:top-12">
          {(product.connection || "").toLowerCase().includes("bluetooth") && (
            <span className="inline-flex w-5 items-center justify-center" title="Bluetooth">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 text-[#163832]"
              >
                <path d="m7 7 10 10-5 5V2l5 5L7 17" />
              </svg>
            </span>
          )}
          {(product.connection || "wired").toLowerCase().includes("wireless") && (
            <span
              className={`inline-flex items-center justify-center ${
                product.custom?.toLowerCase().includes("usb-bolt")
                  ? "rounded-md bg-[#d3e84c] p-0.5 text-[#163832]"
                  : "gap-1.5 text-[#163832]"
              }`}
              title={
                product.custom?.toLowerCase().includes("usb-bolt")
                  ? "Wireless (Logi Bolt)"
                  : "Wireless"
              }
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={
                  product.custom?.toLowerCase().includes("usb-bolt")
                    ? "h-4 w-4"
                    : "h-5 w-5"
                }
              >
                {/* Cute minimalist wireless receiver */}
                <rect x="8" y="4" width="8" height="5" rx="1" />
                <path d="M10.5 6.5h.01M13.5 6.5h.01" />
                <rect x="6.5" y="9" width="11" height="10" rx="3" />
                <g transform="translate(5.27 7.8) scale(0.62)" fill="currentColor" stroke="none">
                  <path transform="translate(2.39 0) scale(0.78 1)" d="M4.44186 10.1976C5.06662 10.812 5.87196 10.7416 6.58394 10.1646C7.74512 9.24843 9.29068 8.63363 10.8671 8.64609C12.4435 8.63363 13.9912 9.25878 15.1523 10.175C15.8603 10.7459 16.6988 10.7807 17.3027 10.179C17.9025 9.5688 18.0001 8.64518 17.365 8.06816C15.8054 6.67464 13.4543 5.69465 10.8671 5.69465C8.27159 5.69465 5.91838 6.67464 4.37132 8.06816C3.81902 8.57272 3.70958 9.45494 4.44186 10.1976Z" />
                  <path transform="translate(2.17 0.77) scale(0.8) translate(0 -0.2)" d="M9.80489 15.5065C10.4915 16.1558 11.2158 16.1558 11.9086 15.5065L13.2157 14.2596C13.9129 13.5874 14.0561 12.7469 13.2655 12.1701C12.6135 11.7133 11.7786 11.4018 10.8671 11.4018C9.93482 11.4018 9.10818 11.7133 8.46654 12.1805C7.67809 12.7469 7.83164 13.5977 8.52674 14.2596Z" />
                </g>
              </svg>
            </span>
          )}
          {((product.connection || "wired").toLowerCase().includes("wired") ||
            (!(product.connection || "").toLowerCase().includes("wireless") &&
              !(product.connection || "").toLowerCase().includes("bluetooth"))) && (
            <span className="inline-flex items-center gap-1.5" title="Wired">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5 text-[#163832]"
              >
                <path d="M9 3h6v4H9z" />
                <path d="M7.5 7h9v4a4.5 4.5 0 0 1-9 0V7z" />
                <path d="M12 15.5V19c0 1.5-2 2-2 3.5" />
              </svg>
            </span>
          )}
          {(product.custom?.toLowerCase().includes("mod-slient") ||
            product.title.includes("Mod Slient")) && (
            <span className="inline-flex w-5 items-center justify-center" title="Mod Slient">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.25"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 text-[#163832]"
              >
                {/* Cute minimalist silent micro-switch with X */}
                <rect x="4" y="4" width="16" height="14" rx="2.5" />
                <path d="M8 18v2.5M12 18v2.5M16 18v2.5" />
                <path d="M9.5 8.5l5 5M14.5 8.5l-5 5" />
              </svg>
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-0.5">
        <Link
          href={`/chuot/${product.collectionHandle}/${product.handle}`}
          className="flex flex-wrap items-center gap-1.5 text-[13px] font-black text-[#163832] hover:text-[#4ba89b] transition-colors select-text sm:text-base"
        >
          {product.custom?.toLowerCase().includes("mod-slient") ||
          product.title.includes("Mod Slient") ? (
            <>
              <span>{product.title.replace(" Mod Slient", "")}</span>
              <span className="rounded-full bg-[#163832] px-2 py-0.5 text-[10px] font-bold text-white">
                Mod Slient
              </span>
            </>
          ) : (
            <span>{product.title}</span>
          )}
        </Link>
        <p className="text-xs font-semibold text-[#163832] sm:text-sm">
          {(() => {
            const prices = product.options
              ?.map((o) => o.price ?? product.price)
              .filter((v, i, a) => a.indexOf(v) === i);
            if (prices && prices.length > 1) {
              const min = Math.min(...prices);
              const max = Math.max(...prices);
              return (
                <>
                  <Price value={min} /> - <Price value={max} />
                </>
              );
            }
            return <Price value={product.price} />;
          })()}
        </p>

        {/* Color Swatches */}
        <div className="mt-2.5 flex flex-wrap items-center gap-3">
          {sortedColors.slice(0, 5).map((color, idx) => (
            <button
              key={color.name}
              onClick={() => setSelectedColorIdx(idx)}
              title={color.name}
              aria-label={`Select color ${color.name}`}
              className={`h-[18px] w-[18px] rounded-full shadow-[inset_0_2px_4px_rgba(0,0,0,0.22)] transition-transform cursor-pointer ${
                idx === selectedColorIdx
                  ? "scale-110 ring-2 ring-[#163832] ring-offset-2"
                  : "hover:scale-105"
              }`}
              style={{
                backgroundColor: color.hex,
                backgroundImage: color.swatchImage
                  ? `url(${catalogImage(color.swatchImage)})`
                  : undefined,
                backgroundSize: "cover",
              }}
            />
          ))}
          {sortedColors.length > 5 && (
            <span className="text-[11px] text-[#526b66]">
              +{sortedColors.length - 5}
            </span>
          )}
        </div>
      </div>

      {quickAddOpen && (
        <QuickAddModal
          product={product}
          initialColorIdx={selectedColorIdx}
          onClose={() => setQuickAddOpen(false)}
        />
      )}
    </div>
  );
}
