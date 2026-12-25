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
  title: "tineeOWL Cases",
  description:
    "Elegant. Functional. Sustainable. Texture you can feel. Minimalist by design.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${notie.variable} ${instrumentSans.variable}`}>
      <body className="min-h-screen bg-[#fdf7ee] text-[#163832] antialiased">
        <CartProvider>
          <LayoutShell>{children}</LayoutShell>
        </CartProvider>
      </body>
    </html>
  );
}
