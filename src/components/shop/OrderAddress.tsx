import { useEffect, useState } from "react";
import { OrderSelect } from "./OrderSelect";

const base = "https://diachiviet.com/api/v1";
const collator = new Intl.Collator("vi", { sensitivity: "base" });
type Province = { ten: string; ten_day_du: string; url: string };
type Ward = { ten: string };
type Address = { street: string; ward: string; province: string };

export function splitAddress(address: string): Address {
  const match = address.match(
    /^(.+),\s*((?:Phường|Xã|Đặc khu) [^,]+),\s*((?:Thành phố|Tỉnh) [^,]+)$/iu,
  );
  return match
    ? { street: match[1], ward: match[2], province: match[3] }
    : { street: address, ward: "", province: "" };
}

const wardName = (name: string) => name.replace(/^(?:Phường|Xã)\s+/u, "");

function useDirectory<T>(path: string) {
  const [result, setResult] = useState<{
    path: string;
    rows: T[];
    failed: boolean;
  }>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    fetch(base + path, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw Error();
        const data = await response.json();
        if (!Array.isArray(data.dong) || !data.dong.length) throw Error();
        if (!controller.signal.aborted)
          setResult({ path, rows: data.dong, failed: false });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setResult({ path, rows: [], failed: true });
      });
    return () => controller.abort();
  }, [path, attempt]);
  return {
    rows: result?.path === path ? result.rows : [],
    loading: !!path && result?.path !== path,
    failed: result?.path === path && result.failed,
    retry: () => {
      setResult(undefined);
      retry((v) => v + 1);
    },
  };
}

export function OrderAddress({
  value,
  onChange,
  field,
}: {
  value: Address;
  onChange: (next: Address) => void;
  field: string;
}) {
  const provinces = useDirectory<Province>("/tinh.json");
  const province = provinces.rows.find((p) => p.ten_day_du === value.province);
  const slug = province?.url.split("/").filter(Boolean).at(-1);
  const wards = useDirectory<Ward>(slug ? `/xa/${slug}.json` : "");
  const failed = provinces.failed ? provinces : wards.failed ? wards : null;
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <label className="min-w-0">
          <OrderSelect
            aria-label="Tỉnh / Thành Phố"
            value={value.province}
            disabled={provinces.loading || provinces.failed}
            onChange={(e) =>
              onChange({ ...value, province: e.target.value, ward: "" })
            }
          >
            <option value="">
              {provinces.loading ? "Đang tải…" : "Chọn Tỉnh/TP"}
            </option>
            {value.province && !province && (
              <option value={value.province}>{value.province}</option>
            )}
            {[...provinces.rows]
              .sort((a, b) => collator.compare(a.ten, b.ten))
              .map((p) => (
                <option key={p.ten_day_du} value={p.ten_day_du}>
                  {p.ten}
                </option>
              ))}
          </OrderSelect>
        </label>
        <label className="min-w-0">
          <OrderSelect
            aria-label="Phường / Xã"
            value={value.ward}
            disabled={!slug || wards.loading || wards.failed}
            onChange={(e) => onChange({ ...value, ward: e.target.value })}
          >
            <option value="">
              {wards.loading ? "Đang tải…" : "Chọn Phường/Xã"}
            </option>
            {value.ward && !wards.rows.some((w) => w.ten === value.ward) && (
              <option value={value.ward}>{wardName(value.ward)}</option>
            )}
            {[...wards.rows]
              .sort((a, b) =>
                collator.compare(wardName(a.ten), wardName(b.ten)),
              )
              .map((w) => (
                <option key={w.ten} value={w.ten}>
                  {wardName(w.ten)}
                </option>
              ))}
          </OrderSelect>
        </label>
        {failed && (
          <p role="alert" className="col-span-2 text-xs text-red-700">
            Chưa tải được danh mục địa chỉ.{" "}
            <button type="button" className="underline" onClick={failed.retry}>
              Thử lại
            </button>
          </p>
        )}
      </div>
      <label className="block">
        <input
          className={field}
          aria-label="Địa Chỉ"
          placeholder="Địa Chỉ"
          maxLength={500}
          value={value.street}
          onChange={(e) => onChange({ ...value, street: e.target.value })}
        />
      </label>
    </>
  );
}
