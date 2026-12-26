export interface OrderItemPayload {
  id: string;
  title: string;
  model: string;
  color: string;
  option?: string;
  warranty: string;
  price: number;
  quantity: number;
  subtotal: number;
  image?: string;
  handle?: string;
}

export interface OrderPayload {
  createdAt: string;
  customerName: string;
  email: string;
  phone: string;
  country: string;
  address: string;
  provinceCode?: string;
  note?: string;
  items: OrderItemPayload[];
  totalAmount: number;
  shippingFee: number;
  currency: string;
  paymentMethod?: "Chuyển Khoản" | "COD" | "Thanh Toán Một Phần";
  paidAmount?: number;
  stage?: import("./shop-orders").Stage;
  receiptSelected?: boolean;
}

export async function submitOrderToGoogleSheet(payload: OrderPayload, bill?: string): Promise<{
  ok: boolean;
  orderId: string;
  accessToken?: string;
  message: string;
  mode: "google_sheet" | "demo";
}> {
  const res = await fetch("/api/order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({...payload,bill}),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to submit order");
  }

  return res.json();
}
