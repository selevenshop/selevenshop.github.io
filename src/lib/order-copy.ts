import { legacyOrderReceipt } from "./legacy-order-receipt.ts";
import { getReceiptAmounts } from "./order-receipt.ts";
import type { ShopOrder } from "./shop-orders-cache";

const singleLine = (value?: string) =>
  (value ?? "").replace(/\s+/g, " ").trim();
const validMoney = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

function formatK(amount: number) {
  return (
    (amount / 1000).toLocaleString("vi-VN", {
      useGrouping: false,
      maximumFractionDigits: 3,
    }) + "K"
  );
}

function warrantyLabel(value: string) {
  const label = singleLine(value);
  if (!label || /^(?:BH\b|Bảo hành\b|Không\b)/iu.test(label)) return label;
  return "BH " + label;
}

function legacyDue(payment: string) {
  const match = payment.match(
    /^Thu khi nhận hàng:\s*([\d.,\s]+)\s*(?:₫|đ)?\s*$/imu,
  );
  if (!match) return undefined;
  const digits = match[1].replace(/\D/g, "");
  return digits ? Number(digits) : undefined;
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );
}

export function orderCopyContent(item: ShopOrder): {
  text: string;
  html: string;
} {
  const receipt = item.receipt?.order.items.length
    ? item.receipt
    : legacyOrderReceipt(item.row, []);
  if (!receipt) throw Error("Đơn hàng chưa đủ thông tin để sao chép.");
  const order = receipt.order;
  const [rowName, rowPhone, ...rowAddress] = (item.row[3] ?? "").split(/\r?\n/);
  const name = singleLine(order.customerName || rowName);
  const phone = singleLine(order.phone || rowPhone);
  const address = singleLine(order.address || rowAddress.join(", "));
  if (!name || !phone || !address || !order.items.length) {
    throw Error("Đơn hàng chưa đủ thông tin để sao chép.");
  }

  // Use the saved order, not current product prices. In legacy orders the
  // payment cell may carry an explicit COD when paidAmount was not recorded.
  const rawPayment = item.row[2] ?? "";
  const recordedDue = !validMoney(order.paidAmount)
    ? legacyDue(rawPayment)
    : undefined;
  let due: number;
  if (order.paymentMethod === "Chuyển Khoản" && recordedDue === undefined) {
    due = 0;
  } else if (validMoney(recordedDue)) {
    due = recordedDue;
  } else if (
    (order.paymentMethod === "COD" ||
      order.paymentMethod === "Thanh Toán Một Phần") &&
    validMoney(order.totalAmount) &&
    validMoney(order.shippingFee) &&
    (order.paymentMethod === "COD" || validMoney(order.paidAmount))
  ) {
    due = getReceiptAmounts(receipt).dueOnDelivery;
  } else {
    throw Error("Không xác định được số tiền cần thu của đơn hàng.");
  }
  if (!validMoney(due)) throw Error("Số tiền cần thu không hợp lệ.");

  const products = order.items.map((line) => {
    const title = singleLine(line.title);
    if (!title) throw Error("Đơn hàng thiếu tên sản phẩm.");
    const nameAndColor = [title, singleLine(line.color)]
      .filter(Boolean)
      .join(" ");
    const quantity = line.quantity > 1 ? " x" + line.quantity : "";
    return [
      nameAndColor + quantity,
      singleLine(line.option),
      warrantyLabel(line.warranty),
    ]
      .filter(Boolean)
      .join(", ");
  });
  // "Freeship" is the fixed instruction in the user's handoff template;
  // the collect-on-delivery figure already includes any unpaid amount.
  const collection = "thu " + formatK(due) + ", Freeship";
  const firstLines =
    products.length === 1
      ? [products[0] + " " + collection]
      : [...products, collection];
  const customer = name + " - " + phone;
  return {
    text: [...firstLines, customer, address].join("\n"),
    html:
      firstLines.map(escapeHtml).join("<br>") +
      "<br><strong>" +
      escapeHtml(customer) +
      "</strong><br><strong>" +
      escapeHtml(address) +
      "</strong>",
  };
}

export async function copyOrderContent(
  content: ReturnType<typeof orderCopyContent>,
  parent: HTMLElement | null,
): Promise<boolean> {
  // A rich clipboard retains the bold customer details in supporting apps;
  // chat apps that accept only plain text receive the same line breaks.
  try {
    if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": new Blob([content.text], { type: "text/plain" }),
          "text/html": new Blob([content.html], { type: "text/html" }),
        }),
      ]);
      return true;
    }
  } catch {}
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(content.text);
      return true;
    }
  } catch {}
  // The native dialog is modal, so the fallback field must be inside it.
  const field = document.createElement("textarea");
  field.value = content.text;
  field.readOnly = true;
  field.style.cssText = "position:fixed;opacity:0;inset:0;pointer-events:none;";
  const previous = document.activeElement;
  (parent?.isConnected ? parent : document.body).appendChild(field);
  field.focus({ preventScroll: true });
  field.select();
  field.setSelectionRange(0, field.value.length);
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {}
  field.remove();
  if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
  return copied;
}
