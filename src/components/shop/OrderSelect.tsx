import type { ComponentPropsWithoutRef } from "react";
import { ChevronDown } from "lucide-react";

const select =
  "h-[42px] w-full appearance-none rounded-xl border border-[#e5e5e3] bg-white py-2.5 pl-4 pr-10 text-sm font-medium outline-none focus:border-[#1a1a1a] disabled:cursor-not-allowed disabled:bg-[#f5f5f3]";
const arrow =
  "pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a1a1a]";

export function OrderSelect(props: ComponentPropsWithoutRef<"select">) {
  return (
    <span className="relative block">
      <select {...props} className={select} />
      <ChevronDown aria-hidden="true" className={arrow} />
    </span>
  );
}
