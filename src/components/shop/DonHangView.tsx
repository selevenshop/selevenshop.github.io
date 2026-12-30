"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { OrderToolbar } from "./OrderToolbar";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { formatPrice as money } from "@/data/products";
import { getReceiptAmounts } from "@/lib/order-receipt";
import { stages, stageSlugs, type Stage } from "@/lib/shop-orders";
import {
  clearShopOrderCache,
  readCachedShopOrders,
  loadOrderPage,
  shopOrdersCacheKey,
  type ShopOrderPage,
  type ShopOrder,
} from "@/lib/shop-orders-cache";
import { ShopEmptyState } from "./ShopEmptyState";
import { ShopSync } from "./ShopSync";
import { OrderActions } from "./OrderActions";
import { OrderEditor } from "./OrderEditor";

import { ListSkeleton, orderGrid as grid } from "./ShopSkeleton";

const muted = "text-xs font-medium leading-5 text-[#627873]";
function normalizeSearch(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d");
}

function matchesOrder(item: ShopOrder, query: string) {
  const order = item.receipt?.order;
  const [name, phone] = (item.row[3] ?? "").split("\n");
  const digits = query.replace(/[\s.()-]/g, "");
  if (
    /^\d+$/.test(digits) &&
    (order?.phone || phone || "").replace(/\D/g, "").includes(digits)
  ) {
    return true;
  }
  return [
    order?.customerName || name,
    item.row[1],
    ...(order?.items.map((line) => line.title) ?? []),
  ].some((value) => value && normalizeSearch(value).includes(query));
}

function OrderRow({
  item,
  stage,
  onEdit,
  onShipping,
  onSelect,
  onCopied,
  onChanged,
  selected,
}: {
  item: ShopOrder;
  stage: Stage;
  selected?: boolean;
  onEdit: () => void;
  onShipping: () => void;
  onCopied: () => void;
  onSelect: () => void;
  onChanged: () => void;
}) {
  const { orderId, receipt } = item;
  const o = receipt?.order;
  const amounts = receipt && getReceiptAmounts(receipt);
  const [name, phone, ...address] = (item.row[3] ?? "").split("\n");
  const note = (o?.note ?? item.row[4])?.trim();
  const cod = o?.paymentMethod === "COD";
  const partial = o?.paymentMethod === "Thanh Toán Một Phần";
  return (
    <div
      className={
        (selected === undefined
          ? grid
          : "grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-[1fr_1.4fr_1fr] md:gap-x-3 xl:gap-x-5 pl-12! sm:pl-14! cursor-pointer hover:bg-[#fafafa]") +
        " relative border-b border-[#f0efec] px-4 py-4 text-[13px] leading-5 text-[#163832] transition-colors focus-within:bg-[#fafafa] sm:px-5 xl:text-sm [&>*]:min-w-0 [&>*]:wrap-anywhere"
      }
      onClick={selected !== undefined ? onSelect : undefined}
    >
      {selected !== undefined && (
        <label
          className="absolute left-3 top-3 grid size-7 cursor-pointer place-items-center sm:left-4"
          onClick={(event) => event.stopPropagation()}
        >
          <input
            type="checkbox"
            aria-label={"Chọn đơn " + orderId}
            checked={selected}
            className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0"
            onChange={onSelect}
          />
          <span className="grid size-[17px] place-items-center rounded-full border border-[#aab6b5] bg-white text-transparent transition-colors peer-checked:border-blue-600 peer-checked:bg-blue-600 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-blue-400 peer-focus-visible:ring-offset-2">
            <Check size={11} strokeWidth={2.8} aria-hidden="true" />
          </span>
        </label>
      )}
      <div
        className={
          "col-span-2 space-y-3 md:col-span-1 md:pr-0 " +
          (selected === undefined ? "pr-10" : "")
        }
      >
        {o ? (
          o.items.map((line, i) => (
            <div key={i}>
              <p className="font-bold">
                {line.title}{" "}
                {line.quantity > 1 && (
                  <span className="font-semibold">x {line.quantity}</span>
                )}
              </p>
              <p className={muted}>
                {[line.color, line.option, line.warranty]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <p className="font-semibold tabular-nums">{money(line.price)}</p>
            </div>
          ))
        ) : (
          <p className="whitespace-pre-line">{item.row[1]}</p>
        )}
      </div>
      <div className="space-y-1">
        <p className="font-semibold">
          {[o?.customerName || name, o?.phone || phone]
            .filter(Boolean)
            .join(" - ")}
        </p>
        <p className={muted}>{o?.address || address.join(", ")}</p>
        {note && (
          <p className={muted + " whitespace-pre-line italic"}>{note}</p>
        )}
      </div>
      <div className="space-y-1 tabular-nums">
        {o && amounts ? (
          <>
            <p className="font-bold">{o.paymentMethod}</p>
            <p className="font-semibold text-emerald-700">
              {money(cod ? amounts.deposit : amounts.transferAmount)}
            </p>
            {(cod || partial) && (
              <p className="font-semibold text-red-600">
                {money(amounts.dueOnDelivery)}
              </p>
            )}
          </>
        ) : (
          <p className="whitespace-pre-line">{item.row[2]}</p>
        )}
      </div>
      {selected === undefined && (
        <OrderActions
          item={item}
          stage={stage}
          onChanged={onChanged}
          onEdit={onEdit}
          onShipping={onShipping}
          onCopied={onCopied}
        />
      )}
    </div>
  );
}

export function DonHangView({ stage = stages[0] }: { stage?: Stage }) {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [copyToast, setCopyToast] = useState<number | null>(null);
  useEffect(() => {
    if (copyToast === null) return;
    const timer = window.setTimeout(() => setCopyToast(null), 1500);
    return () => window.clearTimeout(timer);
  }, [copyToast]);
  const query = normalizeSearch(input.trim());
  const [selection, setSelection] = useState<Set<string> | null>(null);
  function toggleSelected(item: ShopOrder) {
    setSelection((current) => {
      if (!current) return current;
      const ids = new Set(current);
      if (!ids.delete(item.orderId)) ids.add(item.orderId);
      return ids;
    });
  }
  const [page, setPage] = useState(1);
  const key = shopOrdersCacheKey(page, "", stage);
  const [result, setResult] = useState<
    { key: string; data: ShopOrderPage } | undefined
  >(() => {
    const cached = readCachedShopOrders(page, "", stage);
    return cached ? { key, data: cached } : undefined;
  });
  const [error, setError] = useState("");
  const [revision, refresh] = useState(0);
  const [editor, setEditor] = useState<ShopOrder | null | undefined>();
  const [shippingQueue, setShippingQueue] = useState<ShopOrder[] | null>(null);
  const [loading, setLoading] = useState(!result);
  const data = result?.key === key ? result.data : undefined;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const showPager = stage === "Đã Tất Toán" && pages > 1;
  useEffect(() => {
    const create = () => {
      setShippingQueue(null);
      setEditor(null);
    };
    window.addEventListener("shop:add-order", create);
    return () => window.removeEventListener("shop:add-order", create);
  }, []);
  const orders = query
    ? data?.orders.filter((item) => matchesOrder(item, query))
    : data?.orders;

  useEffect(() => {
    let active = true;
    async function load() {
      if (!active) return;
      setError("");
      const cached = readCachedShopOrders(page, "", stage);
      setLoading(!cached);
      try {
        const value = cached ?? (await loadOrderPage(page, "", stage));
        if (!active) return;
        if (page > 1 && !value.orders.length) {
          setPage(Math.max(1, Math.ceil(value.total / value.pageSize)));
          return;
        }
        setResult({ key, data: value });
        if (!cached) {
          for (const other of stages) {
            if (other !== stage && other !== "Đã Tất Toán")
              void loadOrderPage(1, "", other).catch(() => {});
          }
        }
      } catch (e) {
        if (!active) return;
        if (e instanceof Error && e.message === "Vui lòng đăng nhập lại.") {
          router.replace("/auth");
          return;
        }
        setError(e instanceof Error ? e.message : "Không thể kết nối.");
      } finally {
        if (active) setLoading(false);
      }
    }
    queueMicrotask(load);
    return () => {
      active = false;
    };
  }, [key, page, stage, revision, router]);

  function reload() {
    clearShopOrderCache();
    refresh((v) => v + 1);
  }
  function startShipping(items: ShopOrder[]) {
    if (!items.length) return;
    setSelection(null);
    setShippingQueue(items);
    setEditor(items[0]);
  }
  function closeEditor() {
    if (shippingQueue) reload();
    setShippingQueue(null);
    setEditor(undefined);
  }
  function saved(next: Stage) {
    if (shippingQueue && shippingQueue.length > 1) {
      const remaining = shippingQueue.slice(1);
      clearShopOrderCache();
      setShippingQueue(remaining);
      setEditor(remaining[0]);
      return;
    }
    setShippingQueue(null);
    setEditor(undefined);
    if (next !== stage) {
      clearShopOrderCache();
      router.push("/shop/don-hang/" + stageSlugs[next]);
      return;
    }
    setPage(1);
    setInput("");
    setSelection(null);
    setResult(undefined);
    reload();
  }
  return (
    <>
      <ShopSync
        busy={loading}
        sync={() => {
          setSelection(null);
          reload();
        }}
      />
      <OrderToolbar
        stage={stage}
        orders={error ? [] : (orders ?? [])}
        input={input}
        setInput={setInput}
        selection={selection}
        setSelection={setSelection}
        loading={loading}
        onChanged={reload}
        onShipping={startShipping}
      />
      <div
        key={key}
        className={`no-scrollbar min-h-0 flex-1 overflow-auto ${showPager ? "pb-20" : ""}`}
      >
        <div className={orders?.length ? "md:min-w-[600px]" : "h-full"}>
          {error ? (
            <p role="alert" className="p-8 text-center text-sm text-red-600">
              {error}
            </p>
          ) : !data ? (
            <ListSkeleton orders />
          ) : orders?.length ? (
            orders.map((item) => (
              <OrderRow
                key={item.orderId}
                item={item}
                stage={stage}
                onChanged={reload}
                selected={selection?.has(item.orderId)}
                onEdit={() => {
                  setShippingQueue(null);
                  setEditor(item);
                }}
                onShipping={() => startShipping([item])}
                onCopied={() => setCopyToast((v) => (v ?? 0) + 1)}
                onSelect={() => toggleSelected(item)}
              />
            ))
          ) : (
            <ShopEmptyState
              title={
                query ? "Không Tìm Thấy Đơn Hàng" : `Chưa Có Đơn Hàng ${stage}`
              }
              description={
                query
                  ? "Thử từ khóa khác hoặc xóa bộ lọc tìm kiếm"
                  : `Đơn hàng ${stage.toLowerCase()} sẽ hiển thị tại đây`
              }
            />
          )}
        </div>
      </div>
      {showPager && !selection && (
        <nav
          aria-label="Phân trang đơn hàng"
          className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white px-1 py-1 text-sm font-semibold tabular-nums shadow-lg ring-1 ring-black/5"
        >
          <button
            aria-label="Trang trước"
            disabled={page <= 1 || loading}
            onClick={() => setPage(page - 1)}
            className="grid size-9 cursor-pointer place-items-center rounded-full hover:bg-[#f0efec] disabled:cursor-default disabled:opacity-30"
          >
            <ChevronLeft size={18} />
          </button>
          {page} / {pages}
          <button
            aria-label="Trang sau"
            disabled={page >= pages || loading}
            onClick={() => setPage(page + 1)}
            className="grid size-9 cursor-pointer place-items-center rounded-full hover:bg-[#f0efec] disabled:cursor-default disabled:opacity-30"
          >
            <ChevronRight size={18} />
          </button>
        </nav>
      )}
      {copyToast !== null &&
        createPortal(
          <div
            key={copyToast}
            className="pointer-events-none fixed inset-0 z-[100] grid place-items-center"
          >
            <div
              role="status"
              className="flex items-center gap-2 rounded-full bg-[#163832] px-5 py-3 text-sm font-bold text-white shadow-lg motion-safe:animate-[order-copy-toast_1500ms_ease-out_both]"
            >
              <Check size={17} strokeWidth={3} aria-hidden="true" />
              Đã Sao Chép
            </div>
          </div>,
          document.body,
        )}
      {editor !== undefined && (
        <OrderEditor
          key={editor?.orderId ?? "new"}
          item={editor}
          stage={stage}
          shippingRequested={shippingQueue !== null}
          onClose={closeEditor}
          onSaved={saved}
        />
      )}
    </>
  );
}
