import { SanPhamView } from "@/components/shop/SanPhamView";

export default async function SanPhamCategoryBrandPage({
  params,
}: {
  params: Promise<{ category: string; brand: string }>;
}) {
  const { category, brand } = await params;
  return (
    <SanPhamView initialCategorySlug={category} initialBrandSlug={brand} />
  );
}
