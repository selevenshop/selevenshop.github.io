export interface BrandOption {
  label: string;
  slug: string;
}

// Add supported product brands here so they are available in the product form.
export const BRAND_OPTIONS: BrandOption[] = [
  { label: "Logitech Gaming", slug: "logitech-gaming" },
  { label: "Logitech Văn Phòng", slug: "logitech-van-phong" },
];
