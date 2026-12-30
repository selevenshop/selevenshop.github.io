"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, Package } from "lucide-react";
import { ShopSync } from "@/components/shop/ShopSync";
import { ShopContentSkeleton } from "@/components/shop/ShopSkeleton";
import { formatPrice } from "@/data/products";
import {
  clearShopOrderCache,
  loadOrderPage,
  type ShopOrder,
} from "@/lib/shop-orders-cache";
import {
  localDay,
  monthWeeks,
  summarize,
  totalsByType,
  type Revenue,
} from "@/lib/shop-revenue";

const compact = new Intl.NumberFormat("vi-VN", {
  notation: "compact",
  maximumFractionDigits: 2,
});

const series = [
  ["transfer", "Tổng Chuyển Khoản", "bg-emerald-600"],
  ["shipping", "Tổng Ship", "bg-orange-400"],
  ["cod", "Tổng COD", "bg-blue-500"],
] as const;

function Breakdown({ value }: { value: Revenue }) {
  return (
    <dl className="mt-4 space-y-2 border-t border-[#f0efec] pt-3 text-sm">
      {series.map(([key, label, color]) => (
        <div
          key={key}
          className="flex flex-wrap items-center justify-between gap-x-2"
        >
          <dt className="flex items-center gap-2 text-[#526b66]">
            <span className={`size-2 rounded-full ${color}`} />
            {label}
          </dt>
          <dd className="font-semibold tabular-nums">
            {formatPrice(value[key])}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Filter({
  displayLabel,
  label,
  value,
  options,
  onChange,
}: {
  displayLabel?: string;
  label: string;
  value: number;
  options: [number, string][];
  onChange: (value: number) => void;
}) {
  return (
    <label className="relative w-fit rounded-full bg-[#f5f5f2] text-[#526b66] has-[:focus-visible]:ring-2">
      <span
        aria-hidden="true"
        className="block whitespace-nowrap py-2 pl-3 pr-8 text-xs font-semibold"
      >
        {displayLabel ?? options.find(([id]) => id === value)?.[1]}
      </span>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      >
        {options.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
      <ChevronDown
        size={15}
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
      />
    </label>
  );
}

function Chart({
  dayOffset,
  children,
  labels,
  values: records,
  ranges,
}: {
  dayOffset?: number;
  children: React.ReactNode;
  labels: string[];
  values: Revenue[];
  ranges?: string[];
}) {
  const peak = Math.max(
    ...records.flatMap((record) => series.map(([key]) => record[key])),
  );
  const unit = 10 ** Math.floor(Math.log10(peak || 1));
  const ceiling = Math.ceil(peak / unit) * unit;
  return (
    <section className="min-w-0 rounded-2xl bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">Tổng Quan Doanh Thu</h2>
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      </div>
      <Breakdown value={totalsByType(records)} />
      <div className="relative mt-12 mb-10 h-56 text-[11px] font-medium text-[#627873] sm:h-64">
        <div
          className="absolute inset-0 flex flex-col justify-between"
          aria-hidden="true"
        >
          {(peak ? [1, 0.75, 0.5, 0.25, 0] : [1, 0]).map((f) => (
            <div key={f} className="flex h-0 items-center">
              <span className="w-14">
                {peak || !f ? compact.format(ceiling * f) : ""}
              </span>
              <div className="flex-1 border-t border-dashed border-[#e7ece9]" />
            </div>
          ))}
        </div>
        <div
          className="absolute inset-y-0 right-0 left-14 grid"
          style={{
            gridTemplateColumns: `repeat(${dayOffset === undefined ? records.length : 7}, minmax(0, 1fr))`,
          }}
        >
          {records.map((record, i) => (
            <button
              key={labels[i]}
              style={{ gridColumnStart: (dayOffset ?? 0) + i + 1 }}
              disabled={!peak}
              type="button"
              aria-label={[
                ranges
                  ? `${labels[i]}, ${ranges[i]}`
                  : dayOffset !== undefined
                    ? `Ngày ${labels[i]}`
                    : labels[i].startsWith("T")
                      ? `Tháng ${i + 1}`
                      : `Năm ${labels[i]}`,
                ...series.map(
                  ([key, label]) => label + " " + formatPrice(record[key]),
                ),
              ].join(", ")}
              className="group relative flex min-w-0 flex-1 items-end justify-center gap-px rounded-md enabled:hover:bg-black/5 focus-visible:outline-[#4ba89b]"
            >
              {series.map(([key, , color]) => (
                <span
                  key={key}
                  className={`w-1/4 max-w-4 rounded-t-sm motion-safe:transition-[height] ${color}`}
                  style={{
                    height: record[key]
                      ? `max(3px, ${(100 * record[key]) / ceiling}%)`
                      : 0,
                  }}
                />
              ))}
              <span className="absolute top-full mt-2 whitespace-nowrap">
                {labels[i]}
                {ranges && (
                  <span className="block text-center text-[10px]">
                    {ranges[i]}
                  </span>
                )}
              </span>
              <span
                className={`pointer-events-none absolute -top-9 z-10 hidden whitespace-nowrap rounded-lg bg-[#163832] px-3 py-2 text-white group-hover:grid group-focus:grid ${i + (dayOffset ?? 0) < (dayOffset === undefined ? records.length : 7) / 2 ? "left-0" : "right-0"}`}
              >
                {series.map(([key, label]) => (
                  <span key={key} className="flex justify-between gap-3">
                    <span>{label}</span>
                    {formatPrice(record[key])}
                  </span>
                ))}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Dashboard({ orders, today }: { orders: ShopOrder[]; today: string }) {
  const {
    year,
    month: currentMonth,
    day,
    daily: byYear,
    todayCount,
    monthCount,
  } = useMemo(() => summarize(orders, today), [orders, today]);
  const years = Array.from(byYear.keys()).sort((a, b) => b - a);
  const [selectedYear, setYear] = useState(year);
  const [month, setMonth] = useState(currentMonth);
  const [week, setWeek] = useState<number | null>(null);
  const current = byYear.get(year)![currentMonth - 1];
  const months = byYear.get(selectedYear) ?? [];
  const chartYears = [...years].reverse();
  const daily = months[month - 1];
  const weeks = month ? monthWeeks(selectedYear, month) : [];
  const days = week === null ? null : weeks[week];
  const periods = [
    ["Hôm Nay", todayCount, current[day], Package],
    [`Tháng ${currentMonth}`, monthCount, totalsByType(current), CalendarDays],
  ] as const;
  return (
    <div className="no-scrollbar h-full overflow-y-auto text-[#163832]">
      <div className="grid gap-4 md:grid-cols-2">
        {periods.map(([label, count, value, Icon]) => (
          <section key={label} className="rounded-2xl bg-white p-4 sm:p-6">
            <div className="flex flex-wrap justify-between gap-3 text-sm font-semibold text-[#526b66]">
              <h2 className="flex items-center gap-2">
                <Icon size={16} /> Tổng Đơn {label}
              </h2>
              <span className="text-xl font-bold text-[#163832]">{count}</span>
            </div>
            <Breakdown value={value} />
          </section>
        ))}
      </div>
      <div className="mt-4">
        <Chart
          dayOffset={
            days
              ? (new Date(
                  Date.UTC(selectedYear, month - 1, days[0]),
                ).getUTCDay() +
                  6) %
                7
              : undefined
          }
          labels={
            !selectedYear
              ? chartYears.map(String)
              : !month
                ? months.map((_, i) => `T${i + 1}`)
                : days
                  ? days.map((d) => `${d}/${month}`)
                  : weeks.map((_, i) => `Tuần ${i + 1}`)
          }
          ranges={
            month && !days
              ? weeks.map((group) =>
                  group.length === 1
                    ? String(group[0])
                    : `${group[0]}–${group.at(-1)}`,
                )
              : undefined
          }
          values={
            !selectedYear
              ? chartYears.map((y) => totalsByType(byYear.get(y)!.flat()))
              : !month
                ? months.map(totalsByType)
                : days
                  ? days.map((d) => daily[d])
                  : weeks.map((group) =>
                      totalsByType(group.map((d) => daily[d])),
                    )
          }
        >
          <Filter
            label="Chọn năm"
            value={selectedYear}
            options={[
              [0, "Tất Cả Năm"],
              ...years.map((y): [number, string] => [y, `Năm ${y}`]),
            ]}
            onChange={(y) => {
              setYear(y);
              setMonth(0);
              setWeek(null);
            }}
          />
          {selectedYear !== 0 && (
            <Filter
              label="Chọn tháng"
              value={month}
              options={[
                [0, "Tất Cả Tháng"],
                ...months.map((_, i): [number, string] => [
                  i + 1,
                  `Tháng ${i + 1}`,
                ]),
              ]}
              onChange={(m) => {
                setMonth(m);
                setWeek(null);
              }}
            />
          )}
          {month > 0 && (
            <Filter
              label="Chọn tuần"
              displayLabel={week === null ? "Tuần" : undefined}
              value={week === null ? 0 : week + 1}
              options={[
                [0, "Tất Cả Tuần"],
                ...weeks.map((group, i): [number, string] => {
                  const range =
                    group.length === 1
                      ? group[0]
                      : `${group[0]} – ${group.at(-1)}`;
                  return [i + 1, `Tuần ${i + 1} (${range})`];
                }),
              ]}
              onChange={(value) => setWeek(value === 0 ? null : value - 1)}
            />
          )}
        </Chart>
      </div>
    </div>
  );
}

export default function DoanhThuPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<ShopOrder[]>();
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [today, setToday] = useState(() => localDay(new Date()));
  useEffect(() => {
    const timer = setInterval(() => setToday(localDay(new Date())), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    let active = true;
    loadOrderPage(1, "", "")
      .then((data) => {
        if (active) setOrders(data.orders);
      })
      .catch((e) => {
        if (!active) return;
        if (e.message === "Vui lòng đăng nhập lại.") router.replace("/auth");
        else setError(e.message || "Không thể tải doanh thu.");
      });
    return () => {
      active = false;
    };
  }, [revision, router]);
  function sync() {
    clearShopOrderCache();
    setOrders(undefined);
    setError("");
    setRevision((r) => r + 1);
  }
  return (
    <>
      <ShopSync busy={!orders && !error} sync={sync} />
      {error ? (
        <p
          role="alert"
          className="rounded-2xl bg-white p-8 text-center text-sm text-red-600"
        >
          {error}
        </p>
      ) : orders ? (
        <Dashboard key={today} today={today} orders={orders} />
      ) : (
        <ShopContentSkeleton path="/shop/doanh-thu" />
      )}
    </>
  );
}
