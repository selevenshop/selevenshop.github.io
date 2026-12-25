import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { OrderConfirmationView } from "@/components/order/OrderConfirmationView";
import { isOrderId } from "@/lib/order-receipt";

export const metadata: Metadata = {
  title: "Đơn Hàng | Seleven",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function CheckoutReceiptPage({ params }: { params: Promise<{ category: string }> }) {
  const raw = (await params).category;
  let category: string;
  try { category = decodeURIComponent(raw); } catch { notFound(); }
  if (!category.startsWith("checkout=")) notFound();
  const orderId = category.slice("checkout=".length);
  if (!isOrderId(orderId)) notFound();
  return <OrderConfirmationView key={orderId} orderId={orderId} />;
}
