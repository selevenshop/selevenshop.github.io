"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Loader2, Search } from "lucide-react";
import { isOrderId, isOrderPhone } from "@/lib/order-search";
import { OrderConfirmationView } from "@/components/order/OrderConfirmationView";

type FoundOrder = { orderId: string };

export function OrderLookupView({ mode = "phone", value = "" }: {
  mode?: "order" | "phone"; value?: string;
}) {
  const [phone, setPhone] = useState(mode === "phone" ? value : "");
  const [error, setError] = useState("");
  const [found, setFound] = useState<FoundOrder[]>();
  const [busy, setBusy] = useState(false);
  const [initialPhone] = useState(mode === "phone" ? value : "");

  async function search(number: string) {
    if (!isOrderPhone(number)) {
      setError("Vui lòng nhập số điện thoại 10 chữ số bắt đầu bằng 0.");
      return;
    }
    setBusy(true);
    setError("");
    setFound(undefined);
    try {
      const res = await fetch("/api/order/by-phone", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: number }), cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.message || "Không thể tra cứu đơn hàng.");
      setFound(data.orders.filter((item: FoundOrder) => isOrderId(item.orderId)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tra cứu đơn hàng.");
    } finally { setBusy(false); }
  }

  useEffect(() => {
    if (initialPhone) void search(initialPhone);
    // Legacy phone links still work.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPhone]);

  if (mode === "order" && value) return (
    <div className="order-page mx-auto max-w-[600px] px-4 pb-12 pt-6 sm:px-6">
      <Link href="/search/phone" className="text-sm font-semibold text-[#163832]">← Tra cứu bằng số điện thoại</Link>
      <OrderConfirmationView key={value} orderId={value} />
    </div>
  );

  function submit(event: FormEvent) { event.preventDefault(); void search(phone); }

  return (
    <div className="order-page mx-auto max-w-[600px] px-4 pb-12 pt-6 sm:px-6">
      <section className="p-4 sm:p-6">
        <h1 className="mb-4 text-center text-xl font-bold text-[#1a1a1a]">Tra Cứu Đơn Hàng</h1>
        <form onSubmit={submit} className="space-y-3">
          <div className="relative">
            <input aria-label="Số điện thoại" type="tel" inputMode="tel" autoComplete="tel-national"
              required disabled={busy} value={phone} onChange={e => { setPhone(e.target.value.replace(/\D/g, "").slice(0, 10)); setError(""); setFound(undefined); }}
              placeholder="Nhập SĐT Đặt Hàng"
              className="h-12 w-full rounded-full border border-[#e5e5e3] bg-white pl-4 pr-24 text-sm text-[#1a1a1a]" />
            <button type="submit" disabled={busy} aria-label="Tìm đơn hàng"
              className="absolute right-1.5 top-1/2 flex h-9 -translate-y-1/2 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold bg-[#1a1a1a] text-white disabled:cursor-wait disabled:opacity-50">
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
              <span>Tìm</span>
            </button>
          </div>
          {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
        </form>
      {found && <section className="mt-5">
        {found.length === 0 ? <p className="mt-4 text-sm text-[#666666]">Không tìm thấy đơn hàng.</p> :
          <ul className="space-y-4">
            {found.map(item => <li key={item.orderId} className="rounded-2xl bg-white p-4 sm:p-5">
              <OrderConfirmationView orderId={item.orderId} embedded />
            </li>)}
          </ul>}
      </section>}
      </section>
    </div>
  );
}
