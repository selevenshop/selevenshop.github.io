import React from "react";
import { HeroSlideshow } from "@/components/home/HeroSlideshow";
import { CollectionSlider } from "@/components/home/CollectionSlider";
import { BrandStoryRichText } from "@/components/home/BrandStoryRichText";
import { BestSellersSection } from "@/components/home/BestSellersSection";
import { ScrollReveal } from "@/components/ui/ScrollReveal";

export function HomeView({
  category = "chuot",
  activeTab = "logitech-gaming",
}: {
  category?: string;
  activeTab?: string;
}) {
  return (
    <>
      <BestSellersSection category={category} activeTab={activeTab} />
    </>
  );
}
