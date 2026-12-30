export function isOrderId(value: unknown): value is string {
  return typeof value === "string" && /^(?:[A-Z][0-9]){4}$/.test(value);
}

export function isOrderPhone(value: unknown): value is string {
  return typeof value === "string" && /^0[0-9]{9}$/.test(value);
}

