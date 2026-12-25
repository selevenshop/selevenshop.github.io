"use client";

import React, { useState } from "react";

export function SelevenLogo({
  light = false,
  horizontal = false,
  hoverScale = true,
}: {
  light?: boolean;
  horizontal?: boolean;
  hoverScale?: boolean;
}) {
  const [animating, setAnimating] = useState(false);
  const color = light ? "#ffffff" : "#1f3732";
  const inverse = light ? "#1f3732" : "#ffffff";

  return (
    <div
      onMouseEnter={() => {
        if (!animating) setAnimating(true);
      }}
      className={`logo-wrap flex ${
        horizontal
          ? "flex-row items-center gap-2"
          : "flex-col items-center"
      } leading-none select-none cursor-pointer ${
        hoverScale ? "transition-transform duration-200 hover:scale-105" : ""
      }`}
    >
      <span
        className="brand_font text-[28px] font-bold tracking-tight"
        style={{ color }}
      >
        Seleven
      </span>

      <div
        aria-label="7/11 logo"
        className={`relative grid grid-cols-2 items-center overflow-hidden rounded-full font-[family-name:var(--font-brand)] ${
          horizontal ? "" : "mt-1"
        }`}
        style={{ backgroundColor: color, width: "48px", height: "24px" }}
      >
        {/* Base layer: pure white numbers on #1f3732 */}
        <span
          className="flex h-full w-full items-center justify-center pl-[1.5px] -translate-y-[0.5px] text-[15px] leading-none"
          style={{ color: inverse }}
        >
          7
        </span>
        <span
          className="flex h-full w-full items-center justify-center pr-[1.5px] -translate-y-[0.5px] text-[15px] leading-none"
          style={{ color: inverse }}
        >
          11
        </span>

        {/* Overlay layer: white pill + #1f3732 numbers clipped in sync */}
        <div
          onAnimationEnd={() => setAnimating(false)}
          className={`logo-overlay-pill absolute inset-0 grid grid-cols-2 items-center ${
            animating ? "logo-overlay-animating" : ""
          }`}
          style={{ backgroundColor: inverse }}
        >
          <span
            className="flex h-full w-full items-center justify-center pl-[1.5px] -translate-y-[0.5px] text-[15px] leading-none"
            style={{ color }}
          >
            7
          </span>
          <span
            className="flex h-full w-full items-center justify-center pr-[1.5px] -translate-y-[0.5px] text-[15px] leading-none"
            style={{ color }}
          >
            11
          </span>
        </div>
      </div>
    </div>
  );
}
