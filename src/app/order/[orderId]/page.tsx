import { notFound, redirect } from "next/navigation";
import { isOrderId } from "@/lib/order-receipt";
export default async function LegacyOrderPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  if (!isOrderId(orderId)) notFound();
  redirect(`/search/order=${orderId}`);
}
