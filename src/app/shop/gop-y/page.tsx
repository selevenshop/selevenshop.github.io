"use client";
import { feedbackPages, ShopSync, type FeedbackList } from "@/components/shop/ShopSync";
import { useEffect, useState, useRef } from "react";
import { ChevronLeft, ChevronRight, X, Pencil } from "lucide-react";
import {
  FeedbackForm,
  feedbackRequest,
  type Feedback,
} from "@/components/FeedbackForm";

function Editor({
  item,
  close,
  done,
}: {
  item: Feedback;
  close: () => void;
  done: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!ref.current?.querySelector("fieldset:disabled")) close();
      }}
      className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-xl overflow-auto rounded-3xl bg-white p-5 text-[#163832] shadow-xl backdrop:bg-black/35"
    >
      <header className="flex items-center gap-4 border-b border-[#f0efec] pb-4">
        <button
          aria-label="Đóng"
          onClick={() => {
            if (!ref.current?.querySelector("fieldset:disabled")) close();
          }}
        >
          <X size={18} />
        </button>
        <h2 className="font-bold">Sửa Góp Ý</h2>
      </header>
      <FeedbackForm item={item} done={done} />
    </dialog>
  );
}
const grid =
  "grid grid-cols-[1fr_auto] items-center gap-3 px-5 py-3 md:grid-cols-[1fr_1.2fr_3fr_60px_24px]";
export default function FeedbackPage() {
  const [data, setData] = useState<FeedbackList | undefined>(() => feedbackPages.get(1)),
    [page, setPage] = useState(1),
    [revision, setRevision] = useState(0),
    [item, setItem] = useState<Feedback>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(!data);
  function reload() {
    feedbackPages.clear();
    setRevision((v) => v + 1);
  }
  useEffect(() => {
    const cached = feedbackPages.get(page);
    if (cached) {
      setData(cached);
      setError("");
      setBusy(false);
      return;
    }
    let active = true;
    setBusy(true);
    setError("");
    feedbackRequest("PUT", { page })
      .then((result) => {
        if (active) {
          feedbackPages.set(result.page, result);
          setData(result);
          setPage(result.page);
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [page, revision]);
  async function edit(id: string) {
    setBusy(true);
    setError("");
    try {
      setItem((await feedbackRequest("PUT", { id })).item);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể tải góp ý.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl bg-white text-[#163832]">
      <header className="flex items-center justify-between border-b border-[#f0efec] px-5 py-3 text-sm font-semibold">
        Góp Ý {data && `(${data.total})`}
        <ShopSync busy={busy} sync={reload} />
      </header>
      {error && (
        <p role="alert" className="p-4 text-red-700">
          {error}
        </p>
      )}
      <div className="min-h-0 flex-1 overflow-auto" aria-busy={busy}>
        <div
          className={
            grid +
            " sticky top-0 hidden border-b border-[#f0efec] bg-white text-xs font-semibold text-[#627873] md:grid"
          }
        >
          <span>Ngày Gửi</span>
          <span>Khách Hàng</span>
          <span>Nội Dung</span>
          <span>Ảnh</span>
        </div>
        {data?.items.map((row) => (
          <button
            key={row.id}
            disabled={busy}
            onClick={() => edit(row.id)}
            className={
              grid +
              " w-full border-b border-[#f0efec] text-left text-sm hover:bg-[#f5f8f7]"
            }
          >
            <span className="text-xs text-[#627873]">
              {new Date(row.date).toLocaleString("vi-VN")}
            </span>
            <strong className="truncate">{row.name}</strong>
            <span className="line-clamp-2 break-words">{row.content}</span>
            <span>{row.count} ảnh</span>
            <Pencil size={15} />
          </button>
        ))}
        {!data?.items.length && !error && (
          <p className="py-16 text-center text-sm text-[#627873]">
            {busy ? "Đang tải…" : "Chưa có góp ý."}
          </p>
        )}
      </div>
      <footer className="flex h-12 shrink-0 items-center justify-between border-t border-[#f0efec] px-5 text-xs font-semibold text-[#526b66]">
        <button
          aria-label="Trang trước"
          disabled={busy || page <= 1}
          className="disabled:opacity-30"
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft size={18} />
        </button>
        Trang {page} / {Math.max(1, Math.ceil((data?.total || 0) / 20))}
        <button
          aria-label="Trang sau"
          disabled={busy || page * 20 >= (data?.total || 0)}
          className="disabled:opacity-30"
          onClick={() => setPage(page + 1)}
        >
          <ChevronRight size={18} />
        </button>
      </footer>
      {item && (
        <Editor
          item={item}
          close={() => setItem(undefined)}
          done={() => {
            setItem(undefined);
            reload();
          }}
        />
      )}
    </div>
  );
}
