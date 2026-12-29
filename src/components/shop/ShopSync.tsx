"use client";

import { createContext, useContext } from "react";
import { createPortal } from "react-dom";
import { RefreshCw } from "lucide-react";

import type { Feedback } from "@/components/FeedbackForm";

export type FeedbackList = {
  items: Omit<Feedback, "images">[];
  total: number;
  page: number;
};
export const feedbackPages = new Map<number, FeedbackList>();

export const SyncTarget = createContext<HTMLDivElement | null>(null);

export function ShopSync({ busy, sync }: { busy: boolean; sync: () => void }) {
  const target = useContext(SyncTarget);
  if (!target) return null;
  const label = busy ? "Đang đồng bộ…" : "Đồng bộ với Google Sheets";
  return createPortal(
    <button
      type="button"
      disabled={busy}
      title={label}
      aria-label={label}
      onClick={sync}
      className="grid size-9 cursor-pointer place-items-center rounded-full text-[#526b66] transition-colors hover:bg-[#f0efec] hover:text-[#163832] disabled:cursor-wait"
    >
      <RefreshCw size={17} className={busy ? "animate-spin" : ""} />
    </button>,
    target,
  );
}
