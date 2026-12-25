"use client";

import { useEffect, useState } from "react";
import { Check, CheckCircle2, Copy, Loader2 } from "lucide-react";
import { Price } from "@/components/ui/Price";
import { OrderProductLine } from "@/components/order/OrderProductLine";
import { getOrderReceipt, getReceiptAmounts, getOrderAccess, getOrderSearchPhone, rememberOrderReceipt, type OrderReceipt } from "@/lib/order-receipt";

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-[#666666]">{label}</dt>
      <dd className="mt-1 break-words text-sm font-semibold text-[#1a1a1a]">{children}</dd>
    </div>
  );
}

function MoneyRow({ label, value, status, strong = false, red = false }: { label: string; value: number; status?: string; strong?: boolean; red?: boolean }) {
  return (
    <div className={`flex items-start justify-between gap-4 ${strong ? "text-base font-bold text-[#163832]" : red ? "text-sm font-semibold text-red-600" : "text-sm text-[#666666]"}`}>
      <dt className="min-w-0">{label}{status && <span className="mt-0.5 block text-xs font-normal text-[#926a25]">{status}</span>}</dt>
      <dd className={strong ? "shrink-0 font-bold" : "shrink-0 font-semibold"}><Price value={value} /></dd>
    </div>
  );
}

export function OrderConfirmationView({ orderId, embedded = false }: { orderId: string; embedded?: boolean }) {
  const [receipt, setReceipt] = useState<OrderReceipt | null | undefined>(undefined);
  const [phone, setPhone] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");
  const [copiedLink, setCopiedLink] = useState("");

  const lookup = async (token?: string, verifiedPhone?: string, forcePhone = false) => {
    const res = await fetch("/api/order/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, accessToken: token, phone: verifiedPhone, forcePhone }),
      cache: "no-store",
    });
    if (!res.ok) throw new Error("Không thể xác minh đơn hàng.");
    return res.json() as Promise<{ receipt: OrderReceipt; accessToken?: string }>;
  };

  useEffect(() => {
    let cancelled = false;
    const cached = getOrderReceipt(orderId);
    const token = cached?.accessToken ?? getOrderAccess(orderId);
    if (cached) {
      setReceipt(cached);
    }

    // Old links can be upgraded from a completed checkout snapshot. New
    // receipts also have a private cookie, so the bare URL works on revisit.
    lookup(token, cached?.order.phone || getOrderSearchPhone(orderId)).then((data) => {
      if (cancelled) return;
      const updated = { ...data.receipt, accessToken: data.accessToken };
      // The old browser snapshot retains its exact product images if an
      // order predates structured server storage.
      const merged = cached ? { ...cached, accessToken: data.accessToken } : updated;
      if (!merged.redacted) rememberOrderReceipt(merged);
      setReceipt(merged);
    }).catch(() => {
      if (!cancelled && !cached) setReceipt(null);
    });
    return () => { cancelled = true; };
    // orderId is the only route input; each visit reads its own grant.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const verifyPhone = async (event: React.FormEvent) => {
    event.preventDefault();
    setLookingUp(true);
    setLookupError("");
    try {
      const data = await lookup(undefined, phone, true);
      const updated = { ...data.receipt, accessToken: data.accessToken };
      if (!updated.redacted) rememberOrderReceipt(updated);
      setReceipt(updated);
    } catch {
      setLookupError("Không thể xác minh đơn hàng. Kiểm tra số điện thoại đã đặt hàng rồi thử lại.");
    } finally {
      setLookingUp(false);
    }
  };

  const copyOrderId = async () => {
    setCopiedLink(orderId);
    try {
      await navigator.clipboard.writeText(orderId);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("error");
    }
  };

  return (
    <div className={embedded ? "checkout-page mt-5" : "checkout-page mx-auto max-w-[600px] px-4 pb-12 pt-6 sm:px-6 min-[1200px]:px-8 min-[1200px]:pt-8"}>

      {receipt === undefined ? (
        <div className="flex min-h-52 items-center justify-center" role="status" aria-label="Đang tải đơn hàng"><Loader2 className="h-7 w-7 animate-spin" /></div>
      ) : (
        <>
          {receipt && <section className="mb-6 text-center">
            {receipt && (
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-8 w-8" />
              </div>
            )}
            <h1 className="text-2xl font-bold tracking-tight text-[#1a1a1a] md:text-3xl">Đơn Hàng Đang Xử Lí</h1>
            {!embedded && (
              <>
                <div className="mt-4 inline-flex max-w-full flex-wrap items-center justify-center gap-2">
                  <span className="text-sm font-medium text-[#666666]">Mã Đơn Hàng :</span>
                  <div className="inline-flex items-center gap-2 rounded-full bg-white py-1 pl-4 pr-1 text-[#1a1a1a]">
                    <span className="select-all font-bold tracking-wide">{orderId}</span>
                    <button type="button" onClick={copyOrderId} aria-label="Sao chép mã đơn hàng" title="Sao chép mã đơn hàng" className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#f1f1ef] transition-colors hover:bg-[#e5e5e3] focus-visible:outline-2 focus-visible:outline-[#163832]">
                      {copyStatus === "copied" ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <p className="sr-only" role="status">{copyStatus === "copied" ? "Đã sao chép mã đơn hàng" : ""}</p>
                {copyStatus === "error" && <div className="mt-2"><p className="text-xs text-[#666666]">Không thể tự sao chép. Hãy sao chép mã đơn hàng bên dưới.</p><input readOnly value={copiedLink} onFocus={(event) => event.target.select()} className="mt-2 w-full max-w-lg rounded-xl border border-[#e5e5e3] bg-white px-3 py-2 text-xs" /></div>}
              </>
            )}
          </section>}

          {!receipt && !embedded && <h1 className="mb-5 text-center text-2xl font-bold tracking-tight text-[#1a1a1a]">Tra Cứu Đơn Hàng</h1>}
          {receipt ? <OrderReceiptDetails receipt={receipt} /> : (
            <section className="rounded-2xl bg-white p-5 text-center sm:p-6">
              <p className="text-sm font-semibold text-[#1a1a1a]">Mã Đơn Hàng: {orderId}</p>
              <p className="mt-2 text-sm text-[#666666]">Nhập số điện thoại lúc đặt hàng để xem lại thông tin.</p>
              <form onSubmit={verifyPhone} className="mx-auto mt-4 flex max-w-sm flex-col gap-3">
                <input aria-label="Số Điện Thoại" type="tel" inputMode="numeric" required pattern="0[0-9]{9}" value={phone} onChange={(event) => setPhone(event.target.value.replace(/[^0-9]/g, "").slice(0, 10))} placeholder="Số Điện Thoại" className="rounded-xl border border-[#e5e5e3] px-4 py-3 text-sm" />
                <button type="submit" disabled={lookingUp} className="rounded-full bg-[#1a1a1a] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{lookingUp ? "Đang xác minh..." : "Xem Đơn Hàng"}</button>
                {lookupError && <p role="alert" className="text-xs text-red-600">{lookupError}</p>}
              </form>
            </section>
          )}

        </>
      )}
    </div>
  );
}

function OrderReceiptDetails({ receipt }: { receipt: OrderReceipt }) {
  const { order, products } = receipt;
  const amounts = getReceiptAmounts(receipt);
  const count = products.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <div className="space-y-4 sm:space-y-5">
      <section className="rounded-2xl bg-white p-4 sm:p-6">

            <h2 className="text-lg font-semibold text-[#1a1a1a]">Thông Tin Đặt Hàng</h2>
            {receipt.redacted ? <p className="mt-3 text-sm text-[#666666]">Thông tin cá nhân được ẩn khi tra cứu bằng số điện thoại.</p> : <dl className="mt-4 grid grid-cols-1 gap-4">
              <Detail label="Tên">{order.customerName}</Detail>
              <Detail label="Số Điện Thoại">{order.phone}</Detail>
              <div className="min-w-0"><Detail label="Địa Chỉ Giao Hàng">{order.address}</Detail></div>
              {order.note?.trim() && <div className="min-w-0"><Detail label="Ghi Chú">{order.note}</Detail></div>}
            </dl>}
      </section>
      <section className="rounded-2xl bg-white p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-[#1a1a1a]">Thông Tin Thanh Toán</h2>
            <dl className="mt-4 space-y-3">
              <MoneyRow label="Tiền Hàng" value={amounts.itemTotal} />
              <MoneyRow label="Phí Ship" value={amounts.shippingFee} />
              <MoneyRow label="Tổng Thanh Toán" value={amounts.total} strong />
              <div className="flex justify-between gap-3 border-t border-[#e5e5e3] pt-3 text-sm text-[#666666]"><dt>Hình Thức Thanh Toán</dt><dd className="font-semibold text-[#1a1a1a]">{amounts.isCOD ? "COD" : "Chuyển Khoản"}</dd></div>
              {amounts.isCOD ? (
                <>
                  {amounts.deposit > 0 && <MoneyRow label="Tiền Cọc Đã Chuyển" value={amounts.deposit} red />}
                  <MoneyRow label="Thanh Toán Khi Nhận Hàng" value={amounts.dueOnDelivery} strong />
                </>
              ) : (
                <MoneyRow label="Đã Thanh Toán" value={amounts.transferAmount} strong />
              )}
            </dl>
      </section>

      <section className="rounded-2xl bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-lg font-semibold text-[#1a1a1a]">Chi Tiết Đơn Hàng</h2>
          <span className="rounded-full bg-[#f1f1ef] px-2.5 py-1 text-xs font-semibold text-[#666666]">{count} Sản Phẩm</span>
        </div>
        <ul className="mt-3 divide-y divide-[#e5e5e3]">
          {products.map((item, index) => (
            <li key={`${item.productId}-${item.color}-${item.warranty}-${index}`} className="py-3.5 last:pb-0">
              <OrderProductLine item={item} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
