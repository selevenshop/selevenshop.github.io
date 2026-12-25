import React from "react";
import Link from "next/link";
import { sortProductsByLowestPrice } from "@/data/products";
import { useProducts } from "@/hooks/useProducts";
import { GEAR_CATE } from "@/data/collections";
import { ProductCard } from "@/components/product/ProductCard";

interface CollectionViewProps {
  handle: string;
}

export function CollectionView({ handle }: CollectionViewProps) {
  const isAll = handle === "bestseller" || handle === "iphone";
  const collectionInfo = GEAR_CATE.find((c) => c.handle === handle);

  const { products: allProducts } = useProducts();
  const filteredProducts = sortProductsByLowestPrice(
    isAll ? allProducts : allProducts.filter((p) => p.collectionHandle === handle)
  );

  const title = collectionInfo
    ? collectionInfo.title
    : handle === "bestseller"
    ? "Best Sellers"
    : handle === "iphone"
    ? "iPhone Cases"
    : "All Products";

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 md:px-8 md:py-14">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#666666]">
            tineeOWL Collection
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1a1a1a] md:text-3xl">
            {title}
          </h1>
        </div>

        {/* Quick filter pills */}
        <div className="flex flex-wrap gap-2">
          <Link
            href="/chuot/logitech-gaming"
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              isAll
                ? "bg-[#1a1a1a] text-white"
                : "bg-[#f5f5f3] text-[#1a1a1a] hover:bg-[#eae6df]"
            }`}
          >
            All Models
          </Link>
          {GEAR_CATE.map((col) => (
            <Link
              key={col.handle}
              href={col.href}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                handle === col.handle
                  ? "bg-[#1a1a1a] text-white"
                  : "bg-[#f5f5f3] text-[#1a1a1a] hover:bg-[#eae6df]"
              }`}
            >
              {col.title}
            </Link>
          ))}
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="rounded-2xl bg-[#f5f5f3] p-12 text-center">
          <p className="text-base font-medium text-[#1a1a1a]">
            No products found in this collection.
          </p>
          <Link
            href="/chuot/logitech-gaming"
            className="mt-4 inline-block rounded-full bg-[#1a1a1a] px-6 py-2.5 text-sm font-semibold text-white"
          >
            View All Cases
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-6 sm:gap-y-9 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
