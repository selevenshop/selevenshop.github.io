"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Loader2, RefreshCw, Search } from "lucide-react";
import { OrderProductLine } from "@/components/order/OrderProductLine";
import { Price } from "@/components/ui/Price";
import { getReceiptAmounts } from "@/lib/order-receipt";
import { clearShopOrderCache, isFreshShopOrderPage, readCachedShopOrders, rememberCachedShopOrders, shopOrdersCacheKey, SHOP_ORDERS_REFRESH_MS, type ShopOrderPage, type ShopOrder } from "@/lib/shop-orders-cache";

const fieldClass = "w-full rounded-full border border-[#e6e1d8] bg-white px-4 py-3 text-sm text-[#163832]";

export function DonHangView() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const router = useRouter();
  const [error, setError] = useState("");
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [refreshAt, setRefreshAt] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/shop/session", { cache: "no-store" }).then(r => r.json())
      .then(data => setAuthorized(data.authorized === true)).catch(() => setAuthorized(false));
  }, []);
  const reload = useCallback(async (force = false, signal?: AbortSignal) => {
    if (!authorized) return;
    const key = shopOrdersCacheKey(page, query);
    const apply = (data: ShopOrderPage) => {
      setOrders(data.orders); setTotal(data.total); setPageSize(data.pageSize);
      setRefreshAt(data.loadedAt + SHOP_ORDERS_REFRESH_MS);
    };
    if (force) clearShopOrderCache();
    const cached = readCachedShopOrders(key);
    setError("");
    if (!force && isFreshShopOrderPage(cached)) { apply(cached); setLoading(false); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/shop/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page, query, refresh: force }), cache: "no-store", signal,
      });
      const data = await res.json();
      if (signal?.aborted) return;
      if (res.status === 401) { clearShopOrderCache(); setOrders([]); setAuthorized(false); return; }
      if (!res.ok) throw new Error(data.message || "Không thể tải đơn hàng.");
      rememberCachedShopOrders(key, data); apply(data);
    } catch (e) {
      if (!signal?.aborted) {
        setError(e instanceof Error ? e.message : "Không thể tải đơn hàng.");
        setRefreshAt(Date.now() + SHOP_ORDERS_REFRESH_MS);
      }
    } finally { if (!signal?.aborted) setLoading(false); }
  }, [authorized, page, query]);
  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => { if (!controller.signal.aborted) void reload(false, controller.signal); });
    return () => controller.abort();
  }, [reload]);
  useEffect(() => {
    if (!authorized || !refreshAt) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => { void reload(true, controller.signal); }, Math.max(0, refreshAt - Date.now()));
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [authorized, refreshAt, reload]);
  useEffect(() => { if (authorized === false) { clearShopOrderCache(); router.replace("/auth"); } }, [authorized, router]);
  if (!authorized) return <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-[#163832]" /></div>;
  return <div className="h-full overflow-y-auto pb-4">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <form onSubmit={e => { e.preventDefault(); setExpanded(null); setPage(1); if (query === input.trim() && page === 1) void reload(); else setQuery(input.trim()); }} className="relative w-full max-w-md">
        <input className={fieldClass + " pr-12"} placeholder="Tìm mã đơn, tên hoặc số điện thoại" aria-label="Tìm đơn hàng" value={input} onChange={e => setInput(e.target.value)} />
        <button className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#163832] text-white" aria-label="Tìm đơn hàng"><Search size={18}/></button>
      </form>
      <button type="button" onClick={() => void reload(true)} disabled={loading} className="flex items-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-semibold text-[#163832]" aria-label="Làm mới đơn hàng"><RefreshCw size={16} className={loading ? "animate-spin" : ""}/> Làm Mới</button>
    </div>
    <div className="overflow-hidden rounded-2xl bg-white text-sm text-[#163832]">
      <div className="flex items-center justify-between border-b border-[#e6e1d8] px-5 py-4">
        <h2 className="flex items-center gap-2 font-bold"><ClipboardList size={20}/> Danh Sách Đơn Hàng</h2><span className="rounded-full bg-[#f0efec] px-3 py-1 text-xs font-semibold">{total} đơn</span>
      </div>
      {error ? <div role="alert" className="p-6 text-center text-red-600">{error}</div> : loading ? <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin"/></div> : !orders.length ? <p className="p-8 text-center text-[#526b66]">Không tìm thấy đơn hàng.</p> : (
        <div className="divide-y divide-[#e6e1d8]">
          {orders.map(item => {
            const r = item.receipt, customer = item.row[3]?.split(/\r?\n/) || [], isOpen = expanded === item.orderId;
            const amounts = r && getReceiptAmounts(r);
            return <div key={item.orderId}>
              <button type="button" aria-expanded={isOpen} className="grid w-full grid-cols-[1fr_auto] items-center gap-3 px-5 py-4 text-left hover:bg-[#fdf7ee] sm:grid-cols-[minmax(92px,1fr)_minmax(100px,2fr)_1fr_auto]" onClick={() => setExpanded(isOpen ? null : item.orderId)}>
                <span className="font-bold">{item.orderId}<span className="mt-1 block text-xs font-normal text-[#526b66]">{r?.order.createdAt ? new Date(r.order.createdAt).toLocaleDateString("vi-VN", {timeZone:"Asia/Ho_Chi_Minh"}) : ""}</span></span>
                <span className="hidden min-w-0 sm:block"><span className="block truncate font-semibold">{r?.order.customerName || customer[0]}</span><span className="text-xs text-[#526b66]">{r?.order.phone || customer[1]}</span></span>
                <span className="hidden sm:block"><span className="rounded-full bg-[#f0efec] px-2.5 py-1 text-xs font-semibold">{r?.order.paymentMethod || item.row[2]?.split("\n")[0]}</span></span>
                <span className="flex items-center gap-3"><span className="font-bold">{amounts ? <Price value={amounts.total}/> : "Xem đơn"}</span><ChevronDown size={17} className={isOpen ? "rotate-180" : ""}/></span>
              </button>
              {isOpen && <div className="space-y-4 border-t border-[#e6e1d8] bg-[#fdf7ee]/50 px-5 py-4">
                {r && amounts ? <>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-xl bg-white p-4"><h3 className="mb-3 font-bold">Thông Tin Đặt Hàng</h3><p className="font-semibold">{r.order.customerName}</p><p className="mt-1">{r.order.phone}</p><p className="mt-1">{r.order.address}</p>{r.order.note && <p className="mt-2 whitespace-pre-wrap text-[#526b66]">Ghi chú: {r.order.note}</p>}</div>
                    <div className="rounded-xl bg-white p-4"><h3 className="mb-3 font-bold">Thông Tin Thanh Toán</h3><dl className="space-y-2"><div className="flex justify-between"><dt>Tiền Hàng</dt><dd><Price value={amounts.itemTotal}/></dd></div><div className="flex justify-between"><dt>Phí Ship</dt><dd><Price value={amounts.shippingFee}/></dd></div><div className="flex justify-between font-bold"><dt>Tổng Thanh Toán</dt><dd><Price value={amounts.total}/></dd></div><div className="flex justify-between border-t border-[#e6e1d8] pt-2"><dt>Hình Thức Thanh Toán</dt><dd>{r.order.paymentMethod}</dd></div>{amounts.isCOD && <><div className="flex justify-between"><dt>Tiền Cọc</dt><dd><Price value={amounts.deposit}/></dd></div><div className="flex justify-between"><dt>Thu Khi Nhận Hàng</dt><dd><Price value={amounts.dueOnDelivery}/></dd></div></>}</dl></div>
                  </div>
                  <div className="rounded-xl bg-white p-4"><h3 className="mb-3 font-bold">Chi Tiết Đơn Hàng</h3><ul className="divide-y divide-[#e6e1d8]">{r.products.map((product,i) => <li key={i} className="py-3"><OrderProductLine item={product}/></li>)}</ul></div>
                </> : <div className="grid gap-3 md:grid-cols-2">{["Sản Phẩm","Hình Thức Thanh Toán","Thông Tin Khách Hàng","Ghi Chú"].map((label,i)=><div key={label} className="rounded-xl bg-white p-4"><h3 className="mb-2 font-bold">{label}</h3><p className="whitespace-pre-wrap">{item.row[i+1]}</p></div>)}</div>}
              </div>}
            </div>;
          })}
        </div>
      )}
      {!loading && total > pageSize && <div className="flex items-center justify-end gap-3 border-t border-[#e6e1d8] p-4"><button disabled={page <= 1} onClick={() => {setPage(p=>p-1);setExpanded(null);}} className="rounded-full bg-[#f0efec] p-2 disabled:opacity-40" aria-label="Trang trước"><ChevronLeft size={18}/></button><span>Trang {page} / {Math.ceil(total/pageSize)}</span><button disabled={page*pageSize>=total} onClick={() => {setPage(p=>p+1);setExpanded(null);}} className="rounded-full bg-[#f0efec] p-2 disabled:opacity-40" aria-label="Trang sau"><ChevronRight size={18}/></button></div>}
    </div>
  </div>;
}
