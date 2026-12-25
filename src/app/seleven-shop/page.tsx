import React from "react";
import Link from "next/link";
import { FaqSection } from "@/components/home/FaqSection";

export default function SelevenShopPage() {
  return (
    <>
      <div className="mx-auto max-w-4xl px-4 py-12 md:px-8 md:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#666666]">
          Our Story
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#1a1a1a] md:text-4xl">
          Elegant. Functional. Sustainable.{" "}
          <span className="brand_font font-normal">tineeOWL</span>
        </h1>
        <p className="mt-6 text-base leading-relaxed text-[#666666]">
          At tineeOWL, we believe everyday tech accessories should feel as good as
          they look. Our signature DuneX series combines a tactile sandstone-textured
          finish with precision-engineered protection, rounded action buttons, and
          strong MagSafe compatibility.
        </p>
        <div className="mt-8 overflow-hidden rounded-2xl bg-[#f5f5f3]">
          <img
            src="/images/Tinee_Owl_gallery_1.jpg"
            alt="tineeOWL Story"
            className="h-80 w-full object-cover md:h-96"
          />
        </div>
        <div className="mt-8">
          <Link
            href="/chuot/logitech-gaming"
            className="inline-block rounded-full bg-[#1a1a1a] px-7 py-3 text-sm font-semibold text-white hover:bg-black/85"
          >
            Explore DuneX Cases
          </Link>
        </div>
      </div>
      <FaqSection />
    </>
  );
}
