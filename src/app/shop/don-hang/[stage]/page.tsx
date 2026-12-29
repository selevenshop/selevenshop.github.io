import { notFound } from "next/navigation";
import { DonHangView } from "@/components/shop/DonHangView";
import { stageFromSlug } from "@/lib/shop-orders";

export default async function OrderStagePage({
  params,
}: {
  params: Promise<{ stage: string }>;
}) {
  const stage = stageFromSlug((await params).stage);
  if (!stage) notFound();
  return <DonHangView key={stage} stage={stage} />;
}
