import { getWarrantyOptions, isWarrantyAvailable, type Product } from "@/data/products";

export function inquiryDefaults(product: Product, colorIndex = 0) {
  const colors = product.colors.filter(c => !c.disabled);
  const color = colors[colorIndex] ?? colors[0] ?? product.colors[0];
  const found = product.options?.findIndex(o => !o.availableColors || o.availableColors.includes(color.name)) ?? -1;
  const optionIndex = Math.max(0, found);
  const option = product.options?.[optionIndex];
  const warranties = getWarrantyOptions(product);
  const warranty = warranties.find(w => isWarrantyAvailable(w, color.name, option?.label))?.label ?? "";
  return { colorIndex, optionIndex, warranty };
}

export function inquiryText(product: Product, colorIndex: number, optionIndex: number, warranty: string) {
  const colors = product.colors.filter(c => !c.disabled);
  const color = colors[colorIndex] ?? colors[0] ?? product.colors[0];
  const option = product.options?.[optionIndex];
  return [
    "Tư Vấn Sản Phẩm :",
    `${product.title} - ${color.name}`,
    [option?.label, `${(option?.price ?? product.price).toLocaleString("vi-VN")}đ`].filter(Boolean).join(", "),
    warranty && `Bảo Hành ${warranty}`,
  ].filter(Boolean).join("\n");
}

export async function copyInquiry(message: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(message);
      return true;
    }
  } catch {}
  const field = document.createElement("textarea");
  field.value = message;
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  let copied = false;
  try { copied = document.execCommand("copy"); } catch {}
  field.remove();
  return copied;
}
