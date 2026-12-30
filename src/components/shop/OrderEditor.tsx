"use client";

import { useState, useRef, useEffect, type ReactNode } from "react";
import { OrderAddress, splitAddress } from "./OrderAddress";
import { OrderSelect } from "./OrderSelect";
import { initialDraft, saveOrder } from "./orderMutations";
import { ListSkeleton } from "./ShopSkeleton";
import {
  Check,
  ChevronLeft,
  Loader2,
  Minus,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  formatPrice as money,
  getWarrantyOptions,
  isWarrantyAvailable,
  type Product,
} from "@/data/products";
import { StoreImage, catalogImage } from "@/components/ui/StoreImage";
import { GearGlyph } from "@/components/ui/GearGlyph";
import { Price } from "@/components/ui/Price";
import { GEAR_CATE } from "@/data/collections";
import { matchesCategory } from "@/lib/product-category";
import { useProducts } from "@/hooks/useProducts";
import {
  draftError,
  itemsTotal,
  orderDraftTotal,
  stages,
  type OrderDraft,
  type Stage,
  type Payment,
} from "@/lib/shop-orders";
import type { ShopOrder } from "@/lib/shop-orders-cache";
import type { OrderItemPayload as Line } from "@/lib/order-types";

const field =
  "block w-full min-w-0 rounded-xl border border-[#e6e1d8] bg-white px-3 py-2.5 text-base font-medium text-[#163832] outline-none focus:border-[#4ba89b] read-only:bg-[#f7f7f5] sm:text-sm";
const action =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#163832] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#27554d] disabled:opacity-50";
const circle =
  "grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-[#f3f4f6] hover:bg-[#e9edeb]";
const scrollBody =
  "min-h-0 min-w-0 flex-auto overflow-y-auto overscroll-y-contain";
const row = "flex items-center justify-between gap-3";
const tabs = ["Khách Hàng", "Sản Phẩm", "Thanh Toán", "Mã Đơn"];
const methods: Payment[] = ["Chuyển Khoản", "COD", "Thanh Toán Một Phần"];
export function orderTime(iso?: string) {
  if (!iso || Number.isNaN(Date.parse(iso))) return "Chưa ghi nhận";
  return new Date(iso).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
function Dialog({
  title,
  description,
  fullHeight = false,
  children,
  close,
  back,
  save,
  busy = false,
}: {
  title: string;
  description?: string;
  fullHeight?: boolean | "all";
  children: ReactNode;
  close: () => void;
  back?: () => void;
  save?: () => void;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) (back ?? close)();
      }}
      className={
        "fixed inset-0 m-auto max-h-[92dvh] flex-col text-sm open:flex w-[calc(100%-1.5rem)] max-w-xl overflow-hidden rounded-3xl bg-white p-0 text-[#163832] shadow-xl backdrop:bg-black/35" +
        (fullHeight === "all"
          ? " h-[92dvh]"
          : fullHeight
            ? " md:h-[92dvh]"
            : "")
      }
    >
      <header className={row + " shrink-0 border-b border-[#f0efec] p-4"}>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={busy}
            className={circle}
            aria-label={back ? "Quay lại" : "Đóng"}
            onClick={back ?? close}
          >
            {back ? <ChevronLeft size={20} /> : <X size={18} />}
          </button>
        </div>
        <div className="min-w-0 flex-1 text-center">
          <h2 className="truncate text-base font-bold">{title}</h2>
          {description && (
            <p className="mt-0.5 text-xs font-medium text-[#627873] tabular-nums">
              {description}
            </p>
          )}
        </div>
        {save ? (
          <button
            type="button"
            disabled={busy}
            aria-label="Lưu đơn hàng"
            title="Lưu đơn hàng"
            onClick={save}
            className="grid size-9 cursor-pointer place-items-center rounded-full bg-[#1a1a1a] text-white"
          >
            {busy ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Check size={18} />
            )}
          </button>
        ) : (
          <span className="size-9" />
        )}
      </header>
      {children}
    </dialog>
  );
}
function Amount({
  label,
  value,
  onChange,
}: {
  label: string;

  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label>
      <input
        inputMode="numeric"
        aria-label={label}
        className={field}
        placeholder={label}
        value={value === 0 ? "" : value.toLocaleString("vi-VN")}
        onFocus={(e) => e.target.select()}
        onChange={(e) =>
          onChange(Number(e.target.value.replace(/\D/g, "").slice(0, 12)))
        }
      />
    </label>
  );
}
function availableOrderColors(p: Product) {
  return p.colors.filter(
    (c) =>
      !c.disabled &&
      (!p.options?.length ||
        p.options.some(
          (o) => !o.availableColors || o.availableColors.includes(c.name),
        )),
  );
}
function fromCatalog(
  p: Product,
  color = availableOrderColors(p)[0]?.name ?? "",
  option?: string,
): Line {
  const options =
    p.options?.filter(
      (o) => !o.availableColors || o.availableColors.includes(color),
    ) ?? [];
  const selected = options.find((o) => o.label === option) ?? options[0];
  const price = selected?.price ?? p.price;
  return {
    id: selected ? p.id + "-" + selected.label : p.id,
    handle: p.handle,
    model: p.model,
    title: p.title,
    color,
    option: selected?.label,
    warranty:
      getWarrantyOptions(p).find((w) =>
        isWarrantyAvailable(w, color, selected?.label),
      )?.label ?? "",
    image: p.colors.find((c) => c.name === color)?.image ?? "",
    quantity: 1,
    price,
    subtotal: price,
  };
}
function useSlidingTabPill(activeIndex: number, count: number) {
  const tabNavRef = useRef<HTMLElement>(null);
  const tabPillRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    const active = tabRefs.current[activeIndex];
    const pill = tabPillRef.current;
    const nav = tabNavRef.current;
    if (!active || !pill || !nav) return;
    const measure = () => {
      if (!active.offsetWidth) return;
      const first = pill.style.visibility !== "visible";
      if (first) pill.style.transition = "none";
      pill.style.width = `${active.offsetWidth}px`;
      pill.style.transform = `translateX(${active.offsetLeft}px)`;
      pill.style.visibility = "visible";
      if (first) {
        // Paint the initial selection in place, then animate subsequent changes.
        pill.getBoundingClientRect();
        pill.style.removeProperty("transition");
      }
      const bounds = nav.getBoundingClientRect();
      const target = active.getBoundingClientRect();
      const delta =
        target.left < bounds.left + 8
          ? target.left - bounds.left - 16
          : target.right > bounds.right - 8
            ? target.right - bounds.right + 16
            : 0;
      if (delta)
        nav.scrollBy({
          left: delta,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "instant"
            : "smooth",
        });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    for (const button of tabRefs.current) if (button) observer.observe(button);
    return () => observer.disconnect();
  }, [activeIndex, count]);
  return { tabNavRef, tabPillRef, tabRefs };
}

function ProductPicker({
  products,
  isFetching,
  choose,
  categoryIndex,
  setCategoryIndex,
}: {
  products: Product[];
  isFetching: boolean;
  choose: (product: Product) => void;
  categoryIndex: number;
  setCategoryIndex: (index: number) => void;
}) {
  const { tabNavRef, tabPillRef, tabRefs } = useSlidingTabPill(
    categoryIndex,
    GEAR_CATE.length,
  );
  const category = GEAR_CATE[categoryIndex];
  const matches = products.filter((p) =>
    matchesCategory(p, category.handle, category.title),
  );
  return (
    <>
      <nav
        ref={tabNavRef}
        aria-label="Danh mục sản phẩm"
        className="no-scrollbar flex shrink-0 overflow-x-auto border-b border-[#f0efec] px-4 py-3"
      >
        <div className="relative flex shrink-0 items-center gap-1">
          <div
            ref={tabPillRef}
            aria-hidden="true"
            className="pointer-events-none invisible absolute inset-y-0 left-0 rounded-full bg-[#f0efec] transition-[width,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          />
          {GEAR_CATE.map((cat, index) => (
            <button
              key={cat.handle}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              aria-pressed={categoryIndex === index}
              onClick={() => setCategoryIndex(index)}
              className={`relative z-10 flex h-[34px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-colors duration-300 sm:h-[40px] sm:gap-2 sm:px-4 sm:text-sm ${categoryIndex === index ? "text-[#163832]" : "text-[#526b66] opacity-70 hover:opacity-100"}`}
            >
              <GearGlyph
                name={cat.icon}
                className="h-3.5 w-3.5 shrink-0 sm:h-4.5 sm:w-4.5"
              />
              {cat.title}
            </button>
          ))}
        </div>
      </nav>
      <div
        key={category.handle}
        className={scrollBody + " px-5 pb-5 pt-3 font-semibold sm:px-6 sm:pt-4"}
      >
        {isFetching && !products.length ? (
          <ListSkeleton />
        ) : matches.length === 0 ? (
          <p className="text-[#627873]">Không có sản phẩm.</p>
        ) : (
          <div className="divide-y divide-[#f0efec]">
            {matches.map((p) => (
              <button
                key={p.id}
                type="button"
                className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-[#f7f7f5]"
                onClick={() => choose(p)}
              >
                <StoreImage
                  src={
                    (p.colors.find((c) => !c.disabled) ?? p.colors[0])?.image
                  }
                  alt=""
                  className="size-12 shrink-0 rounded-lg bg-[#f7f7f5] object-contain p-1"
                />
                <span className="min-w-0 flex-1">{p.title}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
const variantChip = (active: boolean, disabled = false) =>
  "rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors duration-300 " +
  (disabled
    ? "cursor-not-allowed border-[#e5e5e3] text-[#999999] line-through"
    : active
      ? "cursor-pointer border-[#163832] bg-[#163832] text-white"
      : "cursor-pointer border-[#e5e5e3] bg-white text-[#163832] hover:border-[#4ba89b]");
function OrderVariantPicker({
  product,
  line,
  update,
}: {
  product: Product;
  line: Line;
  update: (fields: Partial<Line>) => void;
}) {
  const options = product.options ?? [];
  const warranties = getWarrantyOptions(product);
  const available = (
    option: NonNullable<Product["options"]>[number],
    color: string,
  ) => !option.availableColors || option.availableColors.includes(color);
  const colors = availableOrderColors(product);
  const activeColor = product.colors.find((c) => c.name === line.color);
  const activeOption = options.find((o) => o.label === line.option);
  function selectVariant(color: string, preferred?: string) {
    const valid = options.filter((o) => available(o, color));
    const chosen = valid.find((o) => o.label === preferred) ?? valid[0];
    if (options.length && !chosen) return;
    const warranty =
      warranties.find(
        (w) =>
          w.label === line.warranty &&
          isWarrantyAvailable(w, color, chosen?.label),
      ) ?? warranties.find((w) => isWarrantyAvailable(w, color, chosen?.label));
    update({
      color,
      option: chosen?.label,
      warranty: warranty?.label ?? "",
      id: chosen ? product.id + "-" + chosen.label : product.id,
      image: colors.find((c) => c.name === color)?.image ?? line.image,
      ...(chosen?.label !== line.option
        ? { price: chosen?.price ?? product.price }
        : {}),
    });
  }
  return (
    <>
      <div className="flex items-center gap-3.5">
        <StoreImage
          src={activeColor?.image ?? line.image}
          alt={line.title}
          className="size-16 shrink-0 rounded-2xl bg-[#f7f7f5] object-contain p-1.5"
        />
        <div className="min-w-0 flex-1">
          <h3 className="flex flex-wrap items-center gap-1.5 text-base font-black text-[#163832]">
            {product.custom?.toLowerCase().includes("mod-slient") ||
            line.title.includes("Mod Slient") ? (
              <>
                <span>{line.title.replace(" Mod Slient", "")}</span>
                <span className="rounded-full bg-[#163832] px-2.5 py-0.5 text-xs font-bold text-white">
                  Mod Slient
                </span>
              </>
            ) : (
              <span>{line.title}</span>
            )}
          </h3>
          <p className="mt-0.5 text-sm font-semibold">
            <Price value={line.price} />
          </p>
        </div>
      </div>
      {product.colors.length > 0 && (
        <div className="border-t border-[#e6e1d8] pt-4">
          <p className="text-xs font-semibold text-[#526b66]">
            Màu Sắc :{" "}
            <span className="text-[#163832]">{line.color || "Hết hàng"}</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3.5 py-1 pl-1.5">
            {colors.map((c) => {
              return (
                <button
                  key={c.name}
                  type="button"
                  aria-label={c.name}
                  title={c.name}
                  aria-pressed={line.color === c.name}
                  onClick={() => selectVariant(c.name, line.option)}
                  className={`size-6 rounded-full shadow-[inset_0_2px_4px_rgba(0,0,0,0.22)] bg-cover bg-center transition-transform ${line.color === c.name ? "scale-110 ring-2 ring-[#163832] ring-offset-2" : "hover:scale-105"} cursor-pointer`}
                  style={{
                    backgroundColor: c.hex,
                    backgroundImage: c.swatchImage
                      ? `url(${catalogImage(c.swatchImage)})`
                      : undefined,
                  }}
                />
              );
            })}
            {colors.length === 0 && (
              <span className="text-xs text-[#627873]">
                Không còn màu nào trong kho.
              </span>
            )}
          </div>
        </div>
      )}
      {(options.length > 0 || line.option) && (
        <div>
          <p className="text-xs font-semibold text-[#526b66]">Phân Loại</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {options.map((o) => (
              <button
                key={o.label}
                type="button"
                aria-pressed={line.option === o.label}
                disabled={!available(o, line.color)}
                className={variantChip(
                  line.option === o.label,
                  !available(o, line.color),
                )}
                onClick={() => selectVariant(line.color, o.label)}
              >
                {o.label}
              </button>
            ))}
            {!activeOption && line.option && (
              <span className={variantChip(true)}>{line.option}</span>
            )}
          </div>
        </div>
      )}
      <div>
        <p className="text-xs font-semibold text-[#526b66]">Bảo Hành</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {warranties.map((w) => {
            const disabled = !isWarrantyAvailable(w, line.color, line.option);
            return (
              <button
                key={w.label}
                type="button"
                disabled={disabled}
                aria-pressed={line.warranty === w.label}
                className={variantChip(line.warranty === w.label, disabled)}
                onClick={() => update({ warranty: w.label })}
              >
                {w.label}
              </button>
            );
          })}
          {line.warranty &&
            !warranties.some((w) => w.label === line.warranty) && (
              <span className={variantChip(true)}>{line.warranty}</span>
            )}
        </div>
      </div>
    </>
  );
}
function LineEditor({
  initial,
  close,
  commit,
}: {
  initial?: Line;
  close: () => void;
  commit: (v: Line) => void;
}) {
  const { products, isFetching } = useProducts({ includeHidden: true });
  const [line, setLine] = useState(initial);
  const [categoryIndex, setCategoryIndex] = useState(0);
  const product = products.find((p) => p.handle === line?.handle);
  function update(fields: Partial<Line>) {
    if (line) setLine({ ...line, ...fields });
  }
  return (
    <Dialog
      title={line?.title || (initial ? "Sửa Sản Phẩm" : "Thêm Sản Phẩm")}
      close={close}
      back={line ? () => setLine(undefined) : undefined}
      fullHeight="all"
    >
      {!line ? (
        <ProductPicker
          products={products}
          isFetching={isFetching}
          choose={(p) => setLine(fromCatalog(p))}
          categoryIndex={categoryIndex}
          setCategoryIndex={setCategoryIndex}
        />
      ) : (
        <>
          <div className={scrollBody + " space-y-4 p-5 font-semibold"}>
            {product ? (
              <OrderVariantPicker
                product={product}
                line={line}
                update={update}
              />
            ) : (
              <>
                <div className={row}>
                  <input
                    aria-label="Tên sản phẩm"
                    placeholder="Tên sản phẩm"
                    maxLength={240}
                    className={field}
                    value={line.title}
                    onChange={(e) => update({ title: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    aria-label="Màu"
                    placeholder="Màu"
                    className={field}
                    value={line.color}
                    onChange={(e) => update({ color: e.target.value })}
                  />
                  <input
                    aria-label="Phân loại"
                    placeholder="Phân loại"
                    className={field}
                    value={line.option ?? ""}
                    onChange={(e) => update({ option: e.target.value })}
                  />
                  <input
                    aria-label="Bảo hành"
                    placeholder="Bảo hành"
                    className={field}
                    value={line.warranty}
                    onChange={(e) => update({ warranty: e.target.value })}
                  />
                </div>
              </>
            )}
            {!product && (
              <Amount
                label="Đơn giá (đ)"
                value={line.price}
                onChange={(price) => update({ price })}
              />
            )}
          </div>
          <footer
            className={
              row +
              " shrink-0 border-t border-[#f0efec] bg-white px-5 pt-3 pb-5"
            }
          >
            <div
              role="group"
              aria-label="Số lượng"
              className="flex w-32 shrink-0 items-center justify-between rounded-full border border-[#e6e1d8] bg-white p-1"
            >
              <button
                type="button"
                aria-label="Giảm số lượng"
                disabled={line.quantity <= 1}
                onClick={() =>
                  update({ quantity: Math.max(1, line.quantity - 1) })
                }
                className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full bg-[#f3f4f6] hover:bg-[#e5e7eb] disabled:cursor-default disabled:opacity-40"
              >
                <Minus size={16} />
              </button>
              <output
                aria-label="Số lượng"
                aria-live="polite"
                className="min-w-0 px-2 text-center text-sm font-semibold tabular-nums"
              >
                {line.quantity}
              </output>
              <button
                type="button"
                aria-label="Tăng số lượng"
                disabled={line.quantity >= 99}
                onClick={() =>
                  update({ quantity: Math.min(99, line.quantity + 1) })
                }
                className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full bg-[#f3f4f6] hover:bg-[#e5e7eb] disabled:cursor-default disabled:opacity-40"
              >
                <Plus size={16} />
              </button>
            </div>
            <button
              type="button"
              className={action + " shrink-0 whitespace-nowrap"}
              disabled={
                !line.title.trim() ||
                (!!product?.colors.length &&
                  !availableOrderColors(product).some(
                    (c) => c.name === line.color,
                  ) &&
                  !(
                    initial &&
                    initial.handle === line.handle &&
                    initial.color === line.color
                  )) ||
                line.quantity < 1 ||
                line.quantity > 99 ||
                !Number.isInteger(line.quantity)
              }
              onClick={() =>
                commit({
                  ...line,
                  title: line.title.trim(),
                  subtotal: line.price * line.quantity,
                })
              }
            >
              {initial ? "Cập nhật" : "Thêm Sản Phẩm"}
            </button>
          </footer>
        </>
      )}
    </Dialog>
  );
}

export function OrderEditor({
  item,
  stage,
  shippingRequested = false,
  onClose,
  onSaved,
}: {
  item: ShopOrder | null;
  stage: Stage;
  shippingRequested?: boolean;
  onClose: () => void;
  onSaved: (stage: Stage) => void;
}) {
  const [draft, setDraft] = useState(() => ({
    ...initialDraft(item),
    stage: item ? stage : stages[0],
  }));
  // Retain old multiline notes without changing editor type while typing.
  const [multilineNote] = useState(() => /[\r\n]/.test(draft.note ?? ""));
  const [editedAddress, setEditedAddress] =
    useState<ReturnType<typeof splitAddress>>();
  const address =
    editedAddress ??
    (item
      ? splitAddress(draft.address)
      : { street: "", ward: "", province: "Thành phố Hồ Chí Minh" });
  const [tab, setTab] = useState(shippingRequested ? 3 : 0);
  const { tabNavRef, tabPillRef, tabRefs } = useSlidingTabPill(
    tab,
    item ? 4 : 3,
  );
  const initialShippingCode = item?.shippingCode ?? "";
  const [shippingCode, setShippingCode] = useState(initialShippingCode);
  const [editing, setEditing] = useState<number>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const subtotal = itemsTotal(draft.items);
  const total = orderDraftTotal(draft);
  const cod = draft.paymentMethod === "COD";
  const full = draft.paymentMethod === "Chuyển Khoản";
  function update(fields: Partial<OrderDraft>) {
    setError("");
    const next = { ...draft, ...fields };
    if (next.paymentMethod !== "Chuyển Khoản") next.shippingSupport = 0;
    const total = orderDraftTotal(next);
    if (next.paymentMethod === "Chuyển Khoản") next.paidAmount = total;
    else if (
      fields.paymentMethod === "COD" ||
      (cod && fields.shippingFee !== undefined)
    )
      next.paidAmount = next.shippingFee;
    else if (
      fields.paymentMethod === "Thanh Toán Một Phần" &&
      (draft.paymentMethod === "Chuyển Khoản" || draft.paidAmount === total)
    )
      next.paidAmount = 0;
    setDraft(next);
  }
  async function save() {
    if (busy) return;
    if (
      (!item || editedAddress) &&
      (!address.province || !address.ward || !address.street.trim())
    ) {
      setTab(0);
      setError("Vui lòng chọn tỉnh/thành phố, phường/xã và nhập địa chỉ.");
      return;
    }
    const code = shippingCode.trim();
    const codeChanged = code !== initialShippingCode;
    const enteringShipping =
      shippingRequested ||
      (stage === "Đang Xử Lí" && !!code && (codeChanged || tab === 3));
    if (
      item &&
      (shippingRequested || codeChanged || enteringShipping) &&
      item.shippingCode === undefined
    ) {
      setTab(3);
      setError(
        "Chưa đồng bộ cột Mã Đơn. Vui lòng làm mới danh sách rồi thử lại.",
      );
      return;
    }
    if (
      (shippingRequested || (stage === "Đang Vận Chuyển" && codeChanged)) &&
      !code
    ) {
      setTab(3);
      setError("Vui lòng nhập mã đơn.");
      return;
    }
    const order = editedAddress
      ? {
          ...draft,
          address: [address.street.trim(), address.ward, address.province].join(
            ", ",
          ),
        }
      : draft;
    const nextOrder: OrderDraft = {
      ...order,
      stage: enteringShipping ? "Đang Vận Chuyển" : order.stage,
      ...(item && (codeChanged || enteringShipping)
        ? {
            shippingCode: code,
            expectedShippingCode: initialShippingCode,
          }
        : {}),
    };
    const problem = draftError(nextOrder);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await saveOrder(item, nextOrder);
      onSaved(nextOrder.stage);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể lưu đơn hàng.");
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={item ? "Sửa Đơn Hàng" : "Thêm Đơn Hàng"}
      fullHeight
      description={
        item
          ? item.orderId + " - " + orderTime(item.receipt?.order.createdAt)
          : undefined
      }
      close={onClose}
      save={save}
      busy={busy}
    >
      <nav
        ref={tabNavRef}
        className="no-scrollbar flex shrink-0 overflow-x-auto border-b border-[#f0efec] px-4 py-3"
      >
        <div className="relative flex shrink-0 items-center gap-1">
          <div
            ref={tabPillRef}
            aria-hidden="true"
            className="pointer-events-none invisible absolute inset-y-0 left-0 rounded-full bg-[#1a1a1a] transition-[width,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          />
          {(item ? tabs : tabs.slice(0, 3)).map((t, i) => (
            <button
              key={t}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              aria-pressed={tab === i}
              className={
                "relative z-10 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3 py-2 text-xs font-semibold transition-colors duration-300 motion-reduce:transition-none sm:px-4 sm:text-sm " +
                (tab === i
                  ? "text-white"
                  : "text-[#627873] hover:text-[#163832]")
              }
              onClick={() => setTab(i)}
            >
              {t}
            </button>
          ))}
        </div>
      </nav>
      {/* Keep scrolling on a normal flex item, outside the native fieldset. */}
      <div key={tab} className={scrollBody}>
        <fieldset
          disabled={busy}
          className="min-w-0 space-y-4 px-5 pt-3 pb-5 font-semibold sm:px-6 sm:pt-4 sm:pb-6"
        >
          {tab === 0 ? (
            <>
              <label className="block">
                <input
                  aria-label="Tên Khách Hàng"
                  placeholder="Tên Khách Hàng"
                  className={field}
                  maxLength={120}
                  value={draft.customerName}
                  onChange={(e) => update({ customerName: e.target.value })}
                />
              </label>
              <label className="block">
                <input
                  aria-label="Số Điện Thoại"
                  placeholder="Số Điện Thoại"
                  className={field}
                  type="tel"
                  maxLength={10}
                  value={draft.phone}
                  onChange={(e) =>
                    update({ phone: e.target.value.replace(/\D/g, "") })
                  }
                />
              </label>
              <OrderAddress
                field={field}

                value={address}
                onChange={(next) => {
                  setError("");
                  setEditedAddress(next);
                }}
              />
              <label className="block">
                {!multilineNote ? (
                  <input
                    className={field}
                    placeholder="Ghi Chú"
                    aria-label="Ghi Chú"
                    maxLength={1000}
                    value={draft.note ?? ""}
                    onChange={(e) => update({ note: e.target.value })}
                  />
                ) : (
                  <textarea
                    className={field + " resize-none"}
                    rows={1}
                    aria-label="Ghi Chú"
                    placeholder="Ghi Chú"
                    maxLength={1000}
                    value={draft.note ?? ""}
                    onChange={(e) => update({ note: e.target.value })}
                  />
                )}
              </label>
            </>
          ) : tab === 1 ? (
            <>
              <div
                className={
                  row +
                  (draft.items.length ? " border-b border-[#f0efec] pb-3" : "")
                }
              >
                <div>
                  <p className="text-xs font-medium text-[#627873]">
                    Tổng Tiền
                  </p>
                  <p className="mt-0.5 text-sm font-semibold tabular-nums text-[#163832]">
                    {money(subtotal)}
                  </p>
                </div>
                <button
                  className={action}
                  type="button"
                  onClick={() => setEditing(draft.items.length)}
                >
                  <Plus size={16} />
                  Thêm
                </button>
              </div>
              {item && !item.receipt && (
                <p className="whitespace-pre-line text-xs text-amber-700">
                  Kiểm tra và nhập lại sản phẩm từ đơn cũ trước khi lưu.{"\n"}
                  {item.row[1]}
                </p>
              )}
              {draft.items.map((line, i) => (
                <div
                  key={i}
                  className={
                    row +
                    " border-b border-[#f0efec] pb-4 last:border-b-0 last:pb-0"
                  }
                >
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                    onClick={() => setEditing(i)}
                  >
                    <StoreImage
                      src={line.image}
                      alt=""
                      className="size-12 shrink-0 rounded-xl bg-[#f7f7f5] object-contain p-1"
                    />
                    <span className="min-w-0 wrap-anywhere">
                      {line.title} × {line.quantity}
                      <span className="block text-xs font-medium text-[#627873]">
                        {[line.color, line.option, line.warranty]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      {money(line.price)}
                    </span>
                  </button>
                  <button
                    type="button"
                    className={circle}
                    aria-label={"Sửa " + line.title}
                    onClick={() => setEditing(i)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className={circle + " text-red-600"}
                    aria-label={"Xóa " + line.title}
                    onClick={() =>
                      update({
                        items: draft.items.filter((_, idx) => idx !== i),
                      })
                    }
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </>
          ) : tab === 3 ? (
            <label className="block">
              <input
                aria-label="Mã Đơn"
                className={field}
                maxLength={120}
                autoComplete="off"
                placeholder="Nhập mã đơn"
                value={shippingCode}
                onChange={(e) => {
                  setShippingCode(e.target.value);
                  setError("");
                }}
              />
            </label>
          ) : (
            <>
              <label className="block">
                <OrderSelect
                  aria-label="Phương thức"
                  value={draft.paymentMethod}
                  onChange={(e) =>
                    update({ paymentMethod: e.target.value as Payment })
                  }
                >
                  {methods.map((t) => (
                    <option key={t} value={t}>
                      {t === "Thanh Toán Một Phần"
                        ? "Chuyển Khoản Một Phần"
                        : t}
                    </option>
                  ))}
                </OrderSelect>
              </label>
              <input
                className={field}
                aria-label="Đơn Hàng"
                readOnly
                value={`Đơn Hàng : ${money(subtotal)}`}
              />
              <div className="grid grid-cols-1 gap-3">
                <Amount
                  label="Phí Ship (đ)"

                  value={draft.shippingFee}
                  onChange={(shippingFee) => update({ shippingFee })}
                />
                {full && (
                  <Amount
                    label="Hỗ Trợ Ship (đ)"
                    value={draft.shippingSupport ?? 0}
                    onChange={(shippingSupport) => update({ shippingSupport })}
                  />
                )}
                {full && (
                  <input
                    className={field}
                    aria-label="Tổng Thanh Toán"
                    readOnly
                    value={`Tổng Thanh Toán : ${money(total)}`}
                  />
                )}
                {cod ? (
                  <input
                    className={field}
                    aria-label="Cọc Phí Ship"
                    readOnly
                    value={`Cọc Phí Ship : ${money(draft.paidAmount)}`}
                  />
                ) : (
                  !full && (
                    <Amount
                      label="Thanh Toán Trước (đ)"
                      value={draft.paidAmount}
                      onChange={(paidAmount) => update({ paidAmount })}
                    />
                  )
                )}
                {!full && (
                  <input
                    className={field}
                    aria-label="Thu COD"
                    readOnly
                    value={`Thu COD : ${money(total - draft.paidAmount)}`}
                  />
                )}
              </div>
            </>
          )}
        </fieldset>
      </div>
      {error && (
        <p role="alert" className="shrink-0 px-5 pb-4 font-medium text-red-600">
          {error}
        </p>
      )}
      {editing !== undefined && (
        <LineEditor
          initial={draft.items[editing]}

          close={() => setEditing(undefined)}
          commit={(line) => {
            const items = [...draft.items];
            items[editing] = line;
            update({ items });
            setEditing(undefined);
          }}
        />
      )}
    </Dialog>
  );
}
