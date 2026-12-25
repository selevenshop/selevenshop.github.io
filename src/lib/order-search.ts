export function isOrderId(value: unknown): value is string {
  return typeof value === "string" && /^(?:[A-Z][0-9]){4}$/.test(value);
}

export function isOrderPhone(value: unknown): value is string {
  return typeof value === "string" && /^0[0-9]{9}$/.test(value);
}

const PHONE_PREFIX = "seleven-order-search-phone:";
export function rememberOrderSearchPhone(orderId: string, phone: string) {
  if (!isOrderId(orderId) || !isOrderPhone(phone)) return;
  try { window.sessionStorage.setItem(PHONE_PREFIX + orderId, phone); } catch {}
}

export function getOrderSearchPhone(orderId: string): string | undefined {
  try {
    const phone = window.sessionStorage.getItem(PHONE_PREFIX + orderId);
    return isOrderPhone(phone) ? phone : undefined;
  } catch { return undefined; }
}

