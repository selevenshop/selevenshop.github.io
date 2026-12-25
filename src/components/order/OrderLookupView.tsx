"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Search, ChevronRight } from "lucide-react";
import {
  isOrderId,
  isOrderPhone,
  rememberOrderSearchPhone,
} from "@/lib/order-search";
import { OrderConfirmationView } from "@/components/order/OrderConfirmationView";

type Mode = "order" | "phone";
type FoundOrder = { orderId: string };

export function OrderLookupView({
  mode = "order",
  value = "",
}: {
  mode?: Mode;
  value?: string;
}) {
  const router = useRouter();
  const [phone, setPhone] = useState(mode === "phone" ? value : "");
  const [input, setInput] = useState(value);
  const [error, setError] = useState("");
  const [found, setFound] = useState<FoundOrder[] | undefined>(undefined);
  const [phoneError, setPhoneError] = useState("");

  useEffect(() => {
    if (!phone) return;
    const controller = new AbortController();
    fetch("/api/order/by-phone", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok)
          throw new Error(data.message || "Không thể xem danh sách đơn hàng.");
        const orders = data.orders as FoundOrder[];
        orders.forEach(({ orderId }) =>
          rememberOrderSearchPhone(orderId, phone),
        );
        setFound(orders);
      })
      .catch((error: Error) => {
        if (error.name === "AbortError") return;
        setPhoneError(error.message);
        setFound([]);
      });
    return () => controller.abort();
  }, [phone]);

  const advance = (event: FormEvent) => {
    event.preventDefault();
    const query = input.trim().toUpperCase();
    if (isOrderId(query)) {
      setError("");
      router.push(`/search/order=${query}`);
    } else if (isOrderPhone(query)) {
      setError("");
      setPhoneError("");
      setFound(undefined);
      setPhone(query);
    } else {
      setError(
        "Vui lòng nhập mã đơn gồm 8 ký tự hoặc số điện thoại gồm 10 số.",
      );
    }
  };

  return (
    <div className="checkout-page mx-auto max-w-[600px] px-4 pb-12 pt-6 sm:px-6 min-[1200px]:px-8 min-[1200px]:pt-8">
      <h1 className="mb-5 text-center text-2xl font-bold tracking-tight text-[#1a1a1a]">
        Tra Cứu Đơn Hàng
      </h1>
      {mode === "phone" && (
        <p className="mb-3 text-sm">
          Chỉ hiện đơn còn quyền xem trên trình duyệt này. Trên thiết bị khác,
          hãy dùng mã đơn và số điện thoại.
        </p>
      )}
      <section className="rounded-2xl bg-white p-4 sm:p-6">
        <div className="mb-3 flex gap-2">
          <Link
            href="/search/order"
            className={`rounded-full px-4 py-2 text-sm font-semibold ${mode === "order" ? "bg-[#163832] text-white" : "bg-[#f1f1ef] text-[#163832]"}`}
          >
            Mã Đơn Hàng
          </Link>
          <Link
            href="/search/phone"
            className={`rounded-full px-4 py-2 text-sm font-semibold ${mode === "phone" ? "bg-[#163832] text-white" : "bg-[#f1f1ef] text-[#163832]"}`}
          >
            Số Điện Thoại
          </Link>
        </div>
        <form onSubmit={advance} className="space-y-3">
          <div className="relative">
            <input
              id="search-order"
              aria-label={mode === "phone" ? "Số Điện Thoại" : "Mã Đơn Hàng"}
              required
              autoComplete="off"
              value={input}
              inputMode={mode === "phone" ? "tel" : "text"}
              onChange={(event) => {
                setInput(
                  event.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, "")
                    .slice(0, 10),
                );
                setError("");
              }}
              placeholder={
                mode === "phone" ? "Nhập Số Điện Thoại" : "Nhập Mã Đơn Hàng"
              }
              className="h-12 w-full rounded-full border border-[#e5e5e3] pl-4 pr-14 text-sm uppercase text-[#1a1a1a] placeholder:normal-case"
            />
            <button
              type="submit"
              aria-label="Tìm đơn hàng"
              className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#1a1a1a] text-white"
            >
              <Search className="h-5 w-5" />
            </button>
          </div>
          {error && (
            <p className="text-xs text-red-600" role="alert">
              {error}
            </p>
          )}
        </form>
      </section>

      {mode === "order" && value && (
        <OrderConfirmationView key={value} orderId={value} embedded />
      )}
      {phone && (
        <section className="mt-4 rounded-2xl bg-white p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-[#1a1a1a]">
            Danh Sách Đơn Hàng
          </h2>
          {found === undefined ? (
            <div className="flex justify-center py-7">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : phoneError ? (
            <div className="mt-4">
              <p className="text-sm leading-relaxed text-[#666666]">
                {phoneError}
              </p>
              <Link
                href="/search/order"
                className="mt-3 inline-block rounded-full bg-[#f1f1ef] px-4 py-2 text-sm font-semibold"
              >
                Tra cứu bằng mã đơn
              </Link>
            </div>
          ) : found.length === 0 ? (
            <p className="mt-4 text-sm text-[#666666]">
              Không tìm thấy đơn hàng.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#e5e5e3]">
              {found.map((item) => (
                <li key={item.orderId}>
                  <Link
                    href={`/search/order=${item.orderId}`}
                    onClick={() =>
                      rememberOrderSearchPhone(item.orderId, phone)
                    }
                    className="flex items-center justify-between gap-3 py-3 text-sm font-semibold hover:text-[#3b8d82]"
                  >
                    <span>{item.orderId}</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
