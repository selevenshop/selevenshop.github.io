import { StoreImage } from "@/components/ui/StoreImage";
import { Price } from "@/components/ui/Price";
import type { CartItem } from "@/components/cart/CartContext";

function getColorSwatch(color: string) {
  const normalized = color.toLocaleLowerCase("vi");
  if (normalized.includes("đen")) return "#1a1a1a";
  if (normalized.includes("trắng")) return "#f5f5f5";
  if (normalized.includes("tím")) return "#9b8bc1";
  if (normalized.includes("xanh")) return "#4b82c3";
  if (normalized.includes("xám")) return "#888888";
  return "#b8b8b8";
}

type OrderProductLineProps = Pick<CartItem, "image" | "title" | "color" | "option" | "warranty" | "price" | "quantity">;

export function OrderProductLine({ item }: { item: OrderProductLineProps }) {
  return (
    <div className="flex items-start gap-4">
      {item.image ? (
        <StoreImage src={item.image} alt={item.title} className="h-16 w-16 flex-shrink-0 rounded-xl bg-[#f3f3f1] object-contain p-2 min-[1200px]:h-[72px] min-[1200px]:w-[72px]" />
      ) : (
        <div aria-hidden="true" className="h-16 w-16 flex-shrink-0 rounded-xl bg-[#f3f3f1] min-[1200px]:h-[72px] min-[1200px]:w-[72px]" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-extrabold text-[#1a1a1a] select-text">{item.title}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-[#666666]">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-3 w-3 flex-shrink-0 rounded-full shadow-[inset_0_2px_4px_rgba(0,0,0,0.22)]" style={{ backgroundColor: getColorSwatch(item.color) }} />
            {item.color}
          </span>
          {item.option && <><span aria-hidden="true">·</span><span>{item.option}</span></>}
          {item.warranty && <><span aria-hidden="true">·</span><span>{item.warranty}</span></>}
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="text-xs text-[#666666]">× {item.quantity}</p>
          <p className="text-sm font-bold text-[#1a1a1a]"><Price value={item.price * item.quantity} /></p>
        </div>
      </div>
    </div>
  );
}
