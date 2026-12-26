import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { CartProvider } from "@/components/cart/CartContext";
import { LayoutShell } from "@/components/layout/LayoutShell";

const notie = localFont({
  src: [
    {
      path: "../../public/fonts/Notie/Notie-Medium.otf",
      weight: "100 500",
      style: "normal",
    },
    {
      path: "../../public/fonts/Notie/Notie-Bold.otf",
      weight: "600 700",
      style: "normal",
    },
    {
      path: "../../public/fonts/Notie/Notie-Black.otf",
      weight: "800 900",
      style: "normal",
    },
  ],
  variable: "--font-notie",
  display: "block",
});

const instrumentSans = localFont({
  src: [
    {
      path: "../../public/fonts/InstrumentSans/InstrumentSans-Medium.ttf",
      weight: "100 500",
      style: "normal",
    },
    {
      path: "../../public/fonts/InstrumentSans/InstrumentSans-SemiBold.ttf",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/fonts/InstrumentSans/InstrumentSans-Bold.ttf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-instrument-sans",
  display: "block",
});

export const metadata: Metadata = {
  title: {
    default: "Seleven Shop | Gaming Gear 2nd & New",
    template: "%s | Seleven Shop",
  },
  description:
    "Seleven Shop chuyên kinh doanh gaming gear & office gear chính hãng đã qua sử dụng (2nd) và mới 100% — chuột, bàn phím, tai nghe, webcam, loa Logitech giá tốt, bảo hành rõ ràng.",
  keywords: [
    "Seleven Shop",
    "gaming gear 2nd",
    "chuột Logitech cũ",
    "chuột gaming cũ",
    "bàn phím cơ cũ",
    "tai nghe gaming",
    "office gear",
    "gear chính hãng giá tốt",
  ],
  openGraph: {
    title: "Seleven Shop | Gaming Gear 2nd & New",
    description:
      "Chuyên gaming gear & office gear chính hãng 2nd và mới 100% — chuột, bàn phím, tai nghe, webcam, loa Logitech giá tốt, bảo hành rõ ràng.",
    siteName: "Seleven Shop",
    locale: "vi_VN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Seleven Shop | Gaming Gear 2nd & New",
    description:
      "Chuyên gaming gear & office gear chính hãng 2nd và mới 100% — giá tốt, bảo hành rõ ràng.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${notie.variable} ${instrumentSans.variable}`}>
      <body className="min-h-screen bg-[#fdf7ee] text-[#163832] antialiased">
        <CartProvider>
          <LayoutShell>{children}</LayoutShell>
        </CartProvider>
      </body>
    </html>
  );
}
