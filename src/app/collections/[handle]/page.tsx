import React from "react";
import { redirect } from "next/navigation";
import { CollectionView } from "@/components/views/CollectionView";

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  if (handle === "shop-all") redirect("/chuot/logitech-gaming");
  return <CollectionView handle={handle} />;
}
