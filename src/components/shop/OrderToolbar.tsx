import { useContext, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Loader2, Search, X } from "lucide-react";
import { BlurReplace } from "@/components/ui/BlurReplace";
import type { Stage } from "@/lib/shop-orders";
import type { ShopOrder } from "@/lib/shop-orders-cache";
import { OrderToolbarTarget } from "./OrderToolbarContext";
import { StageOptions } from "./OrderActions";
import { applyOrderBatch } from "./orderMutations";

const pill =
  "h-9 shrink-0 cursor-pointer rounded-full px-2.5 text-xs font-semibold whitespace-nowrap transition-colors disabled:cursor-default disabled:opacity-40 sm:h-10 sm:px-4 sm:text-sm";

export function OrderToolbar({
  stage,
  orders,
  selection,
  setSelection,
  input,
  setInput,
  onChanged,
  onShipping,
  loading,
}: {
  stage: Stage;
  orders: ShopOrder[];
  selection: Set<string> | null;
  setSelection: (ids: Set<string> | null) => void;
  input: string;
  setInput: (value: string) => void;
  onChanged: () => void;
  onShipping: (items: ShopOrder[]) => void;
  loading: boolean;
}) {
  const target = useContext(OrderToolbarTarget);
  const moveButton = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState<"move" | "delete" | "result" | null>(null);
  const [pending, setPending] = useState<Stage | "delete" | null>(null);
  const [done, setDone] = useState(0);
  const [pendingTotal, setPendingTotal] = useState(0);
  const [message, setMessage] = useState("");
  const selected = orders.filter((item) => selection?.has(item.orderId));
  const count = selected.length;
  const all = count > 0 && count === orders.length;
  const label = !selection ? "Chọn" : all ? "Bỏ Chọn" : "Chọn Tất Cả";

  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el || !panel) return;
    if (!el.open) el.showModal();
    if (panel !== "move") {
      el.style.removeProperty("left");
      el.style.removeProperty("top");
      el.querySelector("button")?.focus();
      return;
    }
    function place() {
      const rect = moveButton.current?.getBoundingClientRect();
      if (!rect || !el) return;
      el.style.left = Math.max(8, rect.right - el.offsetWidth) + "px";
      el.style.top =
        Math.max(
          8,
          Math.min(rect.bottom + 5, window.innerHeight - el.offsetHeight - 8),
        ) + "px";
    }
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [panel]);

  function close() {
    if (pending) return;
    dialog.current?.close();
    setPanel(null);
  }

  async function run(action: Stage | "delete") {
    if (pending || !count) return;
    if (action === "Đang Vận Chuyển") {
      close();
      onShipping(selected);
      return;
    }
    setPending(action);
    setDone(0);
    setPendingTotal(count);
    const { failed, reason } = await applyOrderBatch(selected, action, setDone);
    setPending(null);
    if (failed.size) {
      setMessage(
        `Đã ${action === "delete" ? "xóa" : "chuyển"} ${count - failed.size}/${count} đơn. ${failed.size} đơn chưa xử lý được. ${reason}`,
      );
      setPanel("result");
      setSelection(failed);
    } else {
      dialog.current?.close();
      setPanel(null);
      setSelection(null);
    }
    onChanged();
  }

  if (!target) return null;
  return createPortal(
    <div className="order-toolbar" data-selecting={selection !== null}>
      <div className="order-toolbar-search" inert={selection !== null}>
        <label className="flex h-10 min-w-0 w-full items-center gap-2 rounded-full bg-[#f7f7f5] px-3 focus-within:ring-1 focus-within:ring-inset focus-within:ring-[#4ba89b]">
          <Search size={17} className="shrink-0 text-[#627873]" />
          <input
            aria-label="Tìm đơn hàng"
            maxLength={100}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tìm đơn"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
          {input && (
            <button
              type="button"
              aria-label="Xóa tìm kiếm"
              onClick={() => setInput("")}
            >
              <X size={15} />
            </button>
          )}
        </label>
      </div>
      <div
        className="order-toolbar-action order-toolbar-delete"
        inert={!selection}
      >
        <button
          type="button"
          className={
            pill +
            " w-full px-0! bg-red-50 text-red-600 enabled:hover:bg-red-100"
          }
          disabled={!count || loading}
          onClick={() => setPanel("delete")}
        >
          Xoá
        </button>
      </div>
      <div
        className="order-toolbar-action order-toolbar-move"
        inert={!selection}
      >
        <button
          type="button"
          ref={moveButton}
          aria-haspopup="dialog"
          className={
            pill +
            " flex w-full items-center justify-center gap-1 px-0! bg-[#f0efec] enabled:hover:bg-[#e6e4df]"
          }
          disabled={!count || loading}
          onClick={() => setPanel("move")}
        >
          Chuyển Đến <ChevronDown size={14} className="shrink-0" />
        </button>
      </div>
      <button
        type="button"
        disabled={loading || !orders.length}
        aria-label={label}
        className={
          pill +
          " order-toolbar-select px-0! bg-[#f0efec] enabled:hover:bg-[#e6e4df]"
        }
        onClick={() => {
          setSelection(
            !selection || all
              ? new Set()
              : new Set(orders.map((o) => o.orderId)),
          );
        }}
      >
        <BlurReplace replaceKey={label}>{label}</BlurReplace>
      </button>
      <div
        className="order-toolbar-action order-toolbar-cancel"
        inert={!selection}
      >
        <button
          type="button"
          aria-label="Hủy chọn"
          className="grid h-9 w-full cursor-pointer place-items-center rounded-full bg-[#f0efec] hover:bg-[#e6e4df] sm:h-10"
          onClick={() => setSelection(null)}
        >
          <X size={16} />
        </button>
      </div>
      {panel && (
        <dialog
          ref={dialog}
          aria-label={
            panel === "move"
              ? "Chuyển Đến"
              : panel === "delete"
                ? "Xác nhận xoá"
                : "Kết quả"
          }
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
          onClick={(e) => {
            if (e.target !== e.currentTarget) return;
            const r = e.currentTarget.getBoundingClientRect();
            if (
              e.clientX < r.left ||
              e.clientX > r.right ||
              e.clientY < r.top ||
              e.clientY > r.bottom
            )
              close();
          }}
          className={`fixed max-h-[calc(100dvh-1rem)] max-w-[calc(100vw-1rem)] rounded-3xl bg-white text-sm text-[#163832] shadow-xl ring-1 ring-black/5 ${panel === "move" ? "inset-auto m-0 w-60 p-2 backdrop:bg-transparent" : "m-auto w-96 p-6 backdrop:bg-black/35"}`}
        >
          {panel === "move" ? (
            <>
              <p className="mx-3 border-b border-black/10 py-2 font-bold">
                Chuyển {count} đơn đến
              </p>
              <fieldset disabled={!!pending}>
                <StageOptions stage={stage} apply={run} pending={pending} />
              </fieldset>
            </>
          ) : panel === "delete" ? (
            <>
              <h2 className="text-lg font-bold">
                Xoá {pending === "delete" ? pendingTotal : count} đơn hàng đã
                chọn?
              </h2>
              <p className="mt-2 text-[#526b66]">
                Thao tác này không thể hoàn tác.
              </p>
              <div className="mt-6 flex justify-end gap-2">
                <button
                  disabled={!!pending}
                  className={pill + " bg-[#f0efec]"}
                  onClick={close}
                >
                  Huỷ
                </button>
                <button
                  disabled={!!pending}
                  aria-busy={pending === "delete"}
                  className={
                    pill +
                    " grid place-items-center bg-red-600 text-white" +
                    (pending === "delete" ? " disabled:opacity-100!" : "")
                  }
                  onClick={() => run("delete")}
                >
                  <span
                    aria-hidden={pending === "delete"}
                    className={`col-start-1 row-start-1 ${pending === "delete" ? "invisible" : ""}`}
                  >
                    Xoá {pending === "delete" ? pendingTotal : count} đơn
                  </span>
                  {pending === "delete" && (
                    <span
                      role="status"
                      className="col-start-1 row-start-1 flex items-center justify-center gap-2 tabular-nums"
                    >
                      <Loader2
                        size={16}
                        aria-hidden="true"
                        className="shrink-0 animate-spin"
                      />
                      {done} / {pendingTotal}
                    </span>
                  )}
                </button>
              </div>
            </>
          ) : (
            <>
              <p role="alert">{message}</p>
              <button className={pill + " mt-4 bg-[#f0efec]"} onClick={close}>
                Đóng
              </button>
            </>
          )}
          {pending && panel !== "delete" && (
            <p
              role="status"
              className="flex items-center justify-center gap-2 pt-2"
            >
              {done} / {pendingTotal}
            </p>
          )}
        </dialog>
      )}
    </div>,
    target,
  );
}
