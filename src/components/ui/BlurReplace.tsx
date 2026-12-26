"use client";

import React, { useEffect, useRef, useState } from "react";

interface BlurReplaceProps {
  /** Thay đổi key này để kích hoạt hiệu ứng BlurReplace */
  replaceKey: string | number;
  children: React.ReactNode;
  /** Thời gian chuyển đổi (ms), mặc định 320ms */
  duration?: number;
  /** Độ mờ tối đa (px), mặc định 8px */
  blur?: number;
  /** Dùng "span" cho text/icon inline hoặc "div" cho khối */
  as?: "span" | "div";
  /** Kích hoạt hiệu ứng blur-in ngay khi mount lần đầu */
  animateOnMount?: boolean;
  className?: string;
}

/**
 * Component mô phỏng hiệu ứng BlurReplace của iOS (SwiftUI).
 * Dùng CSS keyframes thuần + layer exit position:absolute để không bị giật layout.
 */
export function BlurReplace({
  replaceKey,
  children,
  duration = 320,
  blur = 8,
  as = "span",
  animateOnMount = false,
  className = "",
}: BlurReplaceProps) {
  const previous = useRef({key: replaceKey, content: children});
  const [current, setCurrent] = useState({key: replaceKey, animateIn: animateOnMount});
  const [exiting, setExiting] = useState<typeof previous.current | null>(null);

  useEffect(() => {
    const old = previous.current;
    previous.current = {key: replaceKey, content: children};
    if (old.key !== replaceKey) {
      setExiting(old);
      setCurrent({key: replaceKey, animateIn: true});
    }
  }, [replaceKey, children]);

  useEffect(() => {
    if (!exiting) return;
    const timer = window.setTimeout(() => setExiting(null), duration);
    return () => window.clearTimeout(timer);
  }, [exiting, duration]);

  const Tag = as;
  const displayClass = as === "span" ? "inline-flex" : "flex";
  const easing = "cubic-bezier(0.22, 1, 0.36, 1)";

  const wrapClass = as === "span" ? "whitespace-nowrap" : "w-full";
  const alignClass = as === "span" ? "items-center" : "items-start";

  return (
    <Tag
      className={`relative ${displayClass} ${alignClass} ${className}`}
      style={{ "--blur-amount": `${blur}px` } as React.CSSProperties}
    >
      {exiting && (
        <Tag
          key={`exit-${exiting.key}`}
          aria-hidden
          className={`pointer-events-none absolute inset-0 flex ${alignClass} ${wrapClass} will-change-[filter,opacity]`}
          style={{
            animation: `blur-replace-out ${duration}ms ${easing} forwards`,
            transform: "translateZ(0)",
          }}
        >
          {exiting.content}
        </Tag>
      )}
      <Tag
        key={`in-${current.key}`}
        className={`relative ${wrapClass} will-change-[filter,opacity]`}
        style={
          current.animateIn
            ? {
                animation: `blur-replace-in ${duration}ms ${easing} both`,
                transform: "translateZ(0)",
              }
            : undefined
        }
      >
        {children}
      </Tag>
    </Tag>
  );
}
