import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { usePathname } from "./navigation";
import { CartProvider } from "@/components/cart/CartContext";
import { LayoutShell } from "@/components/layout/LayoutShell";
import { HomeView } from "@/components/views/HomeView";
import { CollectionView } from "@/components/views/CollectionView";
import { CheckoutView } from "@/components/views/CheckoutView";
import { ProductDetailView } from "@/components/product/ProductDetailView";
import { OrderLookupView } from "@/components/order/OrderLookupView";
import { OrderConfirmationView } from "@/components/order/OrderConfirmationView";
import { useProducts } from "@/hooks/useProducts";
import { isOrderId, isOrderPhone } from "@/lib/order-search";
import Auth from "@/app/auth/page";
import Shop from "@/app/shop/ShopShell";
import { SanPhamView } from "@/components/shop/SanPhamView";
import { DonHangView } from "@/components/shop/DonHangView";
import Revenue from "@/app/shop/doanh-thu/page";
import About from "@/app/seleven-shop/page";
import Contact from "@/app/pages/contact/page";
import Faq from "@/app/pages/faqs/page";
import Policy from "@/app/chinh-sach/[slug]/page";
import Support from "@/app/ho-tro/[slug]/page";
import NotFound from "@/app/not-found";
function Detail({ handle }) {
  const { products, isFetching } = useProducts();
  const product = products.find((p) => p.handle === handle);
  return product ? (
    <ProductDetailView product={product} />
  ) : isFetching ? (
    <p className="p-8">Đang tải…</p>
  ) : (
    <NotFound />
  );
}
function Info({ render, slug }) {
  const [view, set] = useState(null);
  useEffect(() => {
    let active = true;
    render({ params: { slug } })
      .then((v) => {
        if (active) set(v);
      })
      .catch(() => {
        if (active) set(<NotFound />);
      });
    return () => {
      active = false;
    };
  }, [render, slug]);
  return view;
}
function route(path) {
  const [a, b, c, d] = path.slice(1).split("/");
  if (a === "auth") return <Auth />;
  if (a === "shop")
    return (
      <Shop>
        {b === "san-pham" ? (
          <SanPhamView initialCategorySlug={c} initialBrandSlug={d} />
        ) : b === "doanh-thu" ? (
          <Revenue />
        ) : (
          <DonHangView />
        )}
      </Shop>
    );
  if (a === "checkout") return <CheckoutView />;
  if (a.startsWith("checkout=") && isOrderId(a.slice(9)))
    return <OrderConfirmationView orderId={a.slice(9)} />;
  if (["order", "search", "phone"].includes(a)) {
    const query = b || "";
    const phoneMode = a === "phone" || query === "phone" || query.startsWith("phone=");
    const value = phoneMode ? query.replace(/^phone=/, "") : query.replace(/^order=/, "");
    return (
      <OrderLookupView
        mode={phoneMode ? "phone" : "order"}
        value={(phoneMode ? isOrderPhone(value) : isOrderId(value)) ? value : ""}
      />
    );
  }
  if (a === "chinh-sach" || a === "ho-tro")
    return <Info render={a === "ho-tro" ? Support : Policy} slug={b} />;
  if (a === "seleven-shop" || path === "/pages/about-us") return <About />;
  if (path === "/pages/faqs") return <Faq />;
  if (path === "/pages/contact") return <Contact />;
  if (!a || path === "/collections/shop-all") return <HomeView />;
  if (a === "collections") return <CollectionView handle={b} />;
  if (a === "products" || c) return <Detail handle={c || b} />;
  if (b || a === "dau-thu") return <HomeView category={a} activeTab={b} />;
  return <NotFound />;
}
function Root() {
  const path = usePathname();
  return (
    <CartProvider>
      <LayoutShell>
        <React.Fragment key={path}>{route(path)}</React.Fragment>
      </LayoutShell>
    </CartProvider>
  );
}
createRoot(document.getElementById("root")).render(<Root />);
