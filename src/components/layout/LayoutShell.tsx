"use client";

import { usePathname } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/cart/CartDrawer";

const BARE_ROUTES = ["/auth", "/shop", "/order", "/phone"];

export function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const compact = pathname === "/search" || pathname.startsWith("/search/") || /^\/checkout(?:$|\/|=|%3d)/i.test(pathname);
  const isBare = BARE_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  if (isBare) {
    return <main>{children}</main>;
  }

  return (
    <>
      <Header key={compact ? "compact" : "store"} compact={compact} />
      <main>{children}</main>
      {!compact && <Footer />}
      {!compact && <CartDrawer />}
    </>
  );
}
