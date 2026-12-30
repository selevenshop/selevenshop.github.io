"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { OrderStageIcon } from "./OrderStageIcon";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  stages,
  stageSlugs,
  stageFromSlug,
  type Stage,
} from "@/lib/shop-orders";

import { OrderToolbarTarget } from "./OrderToolbarContext";

const colors = {
  "Đang Xử Lí": ["bg-blue-100", "text-blue-800"],
  "Đang Vận Chuyển": ["bg-orange-100", "text-orange-800"],
  "Đã Giao": ["bg-green-100", "text-green-800"],
  "Đã Tất Toán": ["bg-red-100", "text-red-800"],
} satisfies Record<Stage, [string, string]>;

function OrderTabs({ stage }: { stage: Stage }) {
  const activeLink = useRef<HTMLAnchorElement>(null);
  const [pill, setPill] = useState({ left: 0, width: 0 });

  useLayoutEffect(() => {
    const link = activeLink.current;
    if (!link) return;
    const measure = () => {
      setPill({ left: link.offsetLeft, width: link.offsetWidth });
    };
    measure();
    link.scrollIntoView({ block: "nearest", inline: "nearest" });
    const observer = new ResizeObserver(measure);
    for (const tab of link.parentElement?.querySelectorAll("a") ?? [])
      observer.observe(tab);
    return () => observer.disconnect();
  }, [stage]);

  return (
    <nav
      aria-label="Trạng thái đơn hàng"
      className="no-scrollbar relative flex min-w-0 items-center gap-1 overflow-x-auto"
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-0 rounded-full motion-safe:transition-[transform,width,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${colors[stage][0]}`}
        style={{ width: pill.width, transform: `translateX(${pill.left}px)` }}
      />
      {stages.map((label) => (
        <Link
          key={label}
          href={"/shop/don-hang/" + stageSlugs[label]}
          aria-current={stage === label ? "page" : undefined}
          ref={stage === label ? activeLink : undefined}
          className={`relative flex h-9 shrink-0 items-center gap-2 rounded-full px-3 text-xs font-semibold motion-safe:transition-colors duration-300 sm:h-10 sm:text-sm xl:px-4 ${
            stage === label ? colors[label][1] : "text-[#83938f]"
          }`}
        >
          <OrderStageIcon stage={label} />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function OrderHeader({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const slug = pathname.replace(/\/+$/, "").split("/")[3];
  const stage = slug ? stageFromSlug(slug) : stages[0];
  const [target, setTarget] = useState<HTMLDivElement | null>(null);
  if (!stage) return children;

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl bg-white text-[#163832]">
      <div className="flex shrink-0 flex-col-reverse gap-2 border-b border-[#f0efec] px-3 pt-3 pb-2 sm:px-4 md:flex-row md:items-center md:justify-between">
        <OrderTabs stage={stage} />
        <div ref={setTarget} className="min-w-0 shrink-0 max-w-full" />
      </div>
      <OrderToolbarTarget.Provider value={target}>
        {children}
      </OrderToolbarTarget.Provider>
    </div>
  );
}
