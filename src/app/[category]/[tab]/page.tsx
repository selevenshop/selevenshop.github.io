import React from "react";
import { HomeView } from "@/components/views/HomeView";

export default async function CategoryTabPage({
  params,
}: {
  params: Promise<{ category: string; tab: string }>;
}) {
  const { category, tab } = await params;
  return <HomeView category={category} activeTab={tab} />;
}
