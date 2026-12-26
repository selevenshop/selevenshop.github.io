import React, { useSyncExternalStore } from "react";
const subscribe = (fn) => {
  window.addEventListener("popstate", fn);
  return () => window.removeEventListener("popstate", fn);
};
function path() {
  const value =
    location.pathname.slice(PAGES_BASE.length).replace(/\/+$/, "") || "/";
  try {
    return decodeURIComponent(value);
  } catch {
    return "/404";
  }
}
export function usePathname() {
  return useSyncExternalStore(subscribe, path);
}
function visit(href, replace) {
  if (!href.startsWith("/") || href.startsWith("//")) return;
  history[replace ? "replaceState" : "pushState"](null, "", PAGES_BASE + href);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo(0, 0);
}
const router = {
  push: (href) => visit(href, false),
  replace: (href) => visit(href, true),
  back: () => history.back(),
};
export const useRouter = () => router;
export function notFound() {
  throw Error("404");
}
export default function Link({
  href,
  onClick,
  replace,
  ...props
}) {
  delete props.prefetch;
  delete props.scroll;
  const local = href.startsWith("/") && !href.startsWith("//");
  return (
    <a
      {...props}
      href={local ? PAGES_BASE + href : href}
      onClick={(e) => {
        onClick?.(e);
        if (
          !local ||
          e.defaultPrevented ||
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey ||
          props.target ||
          props.download
        )
          return;
        e.preventDefault();
        visit(href, replace);
      }}
    />
  );
}
