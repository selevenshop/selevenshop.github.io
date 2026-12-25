"use client";

import React from "react";
import { ANNOUNCEMENT_TEXT } from "@/data/site";

export function AnnouncementBar() {
  return (
    <div className="w-full overflow-hidden bg-[#f7c644] py-2 text-xs font-medium text-[#163832]">
      <div className="animate-marquee flex items-center gap-12 whitespace-nowrap">
        {Array.from({ length: 6 }).map((_, idx) => (
          <span key={idx} className="inline-block tracking-wide">
            {ANNOUNCEMENT_TEXT}
          </span>
        ))}
      </div>
    </div>
  );
}
