import React from "react";
import Link from "next/link";
import { FOOTER_LINKS } from "@/data/site";
import { GEAR_CATE } from "@/data/collections";
import { SelevenLogo } from "@/components/ui/SelevenLogo";
import {
  CircleHelp,
  CreditCard,
  RefreshCw,
  ShieldCheck,
  Mouse,
  Keyboard,
  Headphones,
  MessageSquarePlus,
  Speaker,
  ShoppingCart,
  Truck,
  Wrench,
} from "lucide-react";

const PRODUCT_ICONS = {
  mouse: Mouse,
  keyboard: Keyboard,
  headphones: Headphones,
  speaker: Speaker,
};

export function Footer() {
  return (
    <footer className="px-4 pb-6 pt-8 md:px-8 md:pt-10">
      <div className="mx-auto max-w-[1400px] rounded-3xl bg-[#4ba89b] px-6 py-8 text-white md:px-12 md:py-10">
        <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
          <div className="flex flex-col items-start gap-8 border-b border-white/15 pb-8 xl:col-span-5 xl:border-b-0 xl:py-0">
            <div className="flex w-full flex-col items-start gap-3 text-left">
              <Link
                href="/seleven-shop"
                aria-label="Seleven Shop"
                className="flex items-center gap-2 transition-transform duration-200 hover:scale-105"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5 flex-shrink-0 text-white"
                  aria-hidden="true"
                >
                  <path d="M5.5 3.5h13l2 5a2.83 2.83 0 0 1-5.5 1 2.83 2.83 0 0 1-6 0 2.83 2.83 0 0 1-5.5-1l2-5z" />
                  <path d="M5 15v4a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-4" />
                </svg>
                <SelevenLogo light horizontal hoverScale={false} />
              </Link>
            </div>
            <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 xl:max-w-[400px] xl:grid-cols-1 xl:gap-3">
              <div>
                <p className="flex items-center gap-1.5 text-sm font-bold text-white">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="-ml-0.5 h-4 w-4 flex-shrink-0 text-white"
                    aria-hidden="true"
                  >
                    <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
                    <circle cx="12" cy="10" r="2.5" />
                  </svg>
                  <span>Chi Nhánh Hưng Yên</span>
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-white/85">
                  Thôn Du Mỹ, Vân Du, Ân Thi, Hưng Yên
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-sm font-bold text-white">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="-ml-0.5 h-4 w-4 flex-shrink-0 text-white"
                    aria-hidden="true"
                  >
                    <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
                    <circle cx="12" cy="10" r="2.5" />
                  </svg>
                  <span>Chi Nhánh TP.HCM</span>
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-white/85">
                  76/17/28 Phan Tây Hồ, P.Cầu Kiệu, TP.HCM
                </p>
              </div>
            </div>
            <p className="hidden w-full max-w-[400px] border-t border-white/15 pt-5 text-sm text-white/80 xl:block">
              © 2026, Seleven. All rights reserved.
            </p>
          </div>

          {/* Links */}
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4 xl:col-span-7">
            <div>
              <h4 className="text-sm font-semibold text-white">Danh Mục</h4>
              <div className="mt-3 flex flex-col gap-2.5">
                {GEAR_CATE.map((collection) => (
                  <Link
                    key={collection.handle}
                    href={collection.href}
                    className="text-sm capitalize text-white/85 hover:text-white transition-colors"
                  >
                    {collection.title}
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-white">Chính Sách</h4>
              <div className="mt-3 flex flex-col gap-2.5">
                {FOOTER_LINKS.information
                  .filter((link) => link.label !== "Hỏi Đáp")
                  .map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    className="text-sm capitalize text-white/85 hover:text-white transition-colors"
                  >
                    {link.label}
                  </Link>
                  ))}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-white">Hỗ Trợ</h4>
              <div className="mt-3 flex flex-col gap-2.5">
                <Link
                  href="/ho-tro/sua-chua"
                  className="text-sm text-white/85 transition-colors hover:text-white"
                >
                  Sửa Chữa
                </Link>
                <Link
                  href="/ho-tro/dat-hang"
                  className="text-sm text-white/85 transition-colors hover:text-white"
                >
                  Đặt Hàng
                </Link>
                <Link
                  href="/ho-tro/hoi-dap"
                  className="text-sm text-white/85 transition-colors hover:text-white"
                >
                  Hỏi Đáp
                </Link>
                <Link
                  href="/ho-tro/gop-y"
                  className="text-sm text-white/85 transition-colors hover:text-white"
                >
                  Góp Ý
                </Link>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-white">Liên Hệ</h4>
              <div className="mt-3 flex flex-col gap-2.5 text-sm text-white/85">
                <a
                  href="https://facebook.com/tvgear"
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-col hover:text-white transition-colors"
                >
                  <span className="flex items-center gap-2 whitespace-nowrap font-bold text-white">
                    <img
                      src="/images/facebook-logo.svg"
                      alt=""
                      aria-hidden="true"
                      className="h-4 w-4 flex-shrink-0"
                    />
                    Facebook Chính
                  </span>
                  <span className="mt-0.5 text-sm text-white/85">@tvgear</span>
                </a>
                <a
                  href="https://www.facebook.com/thuanvogear"
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-col hover:text-white transition-colors"
                >
                  <span className="flex items-center gap-2 whitespace-nowrap font-bold text-white">
                    <img
                      src="/images/facebook-logo.svg"
                      alt=""
                      aria-hidden="true"
                      className="h-4 w-4 flex-shrink-0"
                    />
                    Facebook Phụ
                  </span>
                  <span className="mt-0.5 text-sm text-white/85">@thuanvogear</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-8 border-t border-white/15 pt-5 text-center text-sm text-white/80 xl:hidden">
          © 2026, Seleven. All rights reserved.
        </p>

      </div>
    </footer>
  );
}
