export function formatPrice(price: number): string {
  return `${price.toLocaleString("de-DE")}đ`;
}

export interface ColorVariant {
  name: string;
  hex: string;
  swatchImage?: string;
  image: string;
  gallery?: string[];
  disabled?: boolean;
}

export interface ProductOption {
  label: string;
  price?: number;
  availableColors?: string[];
  desc?: string;
}

export interface WarrantyOption {
  label: string;
  availableColors?: string[];
  availableOptions?: string[];
}

export interface Product {
  id: string;
  handle: string;
  title: string;
  model: string;
  collectionHandle: string;
  price: number;
  currency: string;
  badge?: string;
  custom?: string;
  warranty?: string;
  connection?: "wired" | "wireless";
  mod?: string;
  description: string;
  features: string[];
  gallery?: string[];
  options?: ProductOption[];
  warrantyOptions?: WarrantyOption[];
  colors: ColorVariant[];
  status?: string;
}

export function getWarrantyOptions(product: Product): WarrantyOption[] {
  if (product.warranty) {
    const raw = product.warranty.trim();
    if (raw.startsWith("[")) {
      try {
        const parsed = JSON.parse(raw) as WarrantyOption[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        // Fallback to comma-separated parsing
      }
    }
    const items = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((label) => ({ label }));
    if (items.length > 0) return items;
  }
  return product.warrantyOptions ?? [{ label: "3 Tháng" }];
}

export function isWarrantyAvailable(
  option: WarrantyOption,
  colorName: string,
  productOptionLabel?: string
): boolean {
  const colorAvailable =
    !option.availableColors || option.availableColors.includes(colorName);
  const productOptionAvailable =
    !option.availableOptions ||
    (productOptionLabel !== undefined &&
      option.availableOptions.includes(productOptionLabel));
  return colorAvailable && productOptionAvailable;
}

export function getLowestProductPrice(product: Product): number {
  const optionPrices = product.options?.map((option) => option.price ?? product.price);
  return optionPrices?.length ? Math.min(...optionPrices) : product.price;
}

export function sortProductsByLowestPrice(products: Product[]): Product[] {
  return products
    .map((product, index) => ({ product, index }))
    .sort(
      (a, b) =>
        getLowestProductPrice(a.product) - getLowestProductPrice(b.product) ||
        a.index - b.index
    )
    .map(({ product }) => product);
}

export const PRODUCTS: Product[] = [];
