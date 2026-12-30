import { OrderHeader } from "@/components/shop/OrderHeader";

export default function OrdersLayout({ children }: { children: React.ReactNode }) {
  return <OrderHeader>{children}</OrderHeader>;
}
