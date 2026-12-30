import type { Product } from "@/data/products";

export function matchesCategory(
  product: Product,
  handle: string,
  title: string,
) {
  const model = (product.model || "").toLowerCase();
  const col = (product.collectionHandle || "").toLowerCase();
  const targetTitle = title.toLowerCase().trim();
  if (model.includes(targetTitle) || col.includes(targetTitle)) return true;
  if (handle === "mouse") {
    return (
      !col.includes("ban-phim") &&
      !col.includes("headphones") &&
      !col.includes("webcam") &&
      !col.includes("speaker") &&
      !col.includes("dau-thu")
    );
  }
  if (handle === "keyboard")
    return col.includes("ban-phim") || col.includes("keyboard");
  if (handle === "headphones")
    return col.includes("headphones") || col.includes("tai-nghe");
  if (handle === "webcam") return col.includes("webcam");
  if (handle === "speaker")
    return col.includes("speaker") || col.includes("loa");
  if (handle === "receiver")
    return col.includes("dau-thu") || col.includes("receiver");
  return false;
}
