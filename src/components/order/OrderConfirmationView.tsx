"use client";

import { useEffect, useState } from "react";
import { Check, CheckCircle2, Copy, Loader2 } from "lucide-react";
import { Price } from "@/components/ui/Price";
import { OrderProductLine } from "@/components/order/OrderProductLine";
import { getReceiptAmounts, type OrderReceipt } from "@/lib/order-receipt";

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-[#666666]">{label}</dt>
      <dd className="mt-1 break-words text-sm font-semibold text-[#1a1a1a]">{children}</dd>
    </div>
  );
}

function MoneyRow({ label, value, status, strong = false, red = false, uniform = false }: { label: string; value: number; status?: string; strong?: boolean; red?: boolean; uniform?: boolean }) {
  return (
    <div className={`flex items-start justify-between gap-4 ${uniform ? "text-sm font-bold text-[#163832]" : strong ? "text-base font-bold text-[#163832]" : red ? "text-sm font-semibold text-red-600" : "text-sm text-[#666666]"}`}>
      <dt className="min-w-0">{label}{status && <span className="mt-0.5 block text-xs font-normal text-[#926a25]">{status}</span>}</dt>
      <dd className={strong || uniform ? "shrink-0 font-bold" : "shrink-0 font-semibold"}><Price value={value} /></dd>
    </div>
  );
}

function customerStage(stage?: string) {
  if (stage === "Đã Giao" || stage === "Đã Tất Toán") return { label: "Đã Giao", style: "bg-green-100 text-green-800", showCode: true };
  if (stage === "Đang Vận Chuyển") return { label: "Đang Vận Chuyển", style: "bg-orange-100 text-orange-800", showCode: true };
  return { label: "Đang Xử Lí", style: "bg-blue-100 text-blue-800", showCode: false };
}

export function OrderConfirmationView({ orderId, embedded = false }: { orderId: string; embedded?: boolean }) {
  const [receipt, setReceipt] = useState<OrderReceipt | null | undefined>(undefined);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");
  const [copiedLink, setCopiedLink] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/order/lookup", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }), cache: "no-store", signal: controller.signal,
    }).then(async res => {
      if (!res.ok) throw new Error("Không tìm thấy đơn hàng.");
      const data = await res.json();
      if (!controller.signal.aborted) setReceipt(data.receipt);
    }).catch(() => { if (!controller.signal.aborted) setReceipt(null); });
    return () => controller.abort();
  }, [orderId]);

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
    <div className={embedded ? "order-page" : "order-page mx-auto max-w-[600px] px-4 pb-12 pt-6 sm:px-6 min-[1200px]:px-8 min-[1200px]:pt-8"}>

      {receipt === undefined ? (
        <div className="flex min-h-52 items-center justify-center" role="status" aria-label="Đang tải đơn hàng"><Loader2 className="h-7 w-7 animate-spin" /></div>
      ) : (
        <>
          {receipt && embedded && (() => {
            const stage = customerStage(receipt.order.stage ?? receipt.legacyRow?.[2]?.split("\nTrạng thái: ")[1]);
            return <>
              <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${stage.style}`}>{stage.label}</span>
                {stage.showCode && <div className="flex items-center gap-1.5 text-sm font-semibold text-[#163832]">
                  <span>{orderId}</span>
                  <button type="button" onClick={copyOrderId} aria-label="Sao chép mã đơn hàng" title="Sao chép mã đơn hàng"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#f1f1ef] hover:bg-[#e5e5e3]">
                    {copyStatus === "copied" ? <Check className="h-4 w-4 text-green-700" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>}
              </header>
              {stage.showCode && copyStatus === "error" && <p role="alert" className="mb-2 text-xs text-red-600">Không thể sao chép mã đơn.</p>}
              {stage.showCode && copyStatus === "copied" && <span className="sr-only" role="status">Đã sao chép mã đơn hàng</span>}
            </>;
          })()}
          {receipt && !embedded && <section className="mb-6 text-center">
            {receipt && (
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-8 w-8" />
              </div>
            )}
            <h1 className="text-2xl font-bold tracking-tight text-[#1a1a1a] md:text-3xl">Đơn Hàng {customerStage(receipt.order.stage).label}</h1>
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

          {!receipt && !embedded && <h1 className="mb-5 text-center text-xl font-bold tracking-tight text-[#1a1a1a]">Tra Cứu Đơn Hàng</h1>}
          {receipt ? <OrderReceiptDetails receipt={receipt} embedded={embedded} /> : (
            <section className="rounded-2xl bg-white p-5 text-center sm:p-6">
              {!embedded && <p className="text-sm font-semibold text-[#1a1a1a]">Mã Đơn Hàng: {orderId}</p>}
              <p className="mt-2 text-sm text-[#666666]">Không thể mở đơn hàng. Vui lòng tra cứu lại bằng số điện thoại.</p>
            </section>
          )}

        </>
      )}
    </div>
  );
}

function OrderReceiptDetails({ receipt, embedded }: { receipt: OrderReceipt; embedded: boolean }) {
  if (receipt.legacyRow) {
    const labels = ["Mã Đơn Hàng", "Sản Phẩm", "Thanh Toán", "Thông Tin Khách Hàng", "Ghi Chú"];
    return <dl className="space-y-4">
      {receipt.legacyRow.map((value, index) => value && !(embedded && index === 0) && <div key={index}>
        <dt className="text-sm font-semibold text-[#163832]">{labels[index] ?? "Thông Tin"}</dt>
        <dd className="mt-1 whitespace-pre-wrap break-words text-sm text-[#1a1a1a]">{value}</dd>
      </div>)}
    </dl>;
  }
  return <StructuredReceiptDetails receipt={receipt} embedded={embedded} />;
}

function StructuredReceiptDetails({ receipt, embedded }: { receipt: OrderReceipt; embedded: boolean }) {
  const { order, products } = receipt;
  const amounts = getReceiptAmounts(receipt);
  const count = products.reduce((sum, item) => sum + item.quantity, 0);
  if (embedded) {
    return <div className="space-y-3 text-sm">
      {!receipt.redacted && <div className="space-y-0.5 text-[#1a1a1a]">
        <p className="flex flex-wrap items-center gap-x-2 font-semibold">
          {[order.customerName, order.phone].filter(Boolean).map((value, index) => <span key={index} className="inline-flex items-center gap-2">
            {index > 0 && <span aria-hidden="true">·</span>}{value}
          </span>)}
        </p>
        {order.address && <p className="break-words text-[#526b66]">{order.address}</p>}
        {order.email && <p className="break-words text-[#526b66]">{order.email}</p>}
        {order.createdAt && <p className="text-xs text-[#666666]">{new Date(order.createdAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</p>}
        {order.note?.trim() && <p className="whitespace-pre-wrap break-words text-xs italic text-[#666666]">*Ghi Chú : {order.note}</p>}
      </div>}
      <ul>
        {products.map((item, index) => <li key={`${item.productId}-${index}`} className="py-2">
          <OrderProductLine item={item} />
        </li>)}
      </ul>
      <dl className="space-y-1.5 border-t border-[#e5e5e3] pt-3 text-sm">
        <MoneyRow uniform label="Đơn Hàng" value={amounts.itemTotal} />
        <MoneyRow uniform label="Phí Ship" value={amounts.shippingFee} />
        <div className="flex justify-between gap-4 font-bold text-[#163832]">
          <dt>Tổng Đơn</dt><dd><Price value={amounts.total} /></dd>
        </div>
        <div className="flex items-start justify-between gap-4 pt-4 font-bold text-[#163832]">
          <dt>Phương Thức Thanh Toán</dt>
          <dd className="shrink-0 text-right">{order.paymentMethod ?? "Chuyển Khoản"}</dd>
        </div>
        {!amounts.isCOD && <div className="flex items-start justify-between gap-4 font-bold text-[#163832]">
          <dt>Đã Thanh Toán</dt>
          <dd className="shrink-0 text-right text-green-700"><Price value={amounts.transferAmount} /></dd>
        </div>}
        {amounts.isCOD ? <>
          <div className="flex justify-between gap-4 font-bold text-[#163832]"><dt>Cọc Ship</dt><dd className="text-green-700"><Price value={amounts.deposit} /></dd></div>
          <div className="flex justify-between gap-4 font-bold text-[#163832]"><dt>Thanh Toán Khi Nhận</dt><dd className={amounts.dueOnDelivery > 0 ? "text-red-600" : "text-black"}><Price value={amounts.dueOnDelivery} /></dd></div>
        </> : <div className="flex justify-between gap-4 font-bold text-[#163832]">
          <dt>Thanh Toán Khi Nhận</dt><dd className={amounts.dueOnDelivery > 0 ? "text-red-600" : "text-black"}><Price value={amounts.dueOnDelivery} /></dd>
        </div>}
      </dl>
    </div>;
  }
  const sectionClass = embedded ? "border-t border-[#d9d9d5] pt-4" : "rounded-2xl bg-white p-4 sm:p-6";
  return (
    <div className="space-y-4 sm:space-y-5">
      {!receipt.redacted && <section className={sectionClass}>

            <h2 className="text-lg font-semibold text-[#1a1a1a]">Thông Tin Đặt Hàng</h2>
            <dl className="mt-4 grid grid-cols-1 gap-4">
              <Detail label="Tên">{order.customerName}</Detail>
              <Detail label="Số Điện Thoại">{order.phone}</Detail>
              {order.email && <Detail label="Email">{order.email}</Detail>}
              {order.createdAt && <Detail label="Thời Gian">{new Date(order.createdAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</Detail>}
              {order.address && <Detail label="Địa Chỉ Giao Hàng">{order.address}</Detail>}
              {order.note?.trim() && <div className="min-w-0"><Detail label="Ghi Chú">{order.note}</Detail></div>}
            </dl>
      </section>}
      <section className={sectionClass}>
            <h2 className="text-lg font-semibold text-[#1a1a1a]">Thông Tin Thanh Toán</h2>
            <dl className="mt-4 space-y-3">
              <MoneyRow label="Tiền Hàng" value={amounts.itemTotal} />
              <MoneyRow label="Phí Ship" value={amounts.shippingFee} />
              <MoneyRow label="Tổng Thanh Toán" value={amounts.total} strong />
              <div className="flex justify-between gap-3 border-t border-[#e5e5e3] pt-3 text-sm text-[#666666]"><dt>Hình Thức Thanh Toán</dt><dd className="font-semibold text-[#1a1a1a]">{receipt.order.paymentMethod ?? "Chuyển Khoản"}</dd></div>
              {amounts.isCOD ? (
                <>
                  {amounts.deposit > 0 && <MoneyRow label="Tiền Cọc Đã Chuyển" value={amounts.deposit} red />}
                  <MoneyRow label="Thanh Toán Khi Nhận Hàng" value={amounts.dueOnDelivery} strong />
                </>
              ) : (
                <><MoneyRow label="Đã Thanh Toán" value={amounts.transferAmount} strong />{amounts.dueOnDelivery > 0 && <MoneyRow label="Còn Lại" value={amounts.dueOnDelivery} red />}</>
              )}
            </dl>
      </section>

      <section className={sectionClass}>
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
