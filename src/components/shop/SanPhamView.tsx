"use client";

import { StoreImage, catalogImage } from "@/components/ui/StoreImage";
import { useEffect, useMemo, useRef, useState } from "react";
import { GEAR_CATE } from "@/data/collections";
import { GearGlyph } from "@/components/ui/GearGlyph";
import { ShopSync } from "./ShopSync";
import { syncInventory, useProducts } from "@/hooks/useProducts";
import { formatPrice, type Product } from "@/data/products";
import { EditProductModal } from "@/components/shop/EditProductModal";
import { BRAND_OPTIONS } from "@/data/brands";

const HANDLE_TO_SLUG: Record<string, string> = {
  mouse: "chuot",
  keyboard: "ban-phim",
  headphones: "headphones",
  webcam: "webcam",
  speaker: "speaker",
  receiver: "dau-thu",
};

function getCategorySlug(handle: string): string {
  return HANDLE_TO_SLUG[handle] ?? handle;
}

function getCategoryIndexBySlug(slug?: string): number {
  if (!slug) return 0;
  const normalized = slug.toLowerCase().trim();
  const idx = GEAR_CATE.findIndex(
    (c) => getCategorySlug(c.handle) === normalized || c.handle === normalized
  );
  return idx >= 0 ? idx : 0;
}

function matchesCategory(product: Product, handle: string, title: string) {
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
  if (handle === "keyboard") return col.includes("ban-phim") || col.includes("keyboard");
  if (handle === "headphones") return col.includes("headphones") || col.includes("tai-nghe");
  if (handle === "webcam") return col.includes("webcam");
  if (handle === "speaker") return col.includes("speaker") || col.includes("loa");
  if (handle === "receiver") return col.includes("dau-thu") || col.includes("receiver");
  return false;
}

export function SanPhamView({
  initialCategorySlug,
  initialBrandSlug,
}: {
  initialCategorySlug?: string;
  initialBrandSlug?: string;
}) {
  const [activeIndex, setActiveIndex] = useState(() =>
    getCategoryIndexBySlug(initialCategorySlug)
  );
  const [selectedBrand, setSelectedBrand] = useState<string>(
    () => initialBrandSlug || ""
  );
  const [showBrands, setShowBrands] = useState(true);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productOverrides, setProductOverrides] = useState<Record<string, Product>>({});
  const [addedProducts, setAddedProducts] = useState<Product[]>([]);
  const [hiddenMap, setHiddenMap] = useState<Record<string, boolean>>({});
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const brandRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lastScrollTopRef = useRef(0);
  const activeCategory = GEAR_CATE[activeIndex] ?? GEAR_CATE[0];
  const { products: rawProducts, isFetching } = useProducts({
    includeHidden: true,
  });

  const [syncing, setSyncing] = useState(false);
  async function sync() {
    setSyncing(true);
    try {
      if (!await syncInventory()) {
        alert("Chưa thể đồng bộ sản phẩm. Vui lòng thử lại.");
        return;
      }
      setAddedProducts([]);
      setProductOverrides({});
      setHiddenMap({});
    } finally {
      setSyncing(false);
    }
  }

  const products = useMemo(
    () => [
      ...addedProducts.map((p) => productOverrides[p.id] ?? p),
      ...rawProducts.map((p) => productOverrides[p.id] ?? p),
    ],
    [addedProducts, rawProducts, productOverrides]
  );

  useEffect(() => {
    const el = tabRefs.current[activeIndex];
    if (el) {
      setPillStyle({ left: el.offsetLeft, width: el.offsetWidth });
    }
  }, [activeIndex, isFetching, products.length]);

  const categoryProducts = useMemo(
    () =>
      products.filter((p) =>
        matchesCategory(p, activeCategory.handle, activeCategory.title)
      ),
    [products, activeCategory]
  );

  const brands = useMemo(() => {
    const map = new Map<string, { label: string; count: number }>();
    categoryProducts.forEach((p) => {
      const label = (p.model || "").trim();
      const key = (p.collectionHandle || label).trim();
      if (!key || !label) return;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { label, count: 1 });
      }
    });
    return Array.from(map.entries()).map(([key, info]) => ({
      key,
      label: info.label,
      count: info.count,
    }));
  }, [categoryProducts]);

  const activeBrand = useMemo(() => {
    if (selectedBrand && brands.some((b) => b.key === selectedBrand)) {
      return selectedBrand;
    }
    return brands[0]?.key ?? "";
  }, [brands, selectedBrand]);

  // Keep URL synced with active category & brand without remounting
  useEffect(() => {
    const catSlug = getCategorySlug(activeCategory.handle);
    const nextUrl = activeBrand
      ? `/shop/san-pham/${catSlug}/${activeBrand}`
      : `/shop/san-pham/${catSlug}`;
    if (typeof window !== "undefined" && window.location.pathname !== nextUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [activeCategory.handle, activeBrand]);

  // Listen to global "+" button in shop header to open Add Product modal
  useEffect(() => {
    const handleAdd = () => {
      const currentBrandInfo = brands.find((b) => b.key === activeBrand);
      const isMouse = activeCategory.handle === "mouse";
      const initialBrand = currentBrandInfo ?? BRAND_OPTIONS[0];
      const newProduct: Product = {
        id: `new-${Date.now()}`,
        handle: "",
        title: "",
        model: initialBrand.label,
        collectionHandle: "key" in initialBrand ? initialBrand.key : initialBrand.slug,
        price: 0,
        currency: "VND",
        badge: "old",
        custom: "",
        warranty: isMouse ? "3 Tháng" : "1 Tháng",
        connection: "wired",
        description: "",
        features: [],
        colors: [
          {
            name: "Đen",
            hex: "#1f1f1f",
            image: "",
            gallery: [],
            disabled: false,
          },
        ],
        options: [
          {
            label: "Cũ 98%",
            price: 0,
            availableColors: ["Đen"],
            desc: "Ngoại hình đẹp, ít trầy xước, có dấu hiệu đã qua sử dụng",
          },
        ],
      };
      setEditingProduct(newProduct);
    };
    window.addEventListener("shop:add-product", handleAdd);
    return () => window.removeEventListener("shop:add-product", handleAdd);
  }, [activeCategory.handle, activeBrand, brands]);

  const handleSelect = (idx: number) => {
    setActiveIndex(idx);
    setSelectedBrand("");
    tabRefs.current[idx]?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  };

  const filteredProducts = useMemo(
    () =>
      !activeBrand
        ? categoryProducts
        : categoryProducts.filter(
            (p) => (p.collectionHandle || p.model).trim() === activeBrand
          ),
    [categoryProducts, activeBrand]
  );

  const toggleProductVisibility = async (productId: string, nextHidden: boolean) => {
    setHiddenMap((prev) => ({ ...prev, [productId]: nextHidden }));

    try {
      const response = await fetch("/api/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggleStatus",
          id: productId,
          status: nextHidden ? "hidden" : "",
        }),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok || result.ok === false) {
        throw new Error(
          result.error || `Không cập nhật được sản phẩm (HTTP ${response.status}).`
        );
      }

      window.dispatchEvent(new Event("seleven:products-updated"));
      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel("seleven-products");
        channel.postMessage("updated");
        channel.close();
      }
    } catch (error) {
      setHiddenMap((prev) => ({ ...prev, [productId]: !nextHidden }));
      window.alert(
        error instanceof Error
          ? `Không thể cập nhật Google Sheet: ${error.message}`
          : "Không thể cập nhật Google Sheet."
      );
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl bg-white">
      {/* Fixed Card Header: Category Tabs + Horizontal Brand Tabs */}
      <div className="flex flex-shrink-0 flex-col border-b border-[#f0efec] bg-white">
        <div className="flex items-center justify-start overflow-x-auto px-4 pt-3 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="relative flex flex-shrink-0 items-center gap-1">
            {isFetching && products.length === 0 ? (
              <>
                {[0, 1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="h-[40px] w-24 flex-shrink-0 motion-safe:animate-pulse rounded-full bg-[#f0efec]"
                  />
                ))}
              </>
            ) : (
              <>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0 h-[34px] rounded-full bg-[#f0efec] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-[40px]"
                  style={{
                    width: pillStyle.width || undefined,
                    transform: `translateX(${pillStyle.left}px)`,
                  }}
                />
                {GEAR_CATE.map((cat, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={cat.handle}
                      ref={(el) => {
                        tabRefs.current[idx] = el;
                      }}
                      type="button"
                      onClick={() => handleSelect(idx)}
                      className={`relative z-10 flex h-[34px] flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-all duration-300 ease-out cursor-pointer sm:h-[40px] sm:gap-2 sm:px-4 sm:text-sm ${
                        isActive
                          ? "text-[#163832] opacity-100"
                          : "text-[#526b66] opacity-70 hover:text-[#163832] hover:opacity-100"
                      }`}
                    >
                      <GearGlyph name={cat.icon} className="h-3.5 w-3.5 flex-shrink-0 sm:h-4.5 sm:w-4.5" />
                      <span>{cat.title}</span>
                    </button>
                  );
                })}
              </>
            )}
          </div>
        </div>

        {/* Horizontal Brand Tabs (hidden, using vertical brand list like desktop) */}
        <div
          className={`hidden items-center gap-1.5 overflow-x-auto overflow-y-hidden px-4 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
            showBrands
              ? "max-h-14 pt-1 pb-2.5 opacity-100"
              : "pointer-events-none max-h-0 py-0 opacity-0"
          }`}
        >
          {isFetching && brands.length === 0 ? (
            <>
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-9 w-28 flex-shrink-0 motion-safe:animate-pulse rounded-full bg-[#f0efec]"
                />
              ))}
            </>
          ) : (
            brands.map((brand, idx) => {
              const isSelected = activeBrand === brand.key;
              return (
                <button
                  key={brand.key}
                  ref={(el) => {
                    brandRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => {
                    setSelectedBrand(brand.key);
                    brandRefs.current[idx]?.scrollIntoView({
                      behavior: "smooth",
                      inline: "center",
                      block: "nearest",
                    });
                  }}
                  className={`inline-flex h-9 flex-shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#f0efec] text-[#163832]"
                      : "text-[#526b66] hover:text-[#163832]"
                  }`}
                >
                  <span>{brand.label}</span>
                  <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#1a1a1a] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                    {brand.count}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Body: Left Brand Column + Scrollable Category Products */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="w-[100px] flex-shrink-0 overflow-y-auto border-r border-[#f0efec] p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:w-[215px] sm:p-3 lg:w-[250px]">
          <div className="flex flex-col gap-1">
            {isFetching && brands.length === 0 ? (
              <>
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-10 w-full motion-safe:animate-pulse rounded-xl bg-[#f0efec]"
                  />
                ))}
              </>
            ) : (
              brands.map((brand) => {
                const isSelected = activeBrand === brand.key;
                return (
                  <button
                    key={brand.key}
                    type="button"
                    onClick={() => setSelectedBrand(brand.key)}
                    className={`flex w-full flex-col items-start gap-1 rounded-xl px-2.5 py-2 text-left text-[11px] font-semibold transition-colors cursor-pointer sm:h-10 sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:px-3 sm:py-0 sm:text-sm ${
                      isSelected
                        ? "bg-[#f0efec] text-[#163832]"
                        : "text-[#526b66] hover:text-[#163832]"
                    }`}
                  >
                    <span className="w-full leading-snug sm:truncate">{brand.label}</span>
                    <span className="inline-flex min-w-[20px] flex-shrink-0 items-center justify-center rounded-full bg-[#1a1a1a] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white sm:text-[11px]">
                      {brand.count}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Scrollable Category Products */}
        <div
        onScroll={(e) => {
          const el = e.currentTarget;
          const top = el.scrollTop;
          const maxScroll = el.scrollHeight - el.clientHeight;
          if (top < 0 || top > maxScroll) return;

          const prev = lastScrollTopRef.current;
          const delta = top - prev;
          lastScrollTopRef.current = top;

          if (top <= 4) {
            setShowBrands(true);
          } else if (delta > 2) {
            setShowBrands(false);
          } else if (delta < -2) {
            setShowBrands(true);
          }
        }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {isFetching && filteredProducts.length === 0 ? (
          <div className="divide-y divide-[#f0efec]">
            {[0, 1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="flex motion-safe:animate-pulse items-start justify-between gap-4 px-4 py-3.5 md:px-6"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-start sm:gap-8">
                  <div className="flex min-w-0 items-start gap-3.5 sm:w-[240px] sm:flex-shrink-0">
                    <div className="h-14 w-14 flex-shrink-0 rounded-xl bg-[#f0efec]" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="h-3.5 w-32 rounded-full bg-[#f0efec]" />
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full bg-[#f0efec]" />
                        <div className="h-3 w-3 rounded-full bg-[#f0efec]" />
                        <div className="h-3 w-3 rounded-full bg-[#f0efec]" />
                      </div>
                    </div>
                  </div>
                  <div className="hidden space-y-1.5 sm:block">
                    <div className="h-3 w-20 rounded-full bg-[#f0efec]" />
                    <div className="h-3 w-16 rounded-full bg-[#f0efec]" />
                  </div>
                </div>
                <div className="flex flex-shrink-0 items-center">
                  <div className="h-4 w-7 rounded-full bg-[#f0efec]" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex h-full items-center justify-center p-8 text-center text-sm text-[#526b66]">
            Chưa có sản phẩm trong danh mục{" "}
            <strong className="text-[#163832]">{activeCategory.title}</strong>.
          </div>
        ) : (
          <div className="divide-y divide-[#f0efec]">
            {filteredProducts.map((product) => {
              const defaultColor = product.colors?.[0];
              const options =
                product.options && product.options.length > 0
                  ? product.options
                  : [{ label: "Mặc định", price: product.price }];

              const isHidden =
                product.id in hiddenMap
                  ? !!hiddenMap[product.id]
                  : (product.status || "").toLowerCase() === "hidden";

              return (
                <div
                  key={product.id}
                  onClick={() => setEditingProduct(product)}
                  className={`flex cursor-pointer items-start justify-between gap-4 px-4 py-3.5 transition-all hover:bg-[#fafafa] md:px-6 ${
                    isHidden ? "opacity-55" : ""
                  }`}
                >
                  {/* Left: Default image, Title, Colors + Options */}
                  <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-start sm:gap-8">
                    <div className="flex min-w-0 items-start gap-3.5 sm:w-[240px] sm:flex-shrink-0">
                      <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f5f5f3] p-1">
                        {defaultColor?.image ? (
                          <StoreImage
                            src={defaultColor.image}
                            alt={product.title}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="text-[10px] text-[#999]">No img</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#163832] sm:text-sm">
                          {product.title}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          {product.colors
                            ?.filter((color) => !color.disabled)
                            .map((color) => (
                              <span
                                key={color.name}
                                title={color.name}
                                aria-label={color.name}
                                className="h-3 w-3 flex-shrink-0 rounded-full shadow-[inset_0_2px_4px_rgba(0,0,0,0.22)]"
                                style={{
                                  backgroundColor: color.hex,
                                  backgroundImage: color.swatchImage
                                    ? `url(${catalogImage(color.swatchImage)})`
                                    : undefined,
                                  backgroundSize: "cover",
                                }}
                              />
                            ))}
                        </div>
                        {/* Mobile toggle below color dots */}
                        <div
                          className="mt-2 sm:hidden"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            role="switch"
                            aria-checked={!isHidden}
                            aria-label={
                              isHidden
                                ? `Hiện ${product.title} trên shop`
                                : `Ẩn ${product.title} khỏi shop`
                            }
                            onClick={() =>
                              toggleProductVisibility(product.id, !isHidden)
                            }
                            className={`relative inline-flex h-4 w-7 flex-shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer ${
                              isHidden ? "bg-[#d8d5ce]" : "bg-emerald-500"
                            }`}
                          >
                            <span
                              className={`inline-block h-3 w-3 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                                isHidden ? "translate-x-0.5" : "translate-x-[14px]"
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Options column (hidden on mobile) */}
                    <div className="hidden flex-col gap-2 sm:flex">
                      {options.map((opt) => (
                        <div
                          key={opt.label}
                          className="flex flex-col text-xs"
                        >
                          <span className="font-medium text-[#526b66]">
                            {opt.label}
                          </span>
                          <span className="font-bold text-[#163832]">
                            {formatPrice(opt.price ?? product.price)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Far Right: Visibility Toggle (tablet/desktop only) */}
                  <div
                    className="hidden flex-shrink-0 items-center sm:flex"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      role="switch"
                      aria-checked={!isHidden}
                      aria-label={
                        isHidden
                          ? `Hiện ${product.title} trên shop`
                          : `Ẩn ${product.title} khỏi shop`
                      }
                      title={isHidden ? "Đang ẩn khỏi shop" : "Đang hiện trên shop"}
                      onClick={() =>
                        toggleProductVisibility(product.id, !isHidden)
                      }
                      className={`relative inline-flex h-4 w-7 flex-shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer ${
                        isHidden ? "bg-[#d8d5ce]" : "bg-emerald-500"
                      }`}
                    >
                      <span
                        className={`inline-block h-3 w-3 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                          isHidden ? "translate-x-0.5" : "translate-x-[14px]"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        </div>
      </div>

      <ShopSync busy={syncing || isFetching} sync={sync} />
      {/* Edit / Add Product Modal */}
      {editingProduct && (
        <EditProductModal
          product={editingProduct}
          brandOptions={BRAND_OPTIONS}
          onClose={() => setEditingProduct(null)}
          onSave={async (updated) => {
            const isNew = updated.id.startsWith("new-");
            if (isNew) {
              setAddedProducts((prev) => {
                const exists = prev.some((p) => p.id === updated.id);
                if (exists) {
                  return prev.map((p) => (p.id === updated.id ? updated : p));
                }
                return [updated, ...prev];
              });
            }
            setProductOverrides((prev) => ({
              ...prev,
              [updated.id]: updated,
            }));
            try {
              const response = await fetch("/api/products", {
                method: isNew ? "POST" : "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: isNew ? "add" : "update",
                  id: updated.id,
                  product: updated,
                }),
              });
              if (response.ok) await sync();
            } catch {
              alert("Không thể kết nối Google Sheets.");
            }
          }}
        />
      )}
    </div>
  );
}
