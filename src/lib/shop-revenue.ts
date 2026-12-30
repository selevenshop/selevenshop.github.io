import { getReceiptAmounts } from "./order-receipt";
import type { ShopOrder } from "./shop-orders-cache";

const vietnamDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function localDay(date: Date) {
  return vietnamDate.format(date);
}

export function monthWeeks(year: number, month: number) {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const offset = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const weeks: number[][] = [];
  for (let day = 1; day <= last; day++) {
    const index = Math.floor((day - 1 + offset) / 7);
    (weeks[index] ??= []).push(day);
  }
  return weeks;
}

export type Revenue = { transfer: number; shipping: number; cod: number };

function empty(): Revenue {
  return { transfer: 0, shipping: 0, cod: 0 };
}

function add(total: Revenue, value: Revenue) {
  total.transfer += value.transfer;
  total.shipping += value.shipping;
  total.cod += value.cod;
  return total;
}

export function totalsByType(values: Revenue[]) {
  return values.reduce(add, empty());
}

export function summarize(orders: ShopOrder[], today: string) {
  const [year, month, day] = today.split("-").map(Number);
  const emptyYear = () =>
    Array.from({ length: 12 }, () => Array.from({ length: 32 }, empty));
  const daily = new Map([[year, emptyYear()]]);
  let todayCount = 0,
    monthCount = 0;
  for (const { receipt } of orders) {
    const date = new Date(receipt?.order.createdAt ?? "");
    if (!receipt || !Number.isFinite(date.getTime())) {
      continue;
    }
    const [y, m, d] = localDay(date).split("-").map(Number);
    const { transferAmount, shippingFee, dueOnDelivery } =
      getReceiptAmounts(receipt);
    const value = {
      transfer: transferAmount,
      shipping: shippingFee,
      cod: dueOnDelivery,
    };
    const months = daily.get(y) ?? emptyYear();
    add(months[m - 1][d], value);
    daily.set(y, months);
    if (y === year && m === month) {
      monthCount++;
      if (day === d) todayCount++;
    }
  }
  return { year, month, day, daily, todayCount, monthCount };
}
