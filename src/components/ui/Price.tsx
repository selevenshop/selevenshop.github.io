import React from "react";

export function Price({ value }: { value: number }) {
  return (
    <span className="inline-flex items-baseline gap-0.5">
      <span className="text-[0.8em] underline underline-offset-2">đ</span>
      <span>{value.toLocaleString("de-DE")}</span>
    </span>
  );
}
