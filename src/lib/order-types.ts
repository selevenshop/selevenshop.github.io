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
  // Net shipping charge collected from the buyer; support records the waived portion.
  shippingFee: number;
  shippingSupport?: number;
  currency: string;
  paymentMethod?: "Chuyển Khoản" | "COD" | "Thanh Toán Một Phần";
  paidAmount?: number;
  stage?: import("./shop-orders").Stage;
}

export interface ReceiptProduct {
  productId: string;
  handle: string;
  title: string;
  model: string;
  color: string;
  option?: string;
  warranty: string;
  price: number;
  currency: string;
  image: string;
  quantity: number;
}
