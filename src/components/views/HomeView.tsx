import { ProductCatalog } from "@/components/home/ProductCatalog";

export function HomeView({
  category = "chuot",
  activeTab = "logitech-gaming",
}: {
  category?: string;
  activeTab?: string;
}) {
  return <ProductCatalog category={category} activeTab={activeTab} />;
}
