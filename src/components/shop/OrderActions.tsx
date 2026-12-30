import { OrderStageIcon } from "./OrderStageIcon";
import { useLayoutEffect, useRef, useState } from "react";
import {
  Check,
  ChevronRight,
  Copy,
  Ellipsis,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";
import { stages, type Stage } from "@/lib/shop-orders";
import type { ShopOrder } from "@/lib/shop-orders-cache";
import { applyOrderAction } from "./orderMutations";
import { copyOrderContent, orderCopyContent } from "@/lib/order-copy";

const option =
  "flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[#f0efec] disabled:cursor-default";

export function StageOptions({
  stage,
  pending,
  apply,
}: {
  stage: Stage;
  pending: Stage | "delete" | null;
  apply: (next: Stage) => void;
}) {
  const busy = pending !== null;
  return (
    <>
      {stages.map((next) => (
        <button
          key={next}
          className={option + " font-medium"}
          disabled={next === stage}
          onClick={() => apply(next)}
        >
          <OrderStageIcon stage={next} />
          <span className="flex-1">{next}</span>
          {next === stage && (
            <Check
              size={16}
              className={`motion-safe:transition-[opacity,scale] duration-200 ease-out ${busy ? "scale-50 opacity-0" : "scale-100 opacity-100"}`}
            />
          )}
          {pending === next && (
            <span role="status">
              <Loader2 size={16} className="animate-spin" />
              <span className="sr-only">Đang chuyển sang {next}</span>
            </span>
          )}
        </button>
      ))}
    </>
  );
}

export function OrderActions({
  item,
  stage,
  onChanged,
  onEdit,
  onShipping,
  onCopied,
}: {
  item: ShopOrder;
  stage: Stage;
  onChanged: () => void;
  onEdit: () => void;
  onShipping: () => void;
  onCopied: () => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState<"menu" | "stages" | "delete" | null>(null);
  const [pending, setPending] = useState<Stage | "delete" | null>(null);
  const busy = pending !== null;
  const [error, setError] = useState("");
  const [copying, setCopying] = useState(false);
  const expanded = panel === "stages";
  const deleting = panel === "delete";

  useLayoutEffect(() => {
    const el = dialog.current;
    const anchor = trigger.current;
    if (!el || !anchor || !panel) return;
    if (!el.open) el.showModal();
    el.querySelector("button")?.focus({ preventScroll: true });
    if (panel === "delete") {
      el.style.removeProperty("top");
      el.style.removeProperty("left");
      return;
    }
    function position() {
      if (!anchor || !el) return;
      const rect = anchor.getBoundingClientRect();
      const below = rect.bottom + 4;
      const top =
        below + el.offsetHeight <= window.innerHeight - 8 ||
        below <= window.innerHeight / 2
          ? below
          : rect.top - el.offsetHeight - 4;
      el.style.top =
        Math.max(8, Math.min(top, window.innerHeight - el.offsetHeight - 8)) +
        "px";
      el.style.left = Math.max(8, rect.right - el.offsetWidth) + "px";
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(el);
    window.addEventListener("resize", position);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", position);
    };
  }, [panel]);

  function close() {
    dialog.current?.close();
    setPanel(null);
    setError("");
  }

  async function copyOrder() {
    if (copying || busy) return;
    setError("");
    try {
      const content = orderCopyContent(item);
      setCopying(true);
      if (!(await copyOrderContent(content, dialog.current))) {
        throw Error("Không thể sao chép đơn. Vui lòng thử lại.");
      }
      close();
      onCopied();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể sao chép đơn.");
    } finally {
      setCopying(false);
    }
  }

  async function apply(next: Stage | "delete") {
    if (busy) return;
    if (next === "Đang Vận Chuyển") {
      close();
      onShipping();
      return;
    }
    setPending(next);
    setError("");
    try {
      await applyOrderAction(item, next);
      close();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể cập nhật đơn hàng.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div
      className="absolute top-3 right-3 md:static"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        ref={trigger}
        type="button"
        aria-label={`Thao tác đơn ${item.orderId}`}
        aria-haspopup="dialog"
        aria-expanded={!!panel}
        className="grid size-9 cursor-pointer place-items-center rounded-full text-[#526b66] hover:bg-[#f0efec] aria-expanded:bg-[#f0efec]"
        onClick={() => setPanel("menu")}
      >
        <Ellipsis size={20} />
      </button>
      {panel && (
        <dialog
          ref={dialog}
          aria-label={deleting ? "Xóa đơn hàng" : "Thao tác đơn hàng"}
          className={`fixed max-h-[calc(100dvh-1rem)] max-w-[calc(100vw-1rem)] rounded-3xl text-sm font-semibold text-[#163832] shadow-xl ring-1 ring-black/5 ${
            deleting
              ? "m-auto w-96 bg-white p-6 backdrop:bg-black/35"
              : "inset-auto m-0 w-60 bg-white/90 p-1.5 backdrop-blur-xl backdrop:bg-transparent"
          }`}
          onCancel={(e) => {
            e.preventDefault();
            if (!busy) close();
          }}
          onClick={(e) => {
            if (e.target !== e.currentTarget || busy) return;
            const rect = e.currentTarget.getBoundingClientRect();
            if (
              e.clientX < rect.left ||
              e.clientX > rect.right ||
              e.clientY < rect.top ||
              e.clientY > rect.bottom
            )
              close();
          }}
        >
          <fieldset disabled={busy} className="min-w-0">
            {deleting ? (
              <>
                <h2 className="text-lg font-bold">
                  Xóa đơn hàng {item.orderId}?
                </h2>
                <p className="mt-2 font-normal text-[#526b66]">
                  Thao tác này không thể hoàn tác.
                </p>
                <div className="mt-6 flex justify-end gap-2">
                  <button
                    className="cursor-pointer rounded-full bg-[#f0efec] px-5 py-2"
                    onClick={close}
                  >
                    Hủy
                  </button>
                  <button
                    className="cursor-pointer rounded-full bg-red-600 px-5 py-2 text-white hover:bg-red-700"
                    onClick={() => apply("delete")}
                  >
                    {busy ? "Đang xóa…" : "Xóa"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div
                  inert={expanded}
                  className={`grid motion-safe:transition-[grid-template-rows,opacity] duration-200 ease-out ${expanded ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"}`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <button
                      type="button"
                      className={option}
                      disabled={copying}
                      onClick={copyOrder}
                    >
                      <Copy size={17} />{" "}
                      <span className="flex-1">Sao Chép Đơn</span>
                    </button>
                  </div>
                </div>
                <div
                  className={`rounded-[20px] transition-shadow ${expanded ? "bg-white shadow-md ring-1 ring-black/5" : ""}`}
                >
                  <button
                    aria-expanded={expanded}
                    className={
                      option + " rounded-[20px] aria-expanded:font-bold"
                    }
                    onClick={() => {
                      setError("");
                      setPanel(expanded ? "menu" : "stages");
                    }}
                  >
                    <OrderStageIcon stage={stage} />
                    <span className="flex-1">{stage}</span>
                    <ChevronRight
                      size={16}
                      className={`motion-safe:transition-transform ${expanded ? "rotate-90" : ""}`}
                    />
                  </button>
                  <div
                    inert={!expanded}
                    className={`grid motion-safe:transition-[grid-template-rows,opacity] duration-200 ease-out ${expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <div className="mx-3 border-t border-black/10" />
                      <div className="p-1">
                        <StageOptions
                          stage={stage}
                          pending={pending}
                          apply={apply}
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <div
                  inert={expanded}
                  className={`grid motion-safe:transition-[grid-template-rows,opacity] duration-200 ease-out ${expanded ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"}`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <button
                      type="button"
                      className={option}
                      onClick={() => {
                        close();
                        onEdit();
                      }}
                    >
                      <Pencil size={17} /> <span className="flex-1">Sửa</span>
                    </button>
                    <div className="mx-3 border-t border-black/10" />
                    <button
                      className={option + " text-red-600 hover:bg-red-50"}
                      onClick={() => setPanel("delete")}
                    >
                      <Trash2 size={17} /> <span className="flex-1">Xóa</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </fieldset>
          {error && (
            <p role="alert" className="p-2 text-xs text-red-600">
              {error}
            </p>
          )}
        </dialog>
      )}
    </div>
  );
}
