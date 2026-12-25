import React from "react";

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col">
      <div className="relative aspect-square w-full rounded-2xl bg-[#f3efe8] animate-pulse">
        <div className="absolute left-3 top-3 h-6 w-10 rounded-full bg-[#e6e1d8]" />
        <div className="absolute left-3 top-12 flex flex-col gap-1.5">
          <div className="h-5 w-5 rounded-md bg-[#e6e1d8]" />
          <div className="h-5 w-5 rounded-md bg-[#e6e1d8]" />
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-0.5">
        <div className="h-6 w-3/4 rounded-md bg-[#e6e1d8] animate-pulse" />
        <div className="h-5 w-1/2 rounded-md bg-[#e6e1d8] animate-pulse" />
        <div className="mt-2.5 flex items-center gap-3">
          <div className="h-5 w-5 rounded-full bg-[#e6e1d8] animate-pulse" />
          <div className="h-5 w-5 rounded-full bg-[#e6e1d8] animate-pulse" />
        </div>
      </div>
    </div>
  );
}
