import { SanPhamView } from "@/components/shop/SanPhamView";

export default async function SanPhamCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  return <SanPhamView initialCategorySlug={category} />;
}
