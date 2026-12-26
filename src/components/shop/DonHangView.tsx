"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Truck,
  Package,
  PackageCheck,
  Wallet,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { formatPrice as money } from "@/data/products";
import { getReceiptAmounts } from "@/lib/order-receipt";
import { stages, validBill, type Stage } from "@/lib/shop-orders";
import {
  clearShopOrderCache,
  isFreshShopOrderPage,
  readCachedShopOrders,
  rememberCachedShopOrders,
  shopOrdersCacheKey,
  SHOP_ORDERS_REFRESH_MS,
  type ShopOrderPage,
  type ShopOrder,
} from "@/lib/shop-orders-cache";
import { OrderEditor, orderTime } from "./OrderEditor";

import { ListSkeleton, orderGrid as grid } from "./ShopSkeleton";

const icons = [ClipboardList, Truck, PackageCheck, Wallet];
const muted = "text-xs font-medium leading-5 text-[#627873]";
const amountRow = muted + " flex items-start gap-1.5";
function OrderRow({ item, onEdit }: { item: ShopOrder; onEdit: () => void }) {
  const { orderId, receipt, billUrl } = item;
  const o = receipt?.order;
  const amounts = receipt && getReceiptAmounts(receipt);
  const [name, phone, ...address] = item.row[3].split("\n");
  const cod = o?.paymentMethod === "COD";
  const partial = o?.paymentMethod === "Thanh Toán Một Phần";
  return (
    <div
      className={
        grid +
        " relative cursor-pointer border-b border-[#f0efec] px-4 py-4 text-[13px] leading-5 text-[#163832] hover:bg-[#faf9f6] focus-within:bg-[#faf9f6] sm:px-5 xl:text-sm [&>*]:min-w-0 [&>*]:wrap-anywhere"
      }
      onClick={onEdit}
    >
      <div className="col-span-2 flex items-center justify-between md:col-span-1 md:block">
        <button
          type="button"
          className="cursor-pointer font-bold tracking-wide"
          aria-label={"Sửa đơn " + orderId}
        >
          {orderId}
        </button>
        <div className={muted}>{orderTime(o?.createdAt)}</div>
      </div>
      <div className="col-span-2 space-y-3 md:col-span-1">
        {o ? (
          o.items.map((line, i) => (
            <div key={i}>
              <p className="font-bold">
                {line.title}{" "}
                <span className="font-semibold">× {line.quantity}</span>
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
      <div className="space-y-1 tabular-nums">
        {o && amounts ? (
          <>
            {o.items.map((line, i) => (
              <div key={i} className={amountRow}>
                <Package
                  size={14}
                  className="mt-[3px] shrink-0"
                  aria-hidden="true"
                />
                <span>
                  <span className="sr-only">Tiền hàng </span>
                  {money(line.subtotal)}
                  {o.items.length > 1 && ` · ${line.option || line.title}`}
                </span>
              </div>
            ))}
            <p className={amountRow}>
              <Truck
                size={14}
                className="mt-[3px] shrink-0"
                aria-hidden="true"
              />
              <span className="sr-only">Phí vận chuyển </span>
              {money(o.shippingFee)}
            </p>
            <div className="pl-5 font-bold">
              <span className="sr-only">Tổng thanh toán </span>
              {money(o.totalAmount)}
            </div>
          </>
        ) : (
          <span>—</span>
        )}
      </div>
      <div className="space-y-1 tabular-nums">
        {o && amounts ? (
          <>
            <p className="font-semibold">{o.paymentMethod}</p>
            <p className="font-semibold text-emerald-700">
              {cod ? "Cọc " : "Đã trả "}
              {money(cod ? amounts.deposit : amounts.transferAmount)}
            </p>
            {(cod || partial) && (
              <p className="font-semibold text-red-600">
                Còn {money(amounts.dueOnDelivery)}
              </p>
            )}
          </>
        ) : (
          <p className="whitespace-pre-line">{item.row[2]}</p>
        )}
        {billUrl && validBill(billUrl) ? (
          <a
            href={billUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-block font-semibold text-blue-600 underline underline-offset-2"
          >
            {cod ? "Bill Cọc" : "Bill Chuyển Khoản"}
          </a>
        ) : (
          <span className={muted}>Chưa có bill</span>
        )}
      </div>
      <div className="col-span-2 md:col-span-1">
        <p className="font-bold">{o?.customerName || name}</p>
        <p className="font-semibold">{o?.phone || phone}</p>
        <p className={muted}>{o?.address || address.join(", ")}</p>
        <p className="whitespace-pre-line text-red-600">
          {o?.note || item.row[4]}
        </p>
      </div>
    </div>
  );
}

export function DonHangView() {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>(stages[0]);
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<{ key: string; data: ShopOrderPage }>();
  const [error, setError] = useState("");
  const [revision, refresh] = useState(0);
  const [editor, setEditor] = useState<ShopOrder | null | undefined>();
  const [loading, setLoading] = useState(true);
  const key = shopOrdersCacheKey(page, query, stage);
  const data = result?.key === key ? result.data : undefined;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  useEffect(() => {
    const create = () => setEditor(null);
    window.addEventListener("shop:add-order", create);
    return () => window.removeEventListener("shop:add-order", create);
  }, []);
  useEffect(() => {
    if (query === input.trim()) return;
    const timer = setTimeout(() => {
      setQuery(input.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [input, query]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      if (signal.aborted) return;
      setLoading(true);
      setError("");
      try {
        let value = readCachedShopOrders(key);
        if (!isFreshShopOrderPage(value)) {
          const res = await fetch("/api/shop/orders", {
            method: "POST",
            body: JSON.stringify({ page, query, stage }),
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
            signal,
          });
          const json = await res.json();
          if (signal.aborted) return;
          if (res.status === 401) {
            clearShopOrderCache();
            router.replace("/auth");
            return;
          }
          if (!res.ok || !Array.isArray(json.orders))
            throw Error(json.message || "Không thể tải đơn hàng.");
          value = { ...json, loadedAt: Date.now() } as ShopOrderPage;
          rememberCachedShopOrders(key, value);
        }
        if (page > 1 && !value.orders.length) {
          setPage(Math.max(1, Math.ceil(value.total / value.pageSize)));
          return;
        }
        setResult({ key, data: value });
        timer = setTimeout(
          () => refresh((v) => v + 1),
          Math.max(100, value.loadedAt + SHOP_ORDERS_REFRESH_MS - Date.now()),
        );
      } catch (e) {
        if (!signal.aborted)
          setError(e instanceof Error ? e.message : "Không thể kết nối.");
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }
    queueMicrotask(load);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [key, page, stage, query, revision, router]);

  function reload() {
    clearShopOrderCache();
    refresh((v) => v + 1);
  }
  function saved(next: Stage) {
    setEditor(undefined);
    setStage(next);
    setPage(1);
    setInput("");
    setQuery("");
    setResult(undefined);
    reload();
  }
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl bg-white text-[#163832]">
      <div className="flex shrink-0 flex-col-reverse gap-2 border-b border-[#f0efec] px-3 pt-3 pb-2 sm:px-4 md:flex-row md:items-center md:justify-between">
        <nav
          aria-label="Trạng thái đơn hàng"
          className="no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto"
        >
          {stages.map((label, i) => {
            const Icon = icons[i];
            return (
              <button
                key={label}
                type="button"
                aria-pressed={stage === label}
                onClick={(e) => {
                  setStage(label);
                  setPage(1);
                  e.currentTarget.scrollIntoView({
                    block: "nearest",
                    inline: "nearest",
                  });
                }}
                className={
                  "flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full px-3 text-xs font-semibold transition-colors sm:h-10 sm:text-sm xl:px-4 " +
                  (stage === label
                    ? "bg-[#f0efec] text-[#163832]"
                    : "text-[#83938f] hover:text-[#163832]")
                }
              >
                <Icon size={17} />
                {label}
              </button>
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-1.5">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-[#f7f7f5] px-3 focus-within:ring-1 focus-within:ring-[#4ba89b] md:w-48 xl:w-64">
            <Search size={17} className="shrink-0 text-[#627873]" />
            <input
              aria-label="Tìm đơn hàng"
              maxLength={100}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Mã đơn, tên, SĐT, sản phẩm"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
            {input && (
              <button
                type="button"
                aria-label="Xóa tìm kiếm"
                onClick={() => setInput("")}
              >
                <X size={15} />
              </button>
            )}
          </label>
          <button
            type="button"
            onClick={reload}
            className="grid size-9 cursor-pointer place-items-center rounded-full hover:bg-[#f0efec]"
            aria-label="Làm mới đơn hàng"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>
      <div key={key} className="min-h-0 flex-1 overflow-auto">
        <div className="md:min-w-[850px]">
          <div
            className={
              grid +
              " sticky top-0 z-10 hidden border-b border-[#f0efec] bg-white px-5 py-3 text-xs font-semibold text-[#627873] md:grid"
            }
          >
            {[
              "Mã Đơn",
              "Sản Phẩm",
              "Thành Tiền",
              "Thanh Toán",
              "Khách Hàng",
            ].map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
          {error ? (
            <p role="alert" className="p-8 text-center text-sm text-red-600">
              {error}
            </p>
          ) : !data ? (
            <ListSkeleton orders />
          ) : data.orders.length ? (
            data.orders.map((item) => (
              <OrderRow
                key={item.orderId}
                item={item}
                onEdit={() => setEditor(item)}
              />
            ))
          ) : (
            <div className="flex flex-col items-center gap-3 py-16 text-sm text-[#627873]">
              <ClipboardList size={30} strokeWidth={1.5} />
              {query
                ? "Không tìm thấy đơn hàng."
                : "Chưa có đơn hàng trong mục này."}
            </div>
          )}
        </div>
      </div>
      <footer className="flex h-12 shrink-0 items-center justify-between border-t border-[#f0efec] px-5 text-xs font-semibold text-[#526b66]">
        {data ? (
          <span>{data.total} đơn hàng</span>
        ) : (
          <span
            className={
              loading
                ? "h-3 w-20 rounded-full bg-[#f0efec] motion-safe:animate-pulse"
                : ""
            }
          />
        )}
        <div className="flex items-center gap-3">
          <button
            aria-label="Trang trước"
            disabled={page <= 1 || loading}
            onClick={() => setPage(page - 1)}
            className="cursor-pointer disabled:opacity-30"
          >
            <ChevronLeft size={18} />
          </button>
          {page} / {pages}
          <button
            aria-label="Trang sau"
            disabled={page >= pages || loading}
            onClick={() => setPage(page + 1)}
            className="cursor-pointer disabled:opacity-30"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </footer>
      {editor !== undefined && (
        <OrderEditor
          item={editor}
          onClose={() => setEditor(undefined)}
          onSaved={saved}
        />
      )}
    </div>
  );
}
