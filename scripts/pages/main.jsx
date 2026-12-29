import { stageFromSlug } from "@/lib/shop-orders";
import { AuthSkeleton, ShopSkeleton } from "@/components/shop/ShopSkeleton";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { usePathname } from "./navigation";
import { CartProvider } from "@/components/cart/CartContext";
import { LayoutShell } from "@/components/layout/LayoutShell";
import { HomeView } from "@/components/views/HomeView";
import { useProducts } from "@/hooks/useProducts";
import { isOrderId, isOrderPhone } from "@/lib/order-search";
import About from "@/app/seleven-shop/page";
import Policy from "@/app/chinh-sach/[slug]/page";
import Support from "@/app/ho-tro/[slug]/page";
import NotFound from "@/app/not-found";
const CheckoutView = React.lazy(() =>
  import("@/components/views/CheckoutView").then((m) => ({
    default: m.CheckoutView,
  })),
);
const ProductDetailView = React.lazy(() =>
  import("@/components/product/ProductDetailView").then((m) => ({
    default: m.ProductDetailView,
  })),
);
const OrderLookupView = React.lazy(() =>
  import("@/components/order/OrderLookupView").then((m) => ({
    default: m.OrderLookupView,
  })),
);
const OrderConfirmationView = React.lazy(() =>
  import("@/components/order/OrderConfirmationView").then((m) => ({
    default: m.OrderConfirmationView,
  })),
);
const Auth = React.lazy(() => import("@/app/auth/page"));
const Shop = React.lazy(() => import("@/app/shop/ShopShell"));
const SanPhamView = React.lazy(() =>
  import("@/components/shop/SanPhamView").then((m) => ({
    default: m.SanPhamView,
  })),
);
const DonHangView = React.lazy(() =>
  import("@/components/shop/DonHangView").then((m) => ({
    default: m.DonHangView,
  })),
);
const Feedback = React.lazy(() => import("@/app/shop/gop-y/page"));
const Revenue = React.lazy(() => import("@/app/shop/doanh-thu/page"));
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
        ) : b === "gop-y" || b === "feedback" ? (
          <Feedback />
        ) : b === "doanh-thu" ? (
          <Revenue />
        ) : (
          c && !stageFromSlug(c) ? <NotFound /> :
          <DonHangView key={c} stage={stageFromSlug(c)} />
        )}
      </Shop>
    );
  if (a === "checkout") return <CheckoutView />;
  if (a.startsWith("checkout=") && isOrderId(a.slice(9)))
    return <OrderConfirmationView orderId={a.slice(9)} />;
  if (["order", "search", "phone"].includes(a)) {
    const query = b || "";
    const phoneMode =
      a === "phone" || query === "phone" || query.startsWith("phone=");
    const value = phoneMode
      ? query.replace(/^phone=/, "")
      : query.replace(/^order=/, "");
    return (
      <OrderLookupView
        mode={phoneMode ? "phone" : "order"}
        value={
          (phoneMode ? isOrderPhone(value) : isOrderId(value)) ? value : ""
        }
      />
    );
  }
  if (a === "chinh-sach" || a === "ho-tro")
    return <Info render={a === "ho-tro" ? Support : Policy} slug={b} />;
  if (a === "seleven-shop" || path === "/pages/about-us") return <About />;
  if (path === "/pages/faqs") return <Info render={Support} slug="hoi-dap" />;
  if (path === "/pages/contact") return <About />;
  if (!a || path === "/collections/shop-all") return <HomeView />;
  if (a === "collections") return <HomeView activeTab={b} />;
  if (a === "products" || c) return <Detail handle={c || b} />;
  if (b || a === "dau-thu") return <HomeView category={a} activeTab={b} />;
  return <NotFound />;
}
function Root() {
  const path = usePathname();
  return (
    <CartProvider>
      <LayoutShell>
        <React.Suspense
          key={path === "/shop" || path.startsWith("/shop/") ? "/shop" : path}
          fallback={
            path === "/auth" ? (
              <AuthSkeleton />
            ) : path === "/shop" || path.startsWith("/shop/") ? (
              <ShopSkeleton path={path} />
            ) : (
              <p role="status" className="p-8">
                Đang tải…
              </p>
            )
          }
        >
          {route(path)}
        </React.Suspense>
      </LayoutShell>
    </CartProvider>
  );
}
createRoot(document.getElementById("root")).render(<Root />);
