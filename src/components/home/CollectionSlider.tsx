"use client";

import React from "react";
import Link from "next/link";
import { GEAR_CATE } from "@/data/collections";
import { GearGlyph } from "@/components/ui/GearGlyph";

export function CollectionSlider() {
  return (
    <section className="mx-auto max-w-[1400px] px-4 py-10 md:px-8 md:py-14">
      <div className="no-scrollbar flex justify-start gap-4 overflow-x-auto scroll-smooth px-2 py-2 md:justify-center md:gap-8">
        {GEAR_CATE.map((col, idx) => {
          const isNew = idx < 2;
          return (
            <Link
              key={col.handle}
              href={col.href}
              className="group relative flex w-32 flex-shrink-0 flex-col items-center p-2 text-center transition-transform duration-300 hover:-translate-y-1.5 sm:w-36"
            >
              {isNew && (
                <span className="absolute right-2 top-1 z-10 rounded-full bg-[#f7c644] px-2 py-0.5 text-[10px] font-bold text-[#163832] shadow-xs">
                  New!
                </span>
              )}
              <div className="flex h-28 w-full items-center justify-center overflow-hidden">
                <GearGlyph
                  name={col.icon}
                  className="h-20 w-20 transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <span className="mt-2.5 text-xs font-semibold text-[#163832] sm:text-sm">
                {col.title}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
