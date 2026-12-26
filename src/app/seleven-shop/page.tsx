import Link from "next/link";

export default function SelevenShopPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-8 md:py-20">
      <h1 className="text-3xl font-bold tracking-tight text-[#163832] md:text-4xl">
        Seleven Shop
      </h1>
      <p className="mt-4 text-base leading-relaxed text-[#526b66]">
        Chuyên kinh doanh gaming gear &amp; office gear chính hãng đã qua sử
        dụng (2nd) và mới 100% — tập trung vào các dòng chuột, bàn phím, tai
        nghe, webcam và loa Logitech chất lượng cao, giá tốt, bảo hành rõ ràng.
      </p>

      <div className="mt-8">
        <Link
          href="/chuot/logitech-gaming"
          className="inline-block rounded-full bg-[#163832] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1e4d45]"
        >
          Xem Sản Phẩm
        </Link>
      </div>
    </div>
  );
}
