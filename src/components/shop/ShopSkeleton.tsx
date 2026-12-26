const pulse = "motion-safe:animate-pulse";
const bar = "block rounded-full bg-[#f0efec]";
export const orderGrid =
  "grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-[.78fr_1.55fr_1.12fr_1.18fr_1.45fr] md:gap-x-3 xl:gap-x-5";

export function ActionSkeleton({ label }: { label: string }) {
  return (
    <span
      role="status"
      aria-label={label}
      className={pulse + " mx-auto my-1 block h-3 w-24 rounded-full bg-white/70"}
    />
  );
}

export function AuthSkeleton() {
  return (
    <div
      role="status"
      aria-label="Đang kiểm tra phiên đăng nhập"
      className="grid min-h-dvh place-items-center px-4"
    >
      <div
        className={
          pulse +
          " w-full max-w-sm rounded-3xl border border-[#e6e1d8] bg-white p-8"
        }
      >
        <span className={bar + " mx-auto h-6 w-44"} />
        <span className={bar + " mt-5 h-11"} />
      </div>
    </div>
  );
}

export function ListSkeleton({ orders = false }: { orders?: boolean }) {
  return (
    <div
      role="status"
      aria-label={orders ? "Đang tải đơn hàng" : "Đang tải sản phẩm"}
      className={pulse + " divide-y divide-[#f0efec]"}
    >
      {[0, 1, 2, 3, 4].map((row) =>
        orders ? (
          <div key={row} className={orderGrid + " px-4 py-4 sm:px-5"}>
            {[0, 1, 2, 3, 4].map((col) => (
              <div
                key={col}
                className={
                  "space-y-2 " +
                  (col === 0 || col === 1 || col === 4
                    ? "col-span-2 md:col-span-1"
                    : "")
                }
              >
                <span className={bar + " h-3.5 w-3/4"} />
                <span className={bar + " h-3 w-1/2"} />
                {col > 0 && <span className={bar + " h-3 w-2/3"} />}
              </div>
            ))}
          </div>
        ) : (
          <div key={row} className="flex items-center gap-3 p-2">
            <span className="size-12 rounded-lg bg-[#f0efec]" />
            <span className={bar + " h-3.5 w-1/3"} />
            <span className={bar + " ml-auto h-3 w-1/5"} />
          </div>
        ),
      )}
    </div>
  );
}

export function ShopContentSkeleton({ path }: { path: string }) {
  if (path.startsWith("/shop/doanh-thu"))
    return (
      <div
        role="status"
        aria-label="Đang tải doanh thu"
        className="rounded-2xl bg-white p-8"
      >
        <span className={bar + " mx-auto h-5 w-1/2 " + pulse} />
      </div>
    );
  return (
    <div className="h-full overflow-hidden rounded-2xl bg-white">
      <div className={"flex gap-3 border-b border-[#f0efec] p-4 " + pulse}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={bar + " h-10 w-32"} />
        ))}
      </div>
      <ListSkeleton orders={!path.startsWith("/shop/san-pham")} />
    </div>
  );
}

export function ShopSkeleton({ path }: { path: string }) {
  return (
    <div className="flex h-dvh bg-[#fdf7ee]">
      <div
        aria-hidden="true"
        className="hidden w-[250px] space-y-4 bg-white p-5 lg:block"
      >
        <span className={bar + " mb-12 h-12 w-16"} />
        {[0, 1, 2].map((i) => (
          <span key={i} className={bar + " h-11"} />
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden px-4 pb-6 md:px-6 lg:px-8 lg:pb-8">
        <span className={bar + " my-6 h-6 w-32 shrink-0"} />
        <ShopContentSkeleton path={path} />
      </div>
    </div>
  );
}
