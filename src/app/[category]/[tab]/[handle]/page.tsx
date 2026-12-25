import React from "react";
import { notFound } from "next/navigation";
import { getProductsFromSheet } from "@/lib/googleSheets";
import { ProductDetailView } from "@/components/product/ProductDetailView";

export default async function CategoryProductDetailPage({
  params,
}: {
  params: Promise<{ category: string; tab: string; handle: string }>;
}) {
  const { handle } = await params;
  const products = await getProductsFromSheet();
  const product = products.find((p) => p.handle === handle);

  if (!product) {
    notFound();
  }

  return <ProductDetailView product={product} />;
}
