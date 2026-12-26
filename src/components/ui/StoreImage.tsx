"use client";

import type { ComponentProps } from "react";

const fallback = "/images/placeholder.svg";
export function catalogImage(src: string, full = false) {
  if (!src.startsWith("/") || src.startsWith("//")) return src;
  return src.replace(
    /\/images\/products\/(.+)\.png$/i,
    `/catalog/${full ? 1440 : 480}/$1.webp`,
  );
}

export function StoreImage({
  src,
  alt,
  full,
  loading = "lazy",
  ...props
}: ComponentProps<"img"> & { full?: boolean }) {
  const url =
    typeof src === "string" && src ? catalogImage(src, full) : src || fallback;
  // Pages serves pre-generated WebP assets without the Next.js image server.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      alt={alt ?? ""}
      src={url}
      decoding="async"
      loading={loading}
      onError={(event) => {
        const image = event.currentTarget;
        if (image.getAttribute("src") !== fallback) image.src = fallback;
      }}
    />
  );
}
