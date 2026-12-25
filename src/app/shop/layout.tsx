import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { activeSession } from "@/lib/shop-security";
import { SHOP_ORDER_COOKIE } from "@/lib/shop-order-auth";
import ShopShell from "./ShopShell";

export default async function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await activeSession((await cookies()).get(SHOP_ORDER_COOKIE)?.value)))
    redirect("/auth");
  return <ShopShell>{children}</ShopShell>;
}
