"use client";

import { StoreImage, catalogImage } from "@/components/ui/StoreImage";
import { useEffect, useRef, useState } from "react";
import {
  Check,
  GripVertical,
  List,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { Product, ProductOption } from "@/data/products";
import { GEAR_CATE } from "@/data/collections";
import type { BrandOption } from "@/data/brands";

const PRESET_OPTIONS: { label: string; defaultDesc: string }[] = [
  {
    label: "Cũ 90%",
    defaultDesc: "Ngoại hình tạm, có vết xước hoặc bóng nhẹ",
  },
  {
    label: "Cũ 93%",
    defaultDesc: "Ngoại hình tạm, có trầy xước nhẹ",
  },
  {
    label: "Cũ 95%",
    defaultDesc: "Ngoại hình khá, có ít vết xước nhẹ",
  },
  {
    label: "Cũ 98%",
    defaultDesc: "Ngoại hình đẹp, ít trầy xước, có dấu hiệu đã qua sử dụng",
  },
  {
    label: "Cũ 99%",
    defaultDesc: "Ngoại hình như mới, rất ít dấu hiệu sử dụng",
  },
  {
    label: "New No Box",
    defaultDesc: "Hàng mới 100%, không hộp đựng hoặc hộp giấy carton",
  },
  {
    label: "New Open Box",
    defaultDesc: "Hàng mới 100%, có hộp nhưng đã bóc seal hộp",
  },
  {
    label: "New Seal",
    defaultDesc: "Hàng mới 100%, có hộp và seal hộp đầy đủ",
  },
];

function toSlug(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function getPresetDesc(label: string, colorName: string): string {
  const found = PRESET_OPTIONS.find(
    (p) => p.label.toLowerCase() === label.toLowerCase()
  );
  if (!found) return "";
  if (
    found.label === "Cũ 90%" &&
    colorName.toLowerCase() === "trắng"
  ) {
    return "Ngoại hình tạm, có vết xước hoặc ố nhẹ";
  }
  return found.defaultDesc;
}

function formatThousandsInput(rawDigits: string): string {
  const digits = rawDigits.replace(/\D/g, "");
  if (!digits) return "";
  return Number(digits).toLocaleString("de-DE");
}

function priceToThousands(price?: number): string {
  if (!price || price <= 0) return "";
  const thousands = Math.round(price / 1000);
  return thousands.toLocaleString("de-DE");
}

function thousandsToPrice(val: string): number {
  const digits = val.replace(/\D/g, "");
  if (!digits) return 0;
  return Number(digits) * 1000;
}

interface EditableOptionRow {
  uid: string;
  label: string;
  priceThousands: string;
  desc: string;
  isCustom: boolean;
}

const MODAL_TABS = [
  { key: "options" as const, label: "Phân Loại" },
  { key: "info" as const, label: "Thông Tin" },
  { key: "images" as const, label: "Ảnh" },
];

type ModalTabKey = (typeof MODAL_TABS)[number]["key"];

interface EditableImageItem {
  uid: string;
  previewUrl: string;
  fileName: string;
}

function getColorFilePrefix(colorName: string, existingPath?: string): string {
  if (existingPath) {
    const base = existingPath.split("/").pop() || "";
    const match = base.match(/^(.+?)-\d+\.[^.]+$/);
    if (match) return match[1];
  }
  return toSlug(colorName) || "image";
}

function getFileExt(path?: string): string {
  if (!path) return "png";
  const match = path.match(/\.([a-zA-Z0-9]+)(?:\?.*)?$/);
  return match ? match[1].toLowerCase() : "png";
}

function renumberImages(
  items: EditableImageItem[],
  prefix: string,
  ext = "png"
): EditableImageItem[] {
  return items.map((item, idx) => ({
    ...item,
    fileName: `${prefix}-${idx + 1}.${ext}`,
  }));
}

export function EditProductModal({
  product,
  brandOptions,
  onClose,
  onSave,
}: {
  product: Product;
  brandOptions: BrandOption[];
  onClose: () => void;
  onSave: (updatedProduct: Product) => void;
}) {
  const [activeTab, setActiveTab] = useState<ModalTabKey>("options");
  const [category, setCategory] = useState(() => {
    const col = (product.collectionHandle || "").toLowerCase();
    if (col.includes("ban-phim")) return "Bàn phím";
    if (col.includes("headphones") || col.includes("tai-nghe")) return "Tai nghe";
    if (col.includes("webcam")) return "Webcam";
    if (col.includes("speaker") || col.includes("loa")) return "Loa";
    if (col.includes("dau-thu")) return "Đầu Thu";
    return "Chuột";
  });
  const [brand, setBrand] = useState(product.model || "Logitech Gaming");
  const [connectionType, setConnectionType] = useState(() => {
    const conn = (product.connection || "").toLowerCase();
    const custom = (product.custom || "").toLowerCase();
    if (custom.includes("usb-bolt")) return "Không Dây Bolt";
    if (conn.includes("bluetooth")) return "Bluetooth";
    if (conn.includes("wireless")) return "Không Dây";
    return "Có Dây";
  });
  const [conditionType, setConditionType] = useState(() => {
    const badge = (product.badge || "").toLowerCase();
    const hasOld = badge.includes("old") || badge.includes("cũ");
    const hasNew = badge.includes("new") || badge.includes("mới");
    if (hasOld && hasNew) return "Cũ & Mới";
    if (hasNew) return "Mới";
    return "Cũ";
  });
  const [warrantyVal, setWarrantyVal] = useState(() => {
    const raw = (product.warranty || "3 Tháng").trim();
    return raw || "3 Tháng";
  });
  const [isCustomWarranty, setIsCustomWarranty] = useState(() => {
    const raw = (product.warranty || "3 Tháng").trim();
    return raw !== "" && raw !== "1 Tháng" && raw !== "3 Tháng";
  });
  const [customSpec, setCustomSpec] = useState(() => {
    const c = (product.custom || "").toLowerCase();
    if (c.includes("usb-bolt-free")) return "Kèm USB Bolt";
    if (c.includes("usb-bolt")) return "Không Kèm USB Bolt";
    if (c.includes("mod-slient")) return "Mod Slient";
    return "Không";
  });
  const [title, setTitle] = useState(product.title);
  const [handle, setHandle] = useState(product.handle);
  const [featuresList, setFeaturesList] = useState<string[]>(() =>
    product.features && product.features.length > 0 ? product.features : [""]
  );
  const featureInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [descriptionText, setDescriptionText] = useState(
    () => product.description || ""
  );
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Group options by color name
  const [colorOptions, setColorOptions] = useState<
    Record<string, EditableOptionRow[]>
  >(() => {
    const initial: Record<string, EditableOptionRow[]> = {};
    const baseOptions = product.options ?? [];

    product.colors.forEach((color) => {
      const matching = baseOptions.filter(
        (opt) =>
          !opt.availableColors ||
          opt.availableColors.length === 0 ||
          opt.availableColors.includes(color.name)
      );
      initial[color.name] = matching.map((opt, idx) => {
        const isPreset = PRESET_OPTIONS.some(
          (p) => p.label.toLowerCase() === opt.label.toLowerCase()
        );
        return {
          uid: `${color.name}-${idx}-${opt.label}`,
          label: opt.label,
          priceThousands: priceToThousands(opt.price ?? product.price),
          desc: opt.desc ?? getPresetDesc(opt.label, color.name),
          isCustom: !isPreset,
        };
      });
    });

    return initial;
  });

  // Images grouped by color name
  const [colorImages, setColorImages] = useState<
    Record<string, EditableImageItem[]>
  >(() => {
    const map: Record<string, EditableImageItem[]> = {};
    product.colors.forEach((color) => {
      const list =
        color.gallery && color.gallery.length > 0
          ? color.gallery
          : color.image
          ? [color.image]
          : [];
      const prefix = getColorFilePrefix(color.name, list[0]);
      const ext = getFileExt(list[0]);
      map[color.name] = list.map((src, idx) => ({
        uid: `${color.name}-img-${idx}`,
        previewUrl: src,
        fileName: `${prefix}-${idx + 1}.${ext}`,
      }));
    });
    return map;
  });

  // Color disabled state
  const [disabledColors, setDisabledColors] = useState<Record<string, boolean>>(
    () => {
      const map: Record<string, boolean> = {};
      product.colors.forEach((c) => {
        map[c.name] = !!c.disabled;
      });
      return map;
    }
  );

  // Drag & drop state (scoped to a color group)
  const [dragState, setDragState] = useState<{
    colorName: string;
    index: number;
  } | null>(null);
  const dragHandleUidRef = useRef<string | null>(null);

  useEffect(() => {
    const idx = MODAL_TABS.findIndex((t) => t.key === activeTab);
    const el = tabRefs.current[idx];
    if (el) {
      setPillStyle({ left: el.offsetLeft, width: el.offsetWidth });
    }
  }, [activeTab]);

  // Lock background scroll while modal is open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const nextUid = useRef(0);
  const handleAddOption = (colorName: string) => {
    const newRow: EditableOptionRow = {
      uid: `${colorName}-new-${++nextUid.current}`,
      label: "Cũ 98%",
      priceThousands: priceToThousands(product.price),
      desc: getPresetDesc("Cũ 98%", colorName),
      isCustom: false,
    };
    setColorOptions((prev) => ({
      ...prev,
      [colorName]: [...(prev[colorName] ?? []), newRow],
    }));
  };

  const handleUpdateRow = (
    colorName: string,
    uid: string,
    patch: Partial<EditableOptionRow>
  ) => {
    setColorOptions((prev) => ({
      ...prev,
      [colorName]: (prev[colorName] ?? []).map((row) =>
        row.uid === uid ? { ...row, ...patch } : row
      ),
    }));
  };

  const handleDeleteRow = (colorName: string, uid: string) => {
    setColorOptions((prev) => ({
      ...prev,
      [colorName]: (prev[colorName] ?? []).filter((row) => row.uid !== uid),
    }));
  };

  const handleDrop = (colorName: string, targetIndex: number) => {
    if (!dragState || dragState.colorName !== colorName) return;
    if (dragState.index === targetIndex) {
      setDragState(null);
      return;
    }
    setColorOptions((prev) => {
      const list = [...(prev[colorName] ?? [])];
      const [moved] = list.splice(dragState.index, 1);
      list.splice(targetIndex, 0, moved);
      return { ...prev, [colorName]: list };
    });
    setDragState(null);
  };

  const handleReplaceImage = (
    colorName: string,
    uid: string,
    file: File
  ) => {
    const previewUrl = URL.createObjectURL(file);
    setColorImages((prev) => ({
      ...prev,
      [colorName]: (prev[colorName] ?? []).map((item) =>
        item.uid === uid ? { ...item, previewUrl } : item
      ),
    }));
  };

  const handleDeleteImage = (colorName: string, uid: string) => {
    setColorImages((prev) => {
      const current = prev[colorName] ?? [];
      const prefix = getColorFilePrefix(colorName, current[0]?.fileName);
      const ext = getFileExt(current[0]?.fileName);
      const remaining = current.filter((item) => item.uid !== uid);
      return {
        ...prev,
        [colorName]: renumberImages(remaining, prefix, ext),
      };
    });
  };

  const handleAddImage = (colorName: string, file: File) => {
    const previewUrl = URL.createObjectURL(file);
    const uid = `${colorName}-img-new-${++nextUid.current}`;
    setColorImages((prev) => {
      const current = prev[colorName] ?? [];
      const prefix = getColorFilePrefix(colorName, current[0]?.fileName);
      const ext = getFileExt(current[0]?.fileName);
      const next = [
        ...current,
        {
          uid,
          previewUrl,
          fileName: `${prefix}-${current.length + 1}.${ext}`,
        },
      ];
      return {
        ...prev,
        [colorName]: renumberImages(next, prefix, ext),
      };
    });
  };

  const handleSave = () => {
    const nextOptions: ProductOption[] = [];
    Object.entries(colorOptions).forEach(([colorName, rows]) => {
      rows.forEach((row) => {
        const label = row.label.trim();
        if (!label) return;
        const price = thousandsToPrice(row.priceThousands);
        const existing = nextOptions.find(
          (o) =>
            o.label === label &&
            o.price === price &&
            (o.desc || "") === row.desc.trim()
        );
        if (existing) {
          if (!existing.availableColors) existing.availableColors = [];
          if (!existing.availableColors.includes(colorName)) {
            existing.availableColors.push(colorName);
          }
        } else {
          nextOptions.push({
            label,
            price,
            availableColors: [colorName],
            desc: row.desc.trim() || undefined,
          });
        }
      });
    });

    onSave({
      ...product,
      model: brand,
      collectionHandle:
        brandOptions.find((option) => option.label === brand)?.slug ||
        product.collectionHandle,
      title: title.trim() || product.title,
      handle: handle.trim() || product.handle,
      features: featuresList.map((line) => line.trim()).filter(Boolean),
      description: descriptionText,
      colors: product.colors.map((c) => {
        const imgs = colorImages[c.name] ?? [];
        return {
          ...c,
          disabled: !!disabledColors[c.name],
          image: imgs[0]?.previewUrl ?? c.image,
          gallery: imgs.map((img) => img.previewUrl),
        };
      }),
      options: nextOptions,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-x-0 top-16 bottom-0 z-50 flex items-end justify-center bg-black/30 p-0 backdrop-blur-[2px] sm:inset-0 sm:items-center sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex h-full max-h-full w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl sm:h-[90dvh] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-shrink-0 items-center justify-between gap-3 px-4 pt-4 pb-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#f3f4f6] text-[#163832] transition-colors hover:bg-[#e5e7eb] cursor-pointer"
          >
            <X className="h-4.5 w-4.5" strokeWidth={2.5} />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <h2 className="truncate text-base font-bold text-[#163832]">
              {product.id.startsWith("new-")
                ? title || "Thêm Sản Phẩm"
                : title || product.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleSave}
            aria-label="Lưu thay đổi"
            title="Lưu thay đổi"
            className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#1a1a1a] text-white transition-colors hover:bg-black/85 cursor-pointer"
          >
            <Check className="h-4.5 w-4.5" strokeWidth={2.5} />
          </button>
        </div>

        {/* Scrollable Tabs */}
        <div className="flex flex-shrink-0 items-center justify-start overflow-x-auto border-t border-b border-[#f0efec] px-5 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-6">
          <div className="relative flex flex-shrink-0 items-center gap-1">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 h-9 rounded-full bg-[#1a1a1a] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                width: pillStyle.width || undefined,
                transform: `translateX(${pillStyle.left}px)`,
              }}
            />
            {MODAL_TABS.map((tab, idx) => {
              const isActive = tab.key === activeTab;
              return (
                <button
                  key={tab.key}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`relative z-10 flex h-9 flex-shrink-0 items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? "text-white"
                      : "text-[#526b66] hover:text-[#163832]"
                  }`}
                >
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-[#f3f4f6] p-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:p-6">
          {activeTab === "options" && (
            <div className="space-y-6">
              {product.colors.map((color) => {
                const rows = colorOptions[color.name] ?? [];
                const isColorDisabled = !!disabledColors[color.name];
                return (
                  <div key={color.name}>
                    {/* Color header */}
                    <div
                      className={`flex items-center justify-between gap-3 ${
                        isColorDisabled ? "" : "pb-3"
                      }`}
                    >
                      <div
                        className={`flex items-center gap-2.5 transition-opacity ${
                          isColorDisabled ? "opacity-50" : ""
                        }`}
                      >
                        <span
                          className="h-4 w-4 flex-shrink-0 rounded-full shadow-[inset_0_2px_4px_rgba(0,0,0,0.22)]"
                          style={{
                            backgroundColor: color.hex,
                            backgroundImage: color.swatchImage
                              ? `url(${catalogImage(color.swatchImage)})`
                              : undefined,
                            backgroundSize: "cover",
                          }}
                        />
                        <span className="text-sm font-bold text-[#163832]">
                          {color.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={!isColorDisabled}
                          aria-label={
                            isColorDisabled
                              ? `Bật màu ${color.name}`
                              : `Tắt màu ${color.name}`
                          }
                          title={
                            isColorDisabled
                              ? "Màu đang ẩn"
                              : "Màu đang hiển thị"
                          }
                          onClick={() =>
                            setDisabledColors((prev) => ({
                              ...prev,
                              [color.name]: !prev[color.name],
                            }))
                          }
                          className={`relative inline-flex h-4 w-7 flex-shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer ${
                            isColorDisabled ? "bg-[#d8d5ce]" : "bg-emerald-500"
                          }`}
                        >
                          <span
                            className={`inline-block h-3 w-3 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                              isColorDisabled
                                ? "translate-x-0.5"
                                : "translate-x-[14px]"
                            }`}
                          />
                        </button>

                        {!isColorDisabled && (
                          <button
                            type="button"
                            onClick={() => handleAddOption(color.name)}
                            aria-label={`Thêm phân loại cho màu ${color.name}`}
                            title="Thêm phân loại"
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-[#163832] text-white transition-colors hover:bg-[#1e4d45] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" strokeWidth={2.6} />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Option rows (hidden when color is disabled) */}
                    {!isColorDisabled && (rows.length === 0 ? (
                      <p className="rounded-2xl bg-white py-4 text-center text-xs text-[#888]">
                        Chưa có phân loại cho màu này.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#f0efec] overflow-hidden rounded-2xl bg-white">
                        {rows.map((row, idx) => (
                          <div
                            key={row.uid}
                            draggable
                            onDragStart={(e) => {
                              if (dragHandleUidRef.current !== row.uid) {
                                e.preventDefault();
                                return;
                              }
                              setDragState({ colorName: color.name, index: idx });
                            }}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => handleDrop(color.name, idx)}
                            onDragEnd={() => {
                              dragHandleUidRef.current = null;
                              setDragState(null);
                            }}
                            className={`flex items-center gap-2 p-3 transition-opacity ${
                              dragState?.colorName === color.name &&
                              dragState.index === idx
                                ? "bg-[#fafafa] opacity-60"
                                : ""
                            }`}
                          >
                            <span
                              onMouseDown={() => {
                                dragHandleUidRef.current = row.uid;
                              }}
                              onMouseUp={() => {
                                dragHandleUidRef.current = null;
                              }}
                              onTouchStart={() => {
                                dragHandleUidRef.current = row.uid;
                              }}
                              className="flex w-5 flex-shrink-0 cursor-grab items-center justify-center text-[#aaa] active:cursor-grabbing"
                              title="Kéo để đổi thứ tự"
                            >
                              <GripVertical className="h-4 w-4" />
                            </span>

                            <div className="min-w-0 flex-1 overflow-hidden rounded-2xl bg-[#f3f4f6] divide-y divide-[#e5e7eb]">
                              {/* Row 1: Select / Custom Option */}
                              <div className="flex h-10 items-center gap-2 px-3.5">
                                {row.isCustom ? (
                                  <input
                                    type="text"
                                    value={row.label}
                                    onChange={(e) =>
                                      handleUpdateRow(color.name, row.uid, {
                                        label: e.target.value,
                                      })
                                    }
                                    placeholder="Tên phân loại mới..."
                                    className="h-full min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#163832] outline-none"
                                  />
                                ) : (
                                  <select
                                    value={row.label}
                                    onChange={(e) => {
                                      const nextLabel = e.target.value;
                                      handleUpdateRow(color.name, row.uid, {
                                        label: nextLabel,
                                        desc: getPresetDesc(
                                          nextLabel,
                                          color.name
                                        ),
                                      });
                                    }}
                                    className="-ml-1 h-full min-w-0 flex-1 cursor-pointer bg-transparent text-sm font-semibold text-[#163832] outline-none"
                                  >
                                    {PRESET_OPTIONS.map((opt) => (
                                      <option key={opt.label} value={opt.label}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                )}
                              </div>

                              {/* Row 2: Price */}
                              <label className="flex h-10 cursor-text items-center px-3.5">
                                <span className="relative inline-flex items-center">
                                  <span className="invisible whitespace-pre text-sm font-bold">
                                    {row.priceThousands || "0"}
                                  </span>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    value={row.priceThousands}
                                    onChange={(e) =>
                                      handleUpdateRow(color.name, row.uid, {
                                        priceThousands: formatThousandsInput(
                                          e.target.value
                                        ),
                                      })
                                    }
                                    placeholder="0"
                                    className="absolute inset-0 w-full bg-transparent text-sm font-bold text-[#163832] outline-none"
                                  />
                                </span>
                                <span className="select-none text-sm font-bold text-[#526b66]">
                                  .000
                                </span>
                              </label>

                              {/* Row 3: Desc */}
                              <div className="flex min-h-[40px] items-center px-3.5 py-2.5">
                                <textarea
                                  rows={1}
                                  value={row.desc}
                                  onChange={(e) => {
                                    e.currentTarget.style.height = "auto";
                                    e.currentTarget.style.height = `${e.currentTarget.scrollHeight}px`;
                                    handleUpdateRow(color.name, row.uid, {
                                      desc: e.target.value,
                                    });
                                  }}
                                  placeholder="Mô tả phân loại..."
                                  className="w-full resize-none overflow-hidden bg-transparent text-sm leading-relaxed text-[#526b66] outline-none [field-sizing:content]"
                                />
                              </div>
                            </div>

                            {/* Right Actions: + / List at top, Delete at bottom */}
                            <div className="flex flex-shrink-0 flex-col items-center justify-between self-stretch py-1">
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateRow(color.name, row.uid, {
                                    isCustom: !row.isCustom,
                                    label: !row.isCustom ? "" : "Cũ 98%",
                                    desc: !row.isCustom
                                      ? ""
                                      : getPresetDesc("Cũ 98%", color.name),
                                  })
                                }
                                title={
                                  row.isCustom
                                    ? "Chọn từ danh sách có sẵn"
                                    : "Tạo phân loại mới"
                                }
                                className="flex h-8 w-8 items-center justify-center rounded-full text-[#526b66] transition-colors hover:bg-[#f3f4f6] hover:text-[#163832] cursor-pointer"
                              >
                                {row.isCustom ? (
                                  <List className="h-4 w-4" />
                                ) : (
                                  <Pencil className="h-3.5 w-3.5" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteRow(color.name, row.uid)
                                }
                                aria-label="Xoá phân loại"
                                className="flex h-8 w-8 items-center justify-center rounded-full text-[#999] transition-colors hover:bg-red-50 hover:text-red-500 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === "images" && (
            <div className="space-y-8">
              {product.colors.map((color) => {
                const imgs = colorImages[color.name] ?? [];
                return (
                  <div key={color.name}>
                    <div className="flex items-center justify-between gap-2.5 pb-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-4 w-4 flex-shrink-0 rounded-full shadow-[inset_0_2px_4px_rgba(0,0,0,0.22)]"
                          style={{
                            backgroundColor: color.hex,
                            backgroundImage: color.swatchImage
                              ? `url(${catalogImage(color.swatchImage)})`
                              : undefined,
                            backgroundSize: "cover",
                          }}
                        />
                        <span className="truncate text-sm font-bold text-[#163832]">
                          {color.name}
                        </span>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-dashed border-[#163832] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#163832] transition-colors hover:bg-[#f3f4f6]">
                        <Plus className="h-3.5 w-3.5" />
                        <span>Thêm Ảnh</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleAddImage(color.name, file);
                            }
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                      {imgs.map((img) => (
                        <div
                          key={img.uid}
                          className="group relative flex flex-col overflow-hidden rounded-2xl bg-white p-2"
                        >
                          <label className="relative flex aspect-square w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl bg-[#f3f4f6] p-1.5">
                            <StoreImage
                              src={img.previewUrl}
                              alt={img.fileName}
                              className="h-full w-full object-contain"
                            />
                            <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-[10px] font-bold text-white opacity-0 transition-opacity group-hover:opacity-100">
                              Đổi Ảnh
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleReplaceImage(color.name, img.uid, file);
                                }
                                e.target.value = "";
                              }}
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() => handleDeleteImage(color.name, img.uid)}
                            aria-label={`Xoá ${img.fileName}`}
                            title="Xoá ảnh"
                            className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-white/95 text-[#526b66] shadow-sm transition-colors hover:bg-red-500 hover:text-white cursor-pointer"
                          >
                            <X className="h-3 w-3" strokeWidth={2.5} />
                          </button>

                          <p className="mt-1.5 truncate text-center text-[10px] font-semibold text-[#526b66]">
                            {img.fileName}
                          </p>
                        </div>
                      ))}

                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === "info" && (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl bg-white divide-y divide-[#e5e7eb]">
                <div className="grid grid-cols-1 divide-y divide-[#e5e7eb] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                  <div className="px-4 py-3">
                    <label className="block text-xs font-bold capitalize text-[#526b66]">
                      Loại
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="-ml-1 mt-1 w-full cursor-pointer bg-transparent text-sm font-semibold text-[#163832] outline-none"
                    >
                      {GEAR_CATE.map((cat) => (
                        <option key={cat.handle} value={cat.title}>
                          {cat.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="px-4 py-3">
                    <label className="block text-xs font-bold capitalize text-[#526b66]">
                      Thương Hiệu
                    </label>
                    <select
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      className="-ml-1 mt-1 w-full cursor-pointer bg-transparent text-sm font-semibold text-[#163832] outline-none"
                    >
                      {[
                        ...brandOptions,
                        ...(brandOptions.some((option) => option.label === product.model)
                          ? []
                          : [{ label: product.model, slug: product.collectionHandle || product.model }]),
                      ].map((option) => (
                        <option key={option.slug} value={option.label}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-bold capitalize text-[#526b66]">
                      Tên Sản Phẩm
                    </label>
                    <span className="max-w-[60%] truncate rounded-full bg-[#f3f4f6] px-2.5 py-0.5 text-[11px] font-bold text-[#163832]">
                      /{handle || "—"}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      const next = e.target.value;
                      setTitle(next);
                      setHandle(toSlug(next));
                    }}
                    placeholder="Nhập tên sản phẩm..."
                    className="mt-1 w-full bg-transparent text-sm font-semibold text-[#163832] outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 divide-x divide-[#e5e7eb]">
                  <div className="px-4 py-3">
                    <label className="block text-xs font-bold capitalize text-[#526b66]">
                      Kết Nối
                    </label>
                    <select
                      value={connectionType}
                      onChange={(e) => setConnectionType(e.target.value)}
                      className="-ml-1 mt-1 w-full cursor-pointer bg-transparent text-sm font-semibold text-[#163832] outline-none"
                    >
                      <option value="Có Dây">Có Dây</option>
                      <option value="Không Dây">Không Dây</option>
                      <option value="Bluetooth">Bluetooth</option>
                      <option value="Không Dây Bolt">Không Dây Bolt</option>
                    </select>
                  </div>
                  <div className="px-4 py-3">
                    <label className="block text-xs font-bold capitalize text-[#526b66]">
                      Hình Thức
                    </label>
                    <select
                      value={conditionType}
                      onChange={(e) => setConditionType(e.target.value)}
                      className="-ml-1 mt-1 w-full cursor-pointer bg-transparent text-sm font-semibold text-[#163832] outline-none"
                    >
                      <option value="Cũ">Cũ</option>
                      <option value="Mới">Mới</option>
                      <option value="Cũ & Mới">Cũ & Mới</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 divide-y divide-[#e5e7eb] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                  <div className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <label className="block text-xs font-bold capitalize text-[#526b66]">
                        Bảo Hành
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setIsCustomWarranty((v) => !v);
                          if (isCustomWarranty) setWarrantyVal("3 Tháng");
                        }}
                        title={
                          isCustomWarranty
                            ? "Chọn từ danh sách có sẵn"
                            : "Tự nhập bảo hành"
                        }
                        className="flex h-5 w-5 items-center justify-center rounded-full bg-[#f3f4f6] text-[#526b66] transition-colors hover:bg-[#e5e7eb] hover:text-[#163832] cursor-pointer"
                      >
                        {isCustomWarranty ? (
                          <List className="h-2.5 w-2.5" />
                        ) : (
                          <Pencil className="h-2.5 w-2.5" />
                        )}
                      </button>
                    </div>
                    {isCustomWarranty ? (
                      <input
                        type="text"
                        value={warrantyVal}
                        onChange={(e) => setWarrantyVal(e.target.value)}
                        placeholder="Ví dụ: 6 Tháng..."
                        className="mt-1 w-full bg-transparent text-sm font-semibold text-[#163832] outline-none"
                      />
                    ) : (
                      <select
                        value={warrantyVal}
                        onChange={(e) => setWarrantyVal(e.target.value)}
                        className="-ml-1 mt-1 w-full cursor-pointer bg-transparent text-sm font-semibold text-[#163832] outline-none"
                      >
                        <option value="1 Tháng">1 Tháng</option>
                        <option value="3 Tháng">3 Tháng</option>
                      </select>
                    )}
                  </div>
                  <div className="px-4 py-3">
                    <label className="block text-xs font-bold capitalize text-[#526b66]">
                      Tuỳ Chỉnh
                    </label>
                    <select
                      value={customSpec}
                      onChange={(e) => setCustomSpec(e.target.value)}
                      className="-ml-1 mt-1 w-full cursor-pointer bg-transparent text-sm font-semibold text-[#163832] outline-none"
                    >
                      <option value="Không">Không</option>
                      <option value="Mod Slient">Mod Slient</option>
                      <option value="Không Kèm USB Bolt">
                        Không Kèm USB Bolt
                      </option>
                      <option value="Kèm USB Bolt">Kèm USB Bolt</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl bg-white divide-y divide-[#e5e7eb]">
                <div className="px-4 py-3">
                  <label className="block text-xs font-bold capitalize text-[#526b66]">
                    Tính Năng
                  </label>
                  <div className="mt-1.5 space-y-2">
                    {featuresList.map((feat, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <Check
                          className="h-4 w-4 flex-shrink-0 text-[#163832]"
                          strokeWidth={2.5}
                        />
                        <input
                          ref={(el) => {
                            featureInputRefs.current[idx] = el;
                          }}
                          type="text"
                          value={feat}
                          onChange={(e) => {
                            const next = [...featuresList];
                            next[idx] = e.target.value;
                            setFeaturesList(next);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              const next = [...featuresList];
                              next.splice(idx + 1, 0, "");
                              setFeaturesList(next);
                              setTimeout(() => {
                                featureInputRefs.current[idx + 1]?.focus();
                              }, 0);
                            } else if (
                              e.key === "Backspace" &&
                              !feat &&
                              featuresList.length > 1
                            ) {
                              e.preventDefault();
                              const next = featuresList.filter(
                                (_, i) => i !== idx
                              );
                              setFeaturesList(next);
                              setTimeout(() => {
                                featureInputRefs.current[
                                  Math.max(0, idx - 1)
                                ]?.focus();
                              }, 0);
                            }
                          }}
                          placeholder="Nhập tính năng"
                          className="w-full bg-transparent text-sm leading-relaxed text-[#163832] outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="px-4 py-3">
                  <label className="block text-xs font-bold capitalize text-[#526b66]">
                    Mô Tả
                  </label>
                  <textarea
                    rows={1}
                    value={descriptionText}
                    onChange={(e) => {
                      e.currentTarget.style.height = "auto";
                      e.currentTarget.style.height = `${e.currentTarget.scrollHeight}px`;
                      setDescriptionText(e.target.value);
                    }}
                    placeholder="Nhập mô tả sản phẩm"
                    className="mt-1.5 w-full resize-none overflow-hidden bg-transparent text-sm leading-relaxed text-[#163832] outline-none [field-sizing:content]"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
