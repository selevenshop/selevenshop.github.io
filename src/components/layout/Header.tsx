"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, ShoppingBag, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { BlurReplace } from "@/components/ui/BlurReplace";
import { NAV_ITEMS } from "@/data/site";
import { GEAR_CATE } from "@/data/collections";
import { GearGlyph } from "@/components/ui/GearGlyph";
import { SelevenLogo } from "@/components/ui/SelevenLogo";
import { useCart } from "@/components/cart/CartContext";

function getCategoryPath(handle: string) {
  if (handle === "mouse") return "chuot";
  if (handle === "keyboard") return "ban-phim";
  if (handle === "receiver") return "dau-thu";
  return handle;
}

function GearMenuItem({
  col,
  isActive,
  onSelect,
}: {
  col: (typeof GEAR_CATE)[number];
  isActive: boolean;
  onSelect: () => void;
}) {
  const [animating, setAnimating] = useState(false);

  const handleMouseEnter = () => {
    if (animating) return;
    setAnimating(true);
    setTimeout(() => setAnimating(false), 1350);
  };

  return (
    <Link
      href={col.href}
      onClick={onSelect}
      onMouseEnter={handleMouseEnter}
      className={`flex min-w-[116px] flex-row items-center justify-start gap-3 rounded-2xl px-4 py-3 text-left text-[#163832] transition-all duration-300 lg:flex-col lg:justify-center lg:gap-0 lg:px-5 lg:py-4 lg:text-center lg:hover:-translate-y-1 hover:bg-[#1f3732]/10 ${
        isActive ? "bg-[#1f3732]/10" : "bg-transparent"
      } ${animating ? "is-animating" : ""}`}
    >
      <GearGlyph name={col.icon} className="h-7 w-7 lg:h-8 lg:w-8 flex-shrink-0" />
      <span className="text-base font-bold capitalize lg:mt-2.5">{col.title}</span>
    </Link>
  );
}

export function Header({ compact = false }: { compact?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { totalItems, openCart } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [casesDropdownOpen, setCasesDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 32);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!casesDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setCasesDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [casesDropdownOpen]);

  const isTealBar = false;

  return (
    <>
      <header
        ref={headerRef}
        className="sticky top-2 z-40 mx-auto w-full max-w-[1400px] px-3 transition-all duration-300 md:px-6"
      >
        <div
          className={`transition-colors duration-300 rounded-[24px] ${
            casesDropdownOpen
              ? "bg-white/95 text-[#163832] backdrop-blur-md isolate [backface-visibility:hidden] [transform:translateZ(0)]"
              : scrolled
              ? "bg-white/85 text-[#163832] backdrop-blur-md isolate [backface-visibility:hidden] [transform:translateZ(0)]"
              : "bg-transparent text-[#163832]"
          }`}
        >
          <div
            className={`relative flex h-14 items-center justify-between transition-all duration-300 md:h-16 ${
              casesDropdownOpen || scrolled ? "px-3 md:px-4" : "px-1 md:px-1"
            }`}
          >
            {compact ? (
              <button
                type="button"
                onClick={() => router.back()}
                aria-label="Quay lại"
                className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-[#1a1a1a] text-white hover:bg-black/85"
              >
                <ChevronLeft className="size-4 -translate-x-px" strokeWidth={2.5} />
              </button>
            ) : (
              <div className="flex items-center gap-6">
                <nav className="flex items-center gap-7 font-[family-name:var(--font-brand)] capitalize">
                  {NAV_ITEMS.filter((item) => item.children).map((item) => {
                    const activeCat = GEAR_CATE.find((col) =>
                      pathname.startsWith(`/${getCategoryPath(col.handle)}`)
                    );
                    const buttonLabel = casesDropdownOpen
                      ? item.label
                      : activeCat
                      ? activeCat.title
                      : item.label;

                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => setCasesDropdownOpen((prev) => !prev)}
                        className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xl font-black capitalize transition-colors cursor-pointer ${
                          casesDropdownOpen
                            ? isTealBar
                              ? "bg-white/15 text-white"
                              : "bg-black/5 text-[#163832]"
                            : isTealBar
                            ? "text-white hover:bg-white/15"
                            : activeCat
                            ? "text-[#4ba89b] hover:bg-black/5"
                            : "text-[#163832] hover:bg-black/5"
                        }`}
                      >
                        <BlurReplace replaceKey={buttonLabel} duration={280} blur={6}>
                          <span>{buttonLabel}</span>
                        </BlurReplace>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-300 ${
                            casesDropdownOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                    );
                  })}
                </nav>
              </div>
            )}

            {/* Center: Seleven 7/11 Logo (true center) */}
            <Link
              href="/"
              className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center"
            >
              <SelevenLogo light={isTealBar} />
            </Link>

            {!compact && (
              <div className="flex items-center gap-1">
                <Link
                  href="/search/order"
                  aria-label="Tra Cứu Đơn Hàng"
                  title="Tra Cứu Đơn Hàng"
                  className={`flex items-center justify-center rounded-full p-2 transition-colors ${
                    isTealBar
                      ? "text-white hover:bg-white/15"
                      : "text-[#163832] hover:bg-black/5"
                  }`}
                >
                  <svg aria-hidden="true" className="h-[22px] w-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <defs>
                      <mask id="order-receipt-search-cutout" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
                        <rect width="24" height="24" fill="white" stroke="none" />
                        <circle cx="18" cy="17.5" r="5.6" fill="black" stroke="none" />
                        <path d="m20.3 19.8 2.1 2.1" stroke="black" strokeWidth="6" />
                      </mask>
                    </defs>
                    <g mask="url(#order-receipt-search-cutout)">
                      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
                      <path d="M14 8H8M16 12H8M13 16H8" />
                    </g>
                    <circle cx="18" cy="17.5" r="3.1" />
                    <path d="m20.3 19.8 2.1 2.1" />
                  </svg>
                </Link>

                <button
                  onClick={openCart}
                  aria-label="Open cart"
                  className={`relative flex cursor-pointer items-center justify-center rounded-full p-2 transition-colors ${
                    isTealBar ? "text-white hover:bg-white/15" : "text-[#163832] hover:bg-black/5"
                  }`}
                >
                  <ShoppingBag className="h-[22px] w-[22px]" />
                  <span
                    className={`absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                      isTealBar ? "bg-white text-[#163832]" : "bg-[#163832] text-white"
                    }`}
                  >
                    {totalItems}
                  </span>
                </button>
              </div>
            )}
          </div>

          {!compact && (
            <div
              className={`grid transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                casesDropdownOpen
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0 pointer-events-none"
              }`}
            >
              <div className="overflow-hidden">
                <div className="px-4 pb-3 pt-4 lg:px-7 lg:pt-6">
                  <div className="grid grid-cols-2 gap-1.5 lg:flex lg:flex-row lg:flex-wrap lg:items-center lg:justify-center lg:gap-2">
                    {GEAR_CATE.map((col) => (
                      <GearMenuItem
                        key={col.handle}
                        col={col}
                        isActive={
                          pathname.startsWith(`/${getCategoryPath(col.handle)}`)
                        }
                        onSelect={() => setCasesDropdownOpen(false)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Mobile Menu Drawer */}
      {!compact && mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-[#fbf9f5] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e6e1d8] pb-4">
              <img
                src="/images/TineeOwl_logo_default_219d39c0-038f-490b-ab25-0ce5063b9f6d.png"
                alt="tineeOWL"
                className="h-6 w-auto"
              />
              <button
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="rounded-full p-1.5 hover:bg-[#f3efe8]"
              >
                <X className="h-5 w-5 text-[#163832]" />
              </button>
            </div>

            <nav className="mt-6 flex-1 space-y-4 overflow-y-auto">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#526b66]">
                  iPhone Cases
                </p>
                <div className="mt-2 space-y-1">
                  {NAV_ITEMS[0].children?.map((child) => (
                    <Link
                      key={child.label}
                      href={child.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-between rounded-lg px-2 py-2.5 text-sm font-medium text-[#163832] hover:bg-[#f3efe8]"
                    >
                      <span>{child.label}</span>
                      <ChevronRight className="h-4 w-4 text-[#526b66]" />
                    </Link>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#e6e1d8] pt-4">
                <Link
                  href="/seleven-shop"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg px-2 py-2.5 text-sm font-medium text-[#163832] hover:bg-[#f3efe8]"
                >
                  About Us
                </Link>
                <Link
                  href="/pages/faqs"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg px-2 py-2.5 text-sm font-medium text-[#163832] hover:bg-[#f3efe8]"
                >
                  FAQs
                </Link>
                <Link
                  href="/pages/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg px-2 py-2.5 text-sm font-medium text-[#163832] hover:bg-[#f3efe8]"
                >
                  Contact Us
                </Link>
              </div>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
