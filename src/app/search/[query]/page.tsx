import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { OrderLookupView } from "@/components/order/OrderLookupView";
import { isOrderId, isOrderPhone } from "@/lib/order-search";

export const metadata: Metadata = {
  title: "Tra Cứu Đơn Hàng | Seleven",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function SearchQueryPage({ params }: { params: Promise<{ query: string }> }) {
  const raw = (await params).query;
  let query: string;
  try { query = decodeURIComponent(raw); } catch { notFound(); }
  if (query === "order") redirect("/search/phone");
  if (query === "phone") return <OrderLookupView mode="phone" />;
  if (query.startsWith("order=")) {
    const value = query.slice(6);
    if (!isOrderId(value)) notFound();
    return <OrderLookupView key={query} mode="order" value={value} />;
  }
  if (query.startsWith("phone=")) {
    const value = query.slice(6);
    if (!isOrderPhone(value)) notFound();
    return <OrderLookupView key={query} mode="phone" value={value} />;
  }
  notFound();
}
