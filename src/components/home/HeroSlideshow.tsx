"use client";

import React from "react";
import Link from "next/link";

export function HeroSlideshow() {
  return (
    <section className="relative -mt-16 w-full overflow-hidden bg-[#e7d6c4]">
      <div className="relative h-[540px] w-full md:h-[660px] lg:h-[740px]">
        <img
          src="/images/main_banner_18_mobile.jpg"
          alt="tineeOWL DuneX Collection"
          className="h-full w-full object-cover object-center md:hidden"
        />
        <img
          src="/images/amazon_mobile_desktop_size_2.png"
          alt="tineeOWL DuneX Collection"
          className="hidden h-full w-full object-cover object-center md:block"
        />

        {/* Centered bottom CTA */}
        <div className="absolute inset-x-0 bottom-10 flex justify-center px-4 md:bottom-14 animate-fade-up">
          <Link
            href="/chuot/logitech-gaming"
            className="inline-flex items-center justify-center rounded-full bg-[#4ba89b] px-8 py-3 text-sm font-semibold text-white shadow-lg transition-all duration-300 hover:scale-105 hover:bg-[#3b8d82]"
          >
            Shop DuneX Collection
          </Link>
        </div>
      </div>
    </section>
  );
}
