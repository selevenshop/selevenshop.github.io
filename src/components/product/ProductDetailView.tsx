"use client";

import { StoreImage, catalogImage } from "@/components/ui/StoreImage";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { getWarrantyOptions, isWarrantyAvailable, Product } from "@/data/products";
import { Price } from "@/components/ui/Price";
import { copyInquiry, inquiryText } from "@/lib/product-inquiry";
import { QuickAddModal } from "@/components/product/QuickAddModal";

interface ProductDetailViewProps {
  product: Product;
}

export function ProductDetailView({ product }: ProductDetailViewProps) {
  const router = useRouter();
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState(() => {
    const firstColor =
      (product.colors.find((c) => !c.disabled) || product.colors[0])?.name ?? "";
    const idx = product.options?.findIndex(
      (o) => !o.availableColors || o.availableColors.includes(firstColor)
    );
    return idx !== undefined && idx >= 0 ? idx : 0;
  });
  const [selectedWarranty, setSelectedWarranty] = useState(
    () => getWarrantyOptions(product)[0]?.label ?? "3 Tháng"
  );
  const [selectedGalleryIdx, setSelectedGalleryIdx] = useState(0);
  const [galleryCursor, setGalleryCursor] = useState<{
    x: number;
    y: number;
    direction: -1 | 1;
  } | null>(null);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchOffsetX, setTouchOffsetX] = useState(0);
  const [contactOpen, setContactOpen] = useState(false);

  const sortedColors = product.colors.filter((color) => !color.disabled);
  const activeColor = sortedColors[selectedColorIdx] || product.colors[0];
  const galleryImages = activeColor?.gallery?.length
    ? activeColor.gallery
    : product.gallery?.[0] === activeColor?.image
    ? product.gallery
    : [activeColor?.image || "/images/placeholder.svg"];
  const activeOption = product.options?.[selectedOptionIdx];
  const activePrice = activeOption?.price ?? product.price;
  const warrantyOptions = getWarrantyOptions(product);

  const isOptionAvailable = (optionIdx: number, colorName: string) => {
    const option = product.options?.[optionIdx];
    return !option?.availableColors || option.availableColors.includes(colorName);
  };

  const handleColorSelect = (colorIdx: number) => {
    const nextColor = sortedColors[colorIdx];
    if (!nextColor) return;

    setSelectedColorIdx(colorIdx);
    setSelectedGalleryIdx(0);

    let nextOptionIdx = selectedOptionIdx;
    if (!isOptionAvailable(selectedOptionIdx, nextColor.name)) {
      const firstValidIdx = product.options?.findIndex((_, idx) =>
        isOptionAvailable(idx, nextColor.name)
      );
      if (firstValidIdx !== undefined && firstValidIdx >= 0) {
        nextOptionIdx = firstValidIdx;
        setSelectedOptionIdx(firstValidIdx);
      }
    }

    const nextOptionLabel = product.options?.[nextOptionIdx]?.label;
    if (
      !warrantyOptions.some(
        (warranty) =>
          warranty.label === selectedWarranty &&
          isWarrantyAvailable(warranty, nextColor.name, nextOptionLabel)
      )
    ) {
      setSelectedWarranty(
        warrantyOptions.find((warranty) =>
          isWarrantyAvailable(warranty, nextColor.name, nextOptionLabel)
        )?.label ?? "3 Tháng"
      );
    }
  };

  const changeGalleryImage = (direction: -1 | 1) => {
    setSelectedGalleryIdx(
      (currentIdx) =>
        (currentIdx + direction + galleryImages.length) % galleryImages.length
    );
  };

  const handleOptionSelect = (optionIdx: number) => {
    const option = product.options?.[optionIdx];
    if (!option || !isOptionAvailable(optionIdx, activeColor.name)) return;

    setSelectedOptionIdx(optionIdx);
    if (
      !warrantyOptions.some(
        (warranty) =>
          warranty.label === selectedWarranty &&
          isWarrantyAvailable(warranty, activeColor.name, option.label)
      )
    ) {
      setSelectedWarranty(
        warrantyOptions.find((warranty) =>
          isWarrantyAvailable(warranty, activeColor.name, option.label)
        )?.label ?? "3 Tháng"
      );
    }
  };

  const openContact = () => {
    void copyInquiry(inquiryText(product, selectedColorIdx, selectedOptionIdx, selectedWarranty));
    setContactOpen(true);
  };

  return (
    <div className="mx-auto max-w-[767px] px-4 pt-6 pb-24 md:px-8 lg:max-w-[1400px] lg:pt-6 lg:pb-14">
      <nav className="mb-3.5 flex items-center gap-2 text-sm text-[#666666] lg:mb-6">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Quay lại"
          className="mr-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#1a1a1a] text-white transition-colors hover:bg-black/85 cursor-pointer"
        >
          <ChevronLeft className="-translate-x-px h-4 w-4" strokeWidth={2.2} />
        </button>
        <Link href="/chuot/logitech-gaming" className="hover:text-[#1a1a1a]">
          Chuột
        </Link>
        <span>/</span>
        <Link
          href={`/chuot/${product.collectionHandle}`}
          className="hover:text-[#1a1a1a]"
        >
          {product.model}
        </Link>
      </nav>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[45fr_55fr] lg:gap-10">
        {/* Left: Product Image */}
        <div>
          <div className="flex flex-col items-center justify-center gap-3 lg:flex-row lg:items-start">
            {galleryImages.length > 1 && (
              <div className="hidden w-16 flex-shrink-0 flex-col gap-2 lg:flex">
                {galleryImages.map((image, idx) => (
                  <button
                    key={`${image}-${idx}`}
                    type="button"
                    onClick={() => {
                      if (idx === selectedGalleryIdx) return;
                      setSelectedGalleryIdx(idx);
                    }}
                    aria-label={`View ${product.title} image ${idx + 1}`}
                    aria-current={idx === selectedGalleryIdx ? "true" : undefined}
                    className={`h-11 w-11 flex-shrink-0 cursor-pointer overflow-hidden rounded-lg border bg-white p-1 transition-colors duration-300 sm:h-12 sm:w-12 ${
                      idx === selectedGalleryIdx
                        ? "border-2 border-[#163832]"
                        : "border-[#e5e5e3] hover:border-[#4ba89b]"
                    }`}
                  >
                    <StoreImage
                      src={image}
                      alt=""
                      className="h-full w-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}
            <div
              className={`group relative flex h-[270px] w-full items-center justify-center overflow-hidden rounded-2xl bg-white sm:h-[380px] lg:h-auto lg:aspect-square lg:min-w-0 lg:flex-1 ${
                galleryImages.length > 1 ? "lg:cursor-none" : ""
              }`}
              onTouchStart={(e) => {
                if (galleryImages.length > 1) {
                  setTouchStartX(e.touches[0].clientX);
                  setTouchOffsetX(0);
                }
              }}
              onTouchMove={(e) => {
                if (touchStartX !== null && galleryImages.length > 1) {
                  setTouchOffsetX(e.touches[0].clientX - touchStartX);
                }
              }}
              onTouchEnd={() => {
                if (touchStartX === null || galleryImages.length <= 1) return;
                if (Math.abs(touchOffsetX) > 40) {
                  changeGalleryImage(touchOffsetX < 0 ? 1 : -1);
                }
                setTouchStartX(null);
                setTouchOffsetX(0);
              }}
              onPointerMove={(event) => {
                if (galleryImages.length < 2 || event.pointerType !== "mouse") {
                  return;
                }
                const bounds = event.currentTarget.getBoundingClientRect();
                const x = event.clientX - bounds.left;
                setGalleryCursor({
                  x,
                  y: event.clientY - bounds.top,
                  direction: x < bounds.width / 2 ? -1 : 1,
                });
              }}
              onPointerLeave={() => setGalleryCursor(null)}
            >
              <div
                className={`flex h-full w-full ${
                  touchStartX === null
                    ? "transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    : ""
                }`}
                style={{
                  transform: `translateX(calc(-${selectedGalleryIdx * 100}% + ${touchOffsetX}px))`,
                }}
              >
                {galleryImages.map((img, idx) => (
                  <div
                    key={`${img}-${idx}`}
                    className="flex h-full w-full flex-shrink-0 items-center justify-center"
                  >
                    <StoreImage full={idx === selectedGalleryIdx} loading={idx === selectedGalleryIdx ? "eager" : "lazy"}
                      src={img}
                      alt={`${product.title} - ${activeColor?.name ?? ""}`}
                      draggable={false}
                      className="pointer-events-none h-[72%] w-[72%] object-contain"
                    />
                  </div>
                ))}
              </div>
              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => changeGalleryImage(-1)}
                    aria-label="Ảnh trước"
                    className="absolute inset-y-0 left-0 z-10 w-1/2 lg:cursor-none"
                  >
                    <span className="sr-only">Ảnh trước</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => changeGalleryImage(1)}
                    aria-label="Ảnh tiếp theo"
                    className="absolute inset-y-0 right-0 z-10 w-1/2 lg:cursor-none"
                  >
                    <span className="sr-only">Ảnh tiếp theo</span>
                  </button>
                  {galleryCursor && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute z-20 hidden -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#163832] p-3 text-white shadow-md lg:flex"
                      style={{ left: galleryCursor.x, top: galleryCursor.y }}
                    >
                      {galleryCursor.direction === -1 ? (
                        <ChevronLeft
                          className="-translate-x-px h-5 w-5"
                          strokeWidth={2.5}
                        />
                      ) : (
                        <ChevronRight
                          className="translate-x-px h-5 w-5"
                          strokeWidth={2.5}
                        />
                      )}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => changeGalleryImage(-1)}
                    aria-label="Ảnh trước"
                    className="absolute -left-7 top-1/2 z-20 flex h-20 w-14 -translate-y-1/2 items-center justify-end rounded-full bg-[#f3efe8] pr-2.5 text-[#1a1a1a] shadow-sm cursor-pointer focus:outline-none lg:hidden"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" strokeWidth={3} />
                  </button>
                  <span className="absolute right-3 top-3 z-20 min-w-[2.75rem] rounded-full border border-[#e6e1d8] bg-[#f3efe8] px-3 py-1.5 text-center text-xs font-bold text-[#1a1a1a] lg:hidden">
                    {selectedGalleryIdx + 1}/{galleryImages.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => changeGalleryImage(1)}
                    aria-label="Ảnh tiếp theo"
                    className="absolute -right-7 top-1/2 z-20 flex h-20 w-14 -translate-y-1/2 items-center justify-start rounded-full bg-[#f3efe8] pl-2.5 text-[#1a1a1a] shadow-sm cursor-pointer focus:outline-none lg:hidden"
                  >
                    <ChevronRight className="h-3.5 w-3.5" strokeWidth={3} />
                  </button>
                </>
              )}
              {product.badge && (
                <div className="absolute left-3 top-3 z-20 flex flex-wrap gap-1.5 lg:hidden">
                  {product.badge
                    .split(",")
                    .map((b) => b.trim())
                    .filter(Boolean)
                    .map((b) => {
                      const labelMap: Record<string, string> = {
                        old: "Cũ",
                        new: "Mới",
                        "old-new": "Cũ & Mới",
                      };
                      const label = labelMap[b.toLowerCase()] ?? b;
                      return (
                        <span
                          key={b}
                          className="rounded-full bg-[#f7c644] px-2.5 py-1 text-xs font-bold text-[#163832]"
                        >
                          {label}
                        </span>
                      );
                    })}
                </div>
              )}
            </div>
          </div>

          {/* Mobile & iPad Color Image Selector below white box */}
          <div className="mt-2.5 w-full text-left lg:hidden">
            <p className="text-xs font-semibold text-[#526b66]">
              Màu Sắc : <span className="text-[#163832]">{activeColor.name}</span>
            </p>
            <div className="mt-1 flex flex-wrap gap-2">
              {sortedColors.map((color, idx) => (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => handleColorSelect(idx)}
                  aria-label={`Chọn màu ${color.name}`}
                  className={`h-11 w-11 flex-shrink-0 cursor-pointer overflow-hidden rounded-lg border bg-white p-1 transition-colors duration-300 sm:h-12 sm:w-12 ${
                    idx === selectedColorIdx
                      ? "border-2 border-[#163832]"
                      : "border-[#e5e5e3] hover:border-[#4ba89b]"
                  }`}
                >
                  <StoreImage
                    src={color.image}
                    alt={color.name}
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Product Info */}
        <div className="relative flex flex-col justify-center">
          <h1 className="flex flex-wrap items-center gap-2.5 text-xl font-bold tracking-tight text-[#1a1a1a] lg:text-2xl">
            <span>{product.title.replace(" Mod Switch Slient", "")}</span>
            {(product.custom?.toLowerCase().includes("mod-slient") ||
              product.title.includes("Mod Switch Slient")) && (
              <span className="rounded-full bg-[#163832] px-2.5 py-0.5 text-xs font-bold tracking-normal text-white">
                Mod Slient
              </span>
            )}
            {product.badge &&
              product.badge
                .split(",")
                .map((b) => b.trim())
                .filter(Boolean)
                .map((b) => {
                  const labelMap: Record<string, string> = {
                    old: "Cũ",
                    new: "Mới",
                    "old-new": "Cũ & Mới",
                  };
                  const label = labelMap[b.toLowerCase()] ?? b;
                  return (
                    <span
                      key={b}
                      className="hidden rounded-full bg-[#f7c644] px-2.5 py-1 text-xs font-bold tracking-normal text-[#163832] lg:inline-flex"
                    >
                      {label}
                    </span>
                  );
                })}
          </h1>

          {/* Connection & Custom Spec Capsules */}
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {(product.connection || "wired").toLowerCase().includes("wireless") && (
              <span className="inline-flex flex-wrap items-center gap-1.5 rounded-full border-[1.5px] border-[#163832] pl-2 pr-3 py-1 text-xs font-bold text-[#163832]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                >
                  <rect x="8" y="4" width="8" height="5" rx="1" />
                  <path d="M10.5 6.5h.01M13.5 6.5h.01" />
                  <rect x="6.5" y="9" width="11" height="10" rx="3" />
                  <g transform="translate(5.27 7.8) scale(0.62)" fill="currentColor" stroke="none">
                    <path transform="translate(2.39 0) scale(0.78 1)" d="M4.44186 10.1976C5.06662 10.812 5.87196 10.7416 6.58394 10.1646C7.74512 9.24843 9.29068 8.63363 10.8671 8.64609C12.4435 8.63363 13.9912 9.25878 15.1523 10.175C15.8603 10.7459 16.6988 10.7807 17.3027 10.179C17.9025 9.5688 18.0001 8.64518 17.365 8.06816C15.8054 6.67464 13.4543 5.69465 10.8671 5.69465C8.27159 5.69465 5.91838 6.67464 4.37132 8.06816C3.81902 8.57272 3.70958 9.45494 4.44186 10.1976Z" />
                    <path transform="translate(2.17 0.77) scale(0.8) translate(0 -0.2)" d="M9.80489 15.5065C10.4915 16.1558 11.2158 16.1558 11.9086 15.5065L13.2157 14.2596C13.9129 13.5874 14.0561 12.7469 13.2655 12.1701C12.6135 11.7133 11.7786 11.4018 10.8671 11.4018C9.93482 11.4018 9.10818 11.7133 8.46654 12.1805C7.67809 12.7469 7.83164 13.5977 8.52674 14.2596Z" />
                  </g>
                </svg>
                {product.custom?.toLowerCase().includes("usb-bolt") ? (
                  <>
                    <span>Đầu Thu Không Dây Bolt</span>
                    <span className="rounded-full bg-[#d3e84c] px-2 py-0.5 text-[11px] font-bold text-[#163832]">
                      {product.custom?.toLowerCase().includes("usb-bolt-free")
                        ? "Có Sẵn"
                        : "Cần Mua Kèm"}
                    </span>
                  </>
                ) : (
                  <span>Kèm Đầu Thu Không Dây</span>
                )}
              </span>
            )}
            {((product.connection || "wired").toLowerCase().includes("wired") ||
              (!(product.connection || "").toLowerCase().includes("wireless") &&
                !(product.connection || "").toLowerCase().includes("bluetooth"))) && (
              <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#163832] pl-2 pr-3 py-1 text-xs font-bold text-[#163832]">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                  <path d="M9 3h6v4H9z" />
                  <path d="M7.5 7h9v4a4.5 4.5 0 0 1-9 0V7z" />
                  <path d="M12 15.5V19c0 1.5-2 2-2 3.5" />
                </svg>
                <span>Cắm Dây USB</span>
              </span>
            )}
            {(product.connection || "").toLowerCase().includes("bluetooth") && (
              <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#163832] pl-2 pr-3 py-1 text-xs font-bold text-[#163832]">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                  <path d="m7 7 10 10-5 5V2l5 5L7 17" />
                </svg>
                <span>Bluetooth</span>
              </span>
            )}
            {(product.custom?.toLowerCase().includes("mod-slient") ||
              product.title.includes("Mod Slient")) && (
              <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#163832] pl-2 pr-3 py-1 text-xs font-bold text-[#163832]">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                  <rect x="4" y="4" width="16" height="14" rx="2.5" />
                  <path d="M8 18v2.5M12 18v2.5M16 18v2.5" />
                  <path d="M9.5 8.5l5 5M14.5 8.5l-5 5" />
                </svg>
                <span>Mod Slient</span>
              </span>
            )}
          </div>

          <p className="mt-3 text-xl font-extrabold text-[#1a1a1a] lg:text-2xl">
            <Price value={activePrice} />
          </p>

          {/* Color Selector (Desktop only) */}
          <div className="mt-5 hidden border-t border-[#e6e1d8] pt-5 lg:block">
            <p className="text-sm font-semibold text-[#526b66]">
              Màu Sắc : <span className="text-[#163832]">{activeColor.name}</span>
            </p>
            <div className="mt-3.5 flex flex-wrap gap-3.5">
              {sortedColors.map((color, idx) => (
                <button
                  key={color.name}
                  onClick={() => !color.disabled && handleColorSelect(idx)}
                  disabled={color.disabled}
                  title={color.disabled ? `${color.name} (Hết hàng)` : color.name}
                  className={`h-6 w-6 rounded-full shadow-[inset_0_2px_4px_rgba(0,0,0,0.22)] transition-transform ${
                    color.disabled
                      ? "cursor-not-allowed opacity-40"
                      : idx === selectedColorIdx
                      ? "scale-110 ring-2 ring-[#163832] ring-offset-2 cursor-pointer"
                      : "hover:scale-105 cursor-pointer"
                  }`}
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
          </div>

          {product.options && product.options.length > 0 && (
            <div className="mt-6 hidden lg:block">
              <p className="text-sm font-semibold text-[#526b66]">
                Phân Loại
              </p>
              <div className="mt-2.5 flex flex-wrap gap-3.5">
                {product.options.map((option, idx) => {
                  const available = isOptionAvailable(idx, activeColor.name);
                  return (
                    <button
                      key={option.label}
                      type="button"
                      disabled={!available}
                    onClick={() => available && handleOptionSelect(idx)}
                      className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                        !available
                          ? "cursor-not-allowed border-[#e5e5e3] text-[#999999] line-through"
                          : idx === selectedOptionIdx
                          ? "border-[#163832] bg-[#163832] text-white"
                          : "cursor-pointer border-[#e5e5e3] bg-white text-[#163832] hover:border-[#4ba89b]"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
              {activeOption?.desc && (
                <p className="mt-2 text-xs italic text-[#526b66]">
                  *{" "}
                  {activeColor?.name?.toLowerCase() === "trắng" &&
                  activeOption.desc === "Ngoại hình tạm, có vết xước hoặc bóng nhẹ"
                    ? "Ngoại hình tạm, có vết xước hoặc ố nhẹ"
                    : activeOption.desc}
                </p>
              )}
            </div>
          )}

          <div className="mt-6 hidden lg:block">
            <p className="text-sm font-semibold text-[#526b66]">
              Bảo Hành
            </p>
            <div className="mt-2.5 flex flex-wrap gap-3.5">
              {warrantyOptions.map((warranty) => {
                const available = isWarrantyAvailable(
                  warranty,
                  activeColor.name,
                  activeOption?.label
                );
                  return (
                  <button
                    key={warranty.label}
                    type="button"
                    disabled={!available}
                    onClick={() => available && setSelectedWarranty(warranty.label)}
                    className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                      !available
                        ? "cursor-not-allowed border-[#e5e5e3] text-[#999999] line-through"
                        : warranty.label === selectedWarranty
                        ? "border-[#163832] bg-[#163832] text-white"
                        : "cursor-pointer border-[#e5e5e3] bg-white text-[#163832] hover:border-[#4ba89b]"
                    }`}
                  >
                    {warranty.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 hidden lg:flex">
            <button type="button" onClick={openContact}
              className="inline-flex h-14 flex-col items-center justify-center rounded-full bg-[#1a1a1a] px-24 text-white hover:bg-black/85 cursor-pointer">
              <span className="text-sm font-semibold leading-tight">Liên Hệ Mua</span>
              <span className="mt-0.5 text-base font-bold leading-tight"><Price value={activePrice} /></span>
            </button>
          </div>

          {/* Features */}
          <ul className="mt-5 space-y-2.5 border-t border-[#e5e5e3] pt-5 lg:mt-8 lg:pt-6">
            {product.features.map((feat) => (
              <li key={feat} className="flex items-start gap-2.5 text-sm text-[#1a1a1a]">
                <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-700" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>

          <p className="mt-5 whitespace-pre-line border-t border-[#e5e5e3] pt-5 text-sm leading-relaxed text-[#666666]">
            {product.description}
          </p>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-3 z-40 px-4 lg:hidden">
        <button type="button" onClick={openContact}
          className="mx-auto flex w-full max-w-[767px] flex-col items-center justify-center rounded-full bg-[#1a1a1a] py-2.5 text-white shadow-xl">
          <span className="text-xs font-semibold">Liên Hệ Mua</span>
          <span className="mt-0.5 text-sm font-bold"><Price value={activePrice} /></span>
        </button>
      </div>
      {contactOpen && <QuickAddModal product={product} initialColorIdx={selectedColorIdx}
        initialOptionIdx={selectedOptionIdx} initialWarranty={selectedWarranty}
        onClose={() => setContactOpen(false)} />}
    </div>
  );
}
