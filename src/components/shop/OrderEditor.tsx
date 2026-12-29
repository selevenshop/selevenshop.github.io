"use client";

import { useState, useRef, useEffect, type ReactNode } from "react";
import { ListSkeleton } from "./ShopSkeleton";
import { Check, Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import {
  formatPrice as money,
  getWarrantyOptions,
  isWarrantyAvailable,
  type Product,
} from "@/data/products";
import { StoreImage } from "@/components/ui/StoreImage";
import { encodeBill } from "@/lib/order-bill";
import { useProducts } from "@/hooks/useProducts";
import {
  draftError,
  itemsTotal,
  stages,
  type OrderDraft,
  type Stage,
  type Payment,
} from "@/lib/shop-orders";
import type { ShopOrder } from "@/lib/shop-orders-cache";
import type { OrderItemPayload as Line } from "@/lib/order-submission";

const field =
  "mt-1.5 block w-full min-w-0 rounded-xl border border-[#e6e1d8] bg-white px-3 py-2.5 text-base font-medium text-[#163832] outline-none focus:border-[#4ba89b] read-only:bg-[#f7f7f5] sm:text-sm";
const action =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#163832] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#27554d] disabled:opacity-50";
const circle =
  "grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-[#f3f4f6] hover:bg-[#e9edeb]";
const scrollBody =
  "min-h-0 min-w-0 flex-auto overflow-y-auto overscroll-y-contain";
const row = "flex items-center justify-between gap-3";
const tabs = ["Thông Tin", "Sản Phẩm", "Thanh Toán"];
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
function generateId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (n, i) =>
    i % 2 ? String(n % 10) : String.fromCharCode(65 + (n % 26)),
  ).join("");
}
function initialDraft(item: ShopOrder | null): OrderDraft {
  const o = item?.receipt?.order;
  const [customerName = "", phone = "", ...address] = (
    item?.row[3] ?? ""
  ).split("\n");
  const shippingFee = o?.shippingFee ?? 0;
  const paymentMethod =
    o?.paymentMethod ??
    (item?.row[2]?.startsWith("COD") ? "COD" : "Chuyển Khoản");
  return {
    orderId: item?.orderId ?? generateId(),
    customerName: o?.customerName ?? customerName,
    phone: o?.phone ?? phone,
    address: o?.address ?? address.join(", "),
    note: o?.note ?? item?.row[4] ?? "",
    items: o?.items ?? [],
    shippingFee,
    paymentMethod,
    paidAmount:
      o?.paidAmount ??
      (paymentMethod === "COD" ? shippingFee : (o?.totalAmount ?? 0)),
    stage: o?.stage ?? stages[0],
    billUrl: item?.billUrl ?? "",
  };
}
function Dialog({
  title,
  children,
  close,
  save,
  remove,
  busy = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  remove?: () => void;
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
        if (!busy) close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) close();
      }}
      className="fixed inset-0 m-auto max-h-[92dvh] flex-col text-sm open:flex w-[calc(100%-1.5rem)] max-w-xl overflow-hidden rounded-3xl bg-white p-0 text-[#163832] shadow-xl backdrop:bg-black/35"
    >
      <header className={row + " shrink-0 border-b border-[#f0efec] p-4"}>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={busy}
            className={circle}
            aria-label="Đóng"
            onClick={close}
          >
            <X size={18} />
          </button>
          {remove && (
            <button
              type="button"
              disabled={busy}
              className={circle + " text-red-600"}
              aria-label="Xóa đơn hàng"
              onClick={remove}
            >
              <Trash2 size={18} />
            </button>
          )}
        </div>
        <h2 className="truncate text-base font-bold">{title}</h2>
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
      {label}
      <input
        inputMode="numeric"
        className={field}
        value={value.toLocaleString("vi-VN")}
        onFocus={(e) => e.target.select()}
        onChange={(e) =>
          onChange(Number(e.target.value.replace(/\D/g, "").slice(0, 12)))
        }
      />
    </label>
  );
}
function fromCatalog(
  p: Product,
  color = p.colors[0]?.name ?? "",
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
  const [query, setQuery] = useState("");
  const [line, setLine] = useState(initial);
  const product = products.find((p) => p.handle === line?.handle);
  const options =
    product?.options?.filter(
      (o) =>
        !o.availableColors || o.availableColors.includes(line?.color ?? ""),
    ) ?? [];
  const matches = products.filter((p) =>
    (p.title + " " + p.model + " " + p.handle)
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  function update(fields: Partial<Line>) {
    if (line) setLine({ ...line, ...fields });
  }
  return (
    <Dialog title={initial ? "Sửa Sản Phẩm" : "Thêm Sản Phẩm"} close={close}>
      <div className={scrollBody + " space-y-4 p-5 font-semibold"}>
        {!line ? (
          <>
            <label className={row + " rounded-full bg-[#f7f7f5] px-4 py-3"}>
              <Search size={17} />
              <input
                className="min-w-0 flex-1 bg-transparent outline-none"
                placeholder="Tìm trong kho sản phẩm"
                aria-label="Tìm trong kho"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <button
              type="button"
              className={action}
              onClick={() =>
                setLine({
                  id: "manual-" + generateId(),
                  title: query.trim(),
                  model: "",
                  color: "",
                  option: "",
                  warranty: "",
                  price: 0,
                  quantity: 1,
                  subtotal: 0,
                })
              }
            >
              <Plus size={16} />
              Nhập sản phẩm ngoài danh sách
            </button>
            {isFetching && !products.length ? (
              <ListSkeleton />
            ) : matches.length === 0 ? (
              <p>Không tìm thấy sản phẩm.</p>
            ) : (
              <div className="divide-y divide-[#f0efec]">
                {matches.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="flex w-full cursor-pointer items-center gap-3 rounded-xl p-2 text-left hover:bg-[#f7f7f5]"
                    onClick={() => setLine(fromCatalog(p))}
                  >
                    <StoreImage
                      src={p.colors[0]?.image}
                      alt=""
                      className="size-12 rounded-lg bg-[#f7f7f5] object-contain p-1"
                    />
                    <span className="flex-1">
                      {p.title}{" "}
                      {p.status === "hidden" && (
                        <span className="text-xs text-amber-700">· Đã ẩn</span>
                      )}
                    </span>
                    {money(p.price)}
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className={row}>
              <label className="flex-1">
                Tên sản phẩm
                <input
                  maxLength={240}
                  className={field}
                  value={line.title}
                  onChange={(e) => update({ title: e.target.value })}
                />
              </label>
              <button
                type="button"
                className="mt-5 cursor-pointer text-[#306e61] underline"
                onClick={() => setLine(undefined)}
              >
                Chọn từ kho
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label>
                Màu
                <input
                  list="order-colors"
                  className={field}
                  value={line.color}
                  onChange={(e) => {
                    const color = e.target.value,
                      variant = product?.colors.find((c) => c.name === color);
                    update({
                      color,
                      ...(variant ? { image: variant.image } : {}),
                    });
                  }}
                />
              </label>
              <datalist id="order-colors">
                {product?.colors.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.disabled ? "Đã ẩn" : ""}
                  </option>
                ))}
              </datalist>
              <label>
                Phân loại
                <input
                  list="order-options"
                  className={field}
                  value={line.option ?? ""}
                  onChange={(e) => {
                    const option = e.target.value,
                      selected = options.find((o) => o.label === option);
                    update({
                      option,
                      ...(product
                        ? {
                            id: option ? product.id + "-" + option : product.id,
                          }
                        : {}),
                      ...(selected && product
                        ? {
                            price:
                              initial?.handle === product.handle &&
                              initial.option === option
                                ? initial.price
                                : (selected.price ?? product.price),
                          }
                        : {}),
                    });
                  }}
                />
              </label>
              <datalist id="order-options">
                {options.map((o) => (
                  <option key={o.label} value={o.label}>
                    {money(o.price ?? product?.price ?? 0)}
                  </option>
                ))}
              </datalist>
              <label>
                Bảo hành
                <input
                  list="order-warranty"
                  className={field}
                  value={line.warranty}
                  onChange={(e) => update({ warranty: e.target.value })}
                />
              </label>
              <datalist id="order-warranty">
                {product &&
                  getWarrantyOptions(product)
                    .filter((w) =>
                      isWarrantyAvailable(w, line.color, line.option),
                    )
                    .map((w) => <option key={w.label} value={w.label} />)}
              </datalist>
              <label>
                Số lượng
                <input
                  type="number"
                  min={1}
                  max={99}
                  className={field}
                  value={line.quantity || ""}
                  onChange={(e) => update({ quantity: Number(e.target.value) })}
                />
              </label>
            </div>
            <Amount
              label="Đơn giá (đ)"
              value={line.price}
              onChange={(price) => update({ price })}
            />
            <p className="text-xs font-medium text-[#627873]">
              Có thể nhập phân loại riêng. Đơn giá chỉ áp dụng cho đơn này.
            </p>
            <div className={row + " border-t border-[#f0efec] pt-4"}>
              <strong>{money(line.price * line.quantity)}</strong>
              <button
                type="button"
                className={action}
                disabled={
                  !line.title.trim() ||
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
                {initial ? "Cập nhật" : "Thêm vào đơn"}
              </button>
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}

export function OrderEditor({
  item,
  onClose,
  onSaved,
}: {
  item: ShopOrder | null;
  onClose: () => void;
  onSaved: (stage: Stage) => void;
}) {
  const [draft, setDraft] = useState(() => initialDraft(item));
  const [tab, setTab] = useState(0);
  const [editing, setEditing] = useState<number>();
  const [bill, setBill] = useState<File>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const subtotal = itemsTotal(draft.items);
  const total = subtotal + draft.shippingFee;
  const cod = draft.paymentMethod === "COD";
  const full = draft.paymentMethod === "Chuyển Khoản";
  function update(fields: Partial<OrderDraft>) {
    setError("");
    const next = { ...draft, ...fields };
    const total = itemsTotal(next.items) + next.shippingFee;
    if (next.paymentMethod === "Chuyển Khoản") next.paidAmount = total;
    else if (
      fields.paymentMethod === "COD" ||
      (cod &&
        fields.shippingFee !== undefined &&
        draft.paidAmount === draft.shippingFee)
    )
      next.paidAmount = next.shippingFee;
    else if (
      fields.paymentMethod === "Thanh Toán Một Phần" &&
      draft.paidAmount === total
    )
      next.paidAmount = 0;
    setDraft(next);
  }
  async function save() {
    if (busy) return;
    const problem = draftError(draft);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/shop/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draft,
          bill: bill ? await encodeBill(bill) : undefined,
          originalId: item?.orderId,
          version: item?.version,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok || json.orderId !== draft.orderId)
        throw Error(json.message || "Chưa thể lưu đơn hàng.");
      onSaved(draft.stage);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể lưu đơn hàng.");
      setBusy(false);
    }
  }
  return (
    <Dialog
      remove={
        item
          ? async () => {
              if (
                busy ||
                !window.confirm(
                  "Xóa đơn hàng " + item.orderId + "? Không thể hoàn tác.",
                )
              )
                return;
              setBusy(true);
              setError("");
              try {
                const res = await fetch("/api/shop/orders", {
                  method: "DELETE",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    originalId: item.orderId,
                    version: item.version || "",
                  }),
                });
                const result = await res.json();
                if (!res.ok || !result.ok || result.orderId !== item.orderId)
                  throw Error(result.message || "Không thể xóa đơn hàng.");
                onSaved(initialDraft(item).stage);
              } catch (e) {
                setError(
                  e instanceof Error ? e.message : "Không thể xóa đơn hàng.",
                );
                setBusy(false);
              }
            }
          : undefined
      }
      title={item ? "Sửa Đơn Hàng" : "Thêm Đơn Hàng"}
      close={onClose}
      save={save}
      busy={busy}
    >
      <nav className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-b border-[#f0efec] px-4 py-3">
        {tabs.map((t, i) => (
          <button
            key={t}
            type="button"
            aria-pressed={tab === i}
            className={
              "shrink-0 cursor-pointer rounded-full px-3 py-2 text-xs font-semibold sm:px-4 sm:text-sm " +
              (tab === i ? "bg-[#1a1a1a] text-white" : "text-[#627873]")
            }
            onClick={() => setTab(i)}
          >
            {t}
          </button>
        ))}
      </nav>
      {/* Keep scrolling on a normal flex item, outside the native fieldset. */}
      <div key={tab} className={scrollBody}>
        <fieldset
          disabled={busy}
          className="min-w-0 space-y-4 p-5 font-semibold sm:p-6"
        >
          {tab === 0 ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <label>
                  ID
                  <input
                    className={field}
                    value={draft.orderId}
                    maxLength={8}
                    onChange={(e) =>
                      update({ orderId: e.target.value.toUpperCase() })
                    }
                  />
                </label>
                <label>
                  Thời gian
                  <input
                    className={field}
                    readOnly
                    value={
                      item
                        ? orderTime(item.receipt?.order.createdAt)
                        : "Khi lưu đơn"
                    }
                  />
                </label>
              </div>
              <label className="block">
                Trạng thái
                <select
                  className={field}
                  value={draft.stage}
                  onChange={(e) => update({ stage: e.target.value as Stage })}
                >
                  {stages.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                Tên khách hàng
                <input
                  className={field}
                  maxLength={120}
                  value={draft.customerName}
                  onChange={(e) => update({ customerName: e.target.value })}
                />
              </label>
              <label className="block">
                Số điện thoại
                <input
                  className={field}
                  type="tel"
                  maxLength={10}
                  value={draft.phone}
                  onChange={(e) =>
                    update({ phone: e.target.value.replace(/\D/g, "") })
                  }
                />
              </label>
              <label className="block">
                Địa chỉ
                <input
                  className={field}
                  maxLength={500}
                  value={draft.address}
                  onChange={(e) => update({ address: e.target.value })}
                />
              </label>
              <label className="block">
                Ghi chú
                <textarea
                  className={field}
                  rows={2}
                  maxLength={1000}
                  value={draft.note}
                  onChange={(e) => update({ note: e.target.value })}
                />
              </label>
            </>
          ) : tab === 1 ? (
            <>
              <div className={row}>
                <span>{draft.items.length} dòng sản phẩm</span>
                <button
                  className={action}
                  type="button"
                  onClick={() => setEditing(draft.items.length)}
                >
                  <Plus size={16} />
                  Thêm sản phẩm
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
                  className={row + " border-b border-[#f0efec] pb-4"}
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
              <div className={row}>
                <span>Tiền hàng</span>
                <strong>{money(subtotal)}</strong>
              </div>
            </>
          ) : (
            <>
              <label className="block">
                Phương thức
                <select
                  className={field}
                  value={draft.paymentMethod}
                  onChange={(e) =>
                    update({ paymentMethod: e.target.value as Payment })
                  }
                >
                  {methods.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <div className={row}>
                <span>Tiền hàng</span>
                <span>{money(subtotal)}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Amount
                  label="Phí ship (đ)"
                  value={draft.shippingFee}
                  onChange={(shippingFee) => update({ shippingFee })}
                />
                {!full && (
                  <Amount
                    label={cod ? "Tiền cọc (đ)" : "Đã thanh toán (đ)"}
                    value={draft.paidAmount}
                    onChange={(paidAmount) => update({ paidAmount })}
                  />
                )}
                {cod && (
                  <Amount
                    label="Thu COD (đ)"
                    value={total - draft.paidAmount}
                    onChange={(due) =>
                      update({ paidAmount: Math.max(0, total - due) })
                    }
                  />
                )}
              </div>
              <div className="space-y-2 rounded-2xl bg-[#f7f7f5] p-4 tabular-nums">
                <div className={row}>
                  <span>Tổng thanh toán</span>
                  <strong>{money(total)}</strong>
                </div>
                <div className={row + " text-emerald-700"}>
                  <span>Đã thanh toán</span>
                  <span>{money(draft.paidAmount)}</span>
                </div>
                {!full && (
                  <div className={row + " text-red-600"}>
                    <span>Còn phải thu</span>
                    <span>{money(total - draft.paidAmount)}</span>
                  </div>
                )}
              </div>
              <label className="block">
                Link {cod ? "bill cọc" : "bill chuyển khoản"} trên Drive
                <input
                  type="url"
                  className={field}
                  placeholder="https://drive.google.com/file/d/…"
                  disabled={!!bill}
                  value={draft.billUrl}
                  onChange={(e) => update({ billUrl: e.target.value.trim() })}
                />
              </label>
              <div className={row}>
                <label className={action}>
                  Chọn ảnh bill
                  <input
                    type="file"
                    className="sr-only"
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files?.[0]) setBill(e.target.files[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
                {bill && (
                  <button
                    className="min-w-0 truncate text-xs text-red-600"
                    onClick={() => setBill(undefined)}
                    type="button"
                  >
                    Bỏ ảnh · {bill.name}
                  </button>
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
