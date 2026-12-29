"use client";

import { feedbackPages, SyncTarget } from "@/components/shop/ShopSync";
import { ShopContentSkeleton, ShopSkeleton } from "@/components/shop/ShopSkeleton";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { SelevenLogo } from "@/components/ui/SelevenLogo";
import { clearShopOrderCache } from "@/lib/shop-orders-cache";
import { retainShopInventory } from "@/hooks/useProducts";

function LogoutIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M13 4.5H8a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h5" />
      <path d="M10.5 12h9" />
      <path d="M16.5 8.5L20 12l-3.5 3.5" />
    </svg>
  );
}

function OrdersIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 flex-shrink-0"
    >
      <rect
        x="3"
        y="4"
        width="18"
        height="16"
        rx="3"
        className="transition-all duration-300 ease-out"
        fill={active ? "currentColor" : "none"}
        stroke={active ? "none" : "currentColor"}
      />
      <path
        d={
          active
            ? "M9 3.8v6.7a.6.6 0 0 0 .95.48L12 9.3l2.05 1.68a.6.6 0 0 0 .95-.48V3.8"
            : "M9 4v6.5a.6.6 0 0 0 .95.48L12 9.3l2.05 1.68a.6.6 0 0 0 .95-.48V4"
        }
        className="transition-all duration-300 ease-out"
        stroke={active ? "#f0efec" : "currentColor"}
        fill={active ? "#f0efec" : "none"}
      />
    </svg>
  );
}

function ProductsIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 flex-shrink-0"
    >
      <path
        d="M3.5 10L5 5.8A2.5 2.5 0 0 1 7.4 4h9.2A2.5 2.5 0 0 1 19 5.8L20.5 10v7a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3v-7z"
        className="transition-all duration-300 ease-out"
        fill={active ? "currentColor" : "none"}
        stroke={active ? "none" : "currentColor"}
      />
      <path
        d={active ? "M3 10h18" : "M3.5 10h17"}
        className="transition-all duration-300 ease-out"
        stroke={active ? "#f0efec" : "currentColor"}
        strokeWidth="1.8"
      />
      <path
        d={active ? "M12 3.5v6.5" : "M12 4v6"}
        className="transition-all duration-300 ease-out"
        stroke={active ? "#f0efec" : "currentColor"}
        strokeWidth="1.8"
      />
      <path
        d="M9.5 14h5"
        className="transition-all duration-300 ease-out"
        stroke={active ? "#f0efec" : "currentColor"}
        strokeWidth="2"
      />
    </svg>
  );
}

function ShopIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
      <path d="M4.2 5.8A2 2 0 0 1 6.1 4h11.8a2 2 0 0 1 1.9 1.8l.7 3.2A1.4 1.4 0 0 1 19.1 10.5H4.9A1.4 1.4 0 0 1 3.5 9l.7-3.2z" />
      <path d="M4.9 10.5h14.2" />
      <path d="M13 16.5h2.5" />
    </svg>
  );
}

function RevenueIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 flex-shrink-0"
    >
      <rect
        x="3"
        y="4"
        width="18"
        height="13"
        rx="2.5"
        className="transition-all duration-300 ease-out"
        fill={active ? "currentColor" : "none"}
      />
      <path d="M8 20h8M12 17v3" />
      <path
        d="M6.5 13h1.5c1.5 0 2-5 4-5s2.5 5 4 5h1.5"
        className="transition-all duration-300 ease-out"
        stroke={active ? "#f0efec" : "currentColor"}
        strokeWidth="2"
      />
    </svg>
  );
}

function FeedbackIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 flex-shrink-0"
    >
      <path
        d="M5.5 4h13A2.5 2.5 0 0 1 21 6.5v8a2.5 2.5 0 0 1-2.5 2.5H9l-5 3v-3.5a2.5 2.5 0 0 1-1-2v-8A2.5 2.5 0 0 1 5.5 4Z"
        className="transition-all duration-300 ease-out"
        fill={active ? "currentColor" : "none"}
      />
      <path
        d="M7.5 9h9M7.5 12.5H13"
        className="transition-all duration-300 ease-out"
        stroke={active ? "#f0efec" : "currentColor"}
      />
    </svg>
  );
}

const MENU_ITEMS = [
  { label: "Đơn Hàng", href: "/shop/don-hang", icon: OrdersIcon },
  { label: "Sản Phẩm", href: "/shop/san-pham", icon: ProductsIcon },
  { label: "Doanh Thu", href: "/shop/doanh-thu", icon: RevenueIcon },
  { label: "Góp Ý", href: "/shop/gop-y", icon: FeedbackIcon },
];

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [syncTarget, setSyncTarget] = useState<HTMLDivElement | null>(null);
  const [authorized, setAuthorized] = useState(false);
  useEffect(() => {
    if (!authorized) return;
    const release = retainShopInventory();
    return () => {
      release();
      feedbackPages.clear();
      clearShopOrderCache();
    };
  }, [authorized]);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const close = () => setMobileNavOpen(false);
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/shop/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (data.authorized) setAuthorized(true);
        else router.replace("/auth");
      })
      .catch(() => {
        if (active) router.replace("/auth");
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleLogout = async () => {
    const result = await fetch("/api/shop/session", {
      method: "DELETE",
    }).catch(() => null);
    if (!result?.ok) {
      alert("Chưa thể đăng xuất. Hãy thử lại.");
      return;
    }
    setAuthorized(false);
    clearShopOrderCache();
    sessionStorage.removeItem("shop_auth");

    router.replace("/auth");
  };

  if (!authorized) {
    return <ShopSkeleton path={pathname} />;
  }

  const activeIndex = Math.max(
    0,
    MENU_ITEMS.findIndex((item) => pathname.startsWith(item.href)),
  );
  const currentItem = MENU_ITEMS[activeIndex] ?? MENU_ITEMS[0];

  return (
    <div className="flex min-h-dvh bg-[#fdf7ee]">
      {/* Mobile/iPad Nav Overlay */}
      <div
        aria-hidden="true"
        onClick={() => setMobileNavOpen(false)}
        className={`fixed inset-0 z-20 bg-black/30 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden ${
          mobileNavOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      {/* Left Nav (250px fixed on desktop, slide-in drawer on mobile/iPad) */}
      <aside
        className={`fixed left-0 top-0 z-30 flex h-dvh w-[250px] flex-shrink-0 flex-col gap-5 bg-white p-5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:translate-x-0 ${
          mobileNavOpen ? "translate-x-0 shadow-xl" : "-translate-x-full"
        }`}
      >
        <div className="min-h-0 flex-1 overflow-y-auto">
          {/* Top row: Logo + Store button */}
          <div className="flex items-center justify-between gap-3 pb-6 border-b border-[#e6e1d8]">
            <Link onClick={() => setMobileNavOpen(false)} href="/shop/don-hang" className="inline-flex">
              <SelevenLogo />
            </Link>
            <Link
              href="/"
              aria-label="Về trang chủ"
              title="Về trang chủ"
              className="group flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[#f0efec] text-[#163832] transition-colors hover:bg-[#e5e3de]"
            >
              <ShopIcon className="h-5 w-5" />
            </Link>
          </div>

          {/* Menu list */}
          <nav className="relative mt-6 flex flex-col gap-1.5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 h-[44px] rounded-2xl bg-[#f0efec] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: `translateY(${activeIndex * 50}px)` }}
            />
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href === "/shop/don-hang" ? "/shop/don-hang/dang-xu-li" : item.href}
                  onClick={() => setMobileNavOpen(false)}
                  className={`relative z-10 flex h-[44px] items-center gap-3 rounded-2xl px-4 text-sm font-semibold transition-colors duration-300 ease-out ${
                    isActive
                      ? "text-[#163832]"
                      : "text-[#526b66] hover:text-[#163832]"
                  }`}
                >
                  <Icon active={isActive} />
                  <span className="transition-colors duration-300 ease-out">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom-left logout inside nav (all screen sizes) */}
        <button
          type="button"
          onClick={() => void handleLogout()}
          aria-label="Đăng xuất"
          title="Đăng xuất"
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[#f0efec] text-[#163832] transition-colors hover:bg-[#e5e3de] cursor-pointer"
        >
          <LogoutIcon className="h-5 w-5" />
        </button>
      </aside>

      {/* Right Content */}
      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden lg:ml-[250px]">
        <header className="sticky top-0 z-10 flex h-16 flex-shrink-0 items-center justify-between bg-[#fdf7ee]/90 px-4 backdrop-blur-md md:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-[#163832]">{currentItem.label}</h1>
            <div ref={setSyncTarget} />
          </div>
          <div className="flex items-center gap-2">
            {activeIndex < 2 && (
              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(new CustomEvent(activeIndex === 0 ? "shop:add-order" : "shop:add-product"))
                }
                aria-label={activeIndex === 0 ? "Thêm đơn hàng" : "Thêm mới"}
                title="Thêm mới"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1a1a1a] text-white transition-colors hover:bg-black/85 cursor-pointer"
              >
                <Plus className="h-5 w-5" strokeWidth={2.5} />
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Mở menu"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#163832] transition-colors hover:bg-[#f3f4f6] lg:hidden cursor-pointer"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <path d="M5 8.5h14" />
                <path d="M10 15.5h9" />
              </svg>
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-hidden px-4 pt-2 pb-6 md:px-6 lg:px-8 lg:pb-8">
          <Suspense fallback={<ShopContentSkeleton path={pathname} />}>
            <SyncTarget.Provider value={syncTarget}>{children}</SyncTarget.Provider>
          </Suspense>
        </div>
      </div>
    </div>
  );
}
