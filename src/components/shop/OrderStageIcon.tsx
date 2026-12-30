import type { Stage } from "@/lib/shop-orders";

const paths: Record<Stage, string> = {
  "Đang Xử Lí": `
    M5 2h14a1 1 0 0 1 0 2v2c0 2.7-1.9 4.6-4.1 6 2.2 1.4 4.1 3.3 4.1 6v2a1 1 0 0 1 0 2H5a1 1 0 0 1 0-2v-2c0-2.7 1.9-4.6 4.1-6C6.9 10.6 5 8.7 5 6V4a1 1 0 0 1 0-2Z
    M7 4h10v2H7Z M7 18v2l5-4 5 4v-2c0-2-2.6-4-5-5-2.4 1-5 3-5 5Z`,
  "Đang Vận Chuyển": `
    M1 6a2 2 0 0 1 2-2h11v13H9.9a4 4 0 0 0-7.8 0H1Z
    M15.5 7H20l3 5v5h-1.1a4 4 0 0 0-6.4-2.12Z
    M17 9v3h4l-1.8-3Z
    M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z
    M21 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z`,
  "Đã Giao": `
    M12 1 22 6 12 11 2 6Z M2 8l9 4.5V23l-9-4.5Z
    M13 12.5 22 8v10.5L13 23Z
    M14 16.7l1.2-1.4 1.6 1.3 3-5 1.4 1-4 6.7Z`,
  "Đã Tất Toán": `
    M2 6a3 3 0 0 1 3-3h13v2H5a1 1 0 0 0 0 2h15a2 2 0 0 1 2 2v2h-5a3.5 3.5 0 0 0 0 7h5v1a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3Z
    M17 12.5h5v4h-5a2 2 0 0 1 0-4Z
    M18 14.5a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z`,
};

export function OrderStageIcon({ stage }: { stage: Stage }) {
  return (
    <svg aria-hidden="true" className="size-[18px] shrink-0" viewBox="0 0 24 24" fill="currentColor">
      <path fillRule="evenodd" d={paths[stage]} />
    </svg>
  );
}
