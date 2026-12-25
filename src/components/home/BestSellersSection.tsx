"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { sortProductsByLowestPrice } from "@/data/products";
import { useProducts } from "@/hooks/useProducts";
import { BlurReplace } from "@/components/ui/BlurReplace";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductCardSkeleton } from "@/components/product/ProductCardSkeleton";

const BRAND_TABS = [
  { id: "logitech-gaming", label: "Logitech Gaming" },
  { id: "logitech-van-phong", label: "Logitech Văn Phòng" },
  { id: "razer-gaming", label: "Razer Gaming" },
];
const LOGITECH_TABS = BRAND_TABS.slice(0, 2);
const WEBCAM_TABS = [
  { id: "logitech-business", label: "Logitech Business" },
  { id: "logitech-conference", label: "Logitech Conference" },
];
const SPEAKER_TABS = [{ id: "logitech", label: "Logitech" }];

const visitedTabs = new Set<string>();

export function BestSellersSection({
  category = "chuot",
  activeTab = "logitech-gaming",
}: {
  category?: string;
  activeTab?: string;
}) {
  const tabs =
    category === "dau-thu"
      ? LOGITECH_TABS
      : category === "speaker"
      ? SPEAKER_TABS
      : category === "webcam"
      ? WEBCAM_TABS
      : category === "ban-phim" || category === "headphones"
      ? LOGITECH_TABS
      : BRAND_TABS;
  const { products, isFetching } = useProducts();
  const tabRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [minDelayDone, setMinDelayDone] = useState(() =>
    visitedTabs.has(activeTab)
  );

  useEffect(() => {
    const idx = tabs.findIndex((t) => t.id === activeTab);
    if (idx >= 0) {
      tabRefs.current[idx]?.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [activeTab, tabs]);

  useEffect(() => {
    if (visitedTabs.has(activeTab)) {
      setMinDelayDone(true);
      return;
    }
    setMinDelayDone(false);
    filteredProducts.forEach((p) => {
      const src = p.colors?.[0]?.image;
      if (src) {
        const img = new window.Image();
        img.src = src;
      }
    });
    const timer = setTimeout(() => {
      visitedTabs.add(activeTab);
      setMinDelayDone(true);
    }, 500);
    return () => clearTimeout(timer);
  }, [activeTab]);

  const isLoading = isFetching || !minDelayDone;
  const filteredProducts = sortProductsByLowestPrice(
    category === "chuot"
      ? products.filter((p) => p.collectionHandle === activeTab)
      : []
  );

  return (
    <section className="mx-auto max-w-[1400px] px-4 pt-6 pb-10 md:px-8 md:pt-7 md:pb-14">
      <div className="mb-6 flex flex-col items-start gap-4">
        {/* Category Filter Tabs */}
        <div className="no-scrollbar -mx-4 flex w-[calc(100%+2rem)] flex-nowrap gap-2.5 overflow-x-auto px-4 md:-mx-8 md:w-[calc(100%+4rem)] md:px-8 sm:mx-0 sm:w-auto sm:px-0">
          {tabs.map((tab, idx) => (
            <Link
              key={tab.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              href={`/${category}/${tab.id}`}
              className={`flex w-fit flex-shrink-0 items-center justify-center whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition-colors duration-500 sm:px-5 sm:py-2 sm:text-sm ${
                activeTab === tab.id
                  ? "bg-[#163832] text-white"
                  : "bg-white text-[#163832] hover:bg-[#4ba89b] hover:text-white"
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid w-full grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-6 sm:gap-y-9 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {isLoading ? (
          Array.from({ length: filteredProducts.length || 5 }).map((_, idx) => (
            <BlurReplace
              key={`slot-${idx}`}
              replaceKey={`skeleton-${activeTab}-${idx}`}
              as="div"
              duration={550}
              blur={10}
              className="w-full"
            >
              <ProductCardSkeleton />
            </BlurReplace>
          ))
        ) : filteredProducts.length > 0 ? (
          filteredProducts.map((product, idx) => (
            <BlurReplace
              key={`slot-${idx}`}
              replaceKey={product.id}
              as="div"
              animateOnMount
              duration={550}
              blur={10}
              className="w-full"
            >
              <ProductCard key={product.id} product={product} />
            </BlurReplace>
          ))
        ) : (
          <p className="col-span-full py-16 text-center text-sm text-[#526b66]">
            Chưa có sản phẩm trong danh mục này.
          </p>
        )}
      </div>
    </section>
  );
}
