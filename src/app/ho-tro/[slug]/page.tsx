import { notFound } from "next/navigation";

const SUPPORT_PAGES: Record<string, { title: string; description: string }> = {
  "hoi-dap": {
    title: "Hỏi Đáp",
    description: "Câu trả lời cho các thắc mắc thường gặp khi mua hàng tại Seleven Shop.",
  },
  "dat-hang": {
    title: "Đặt Hàng",
    description: "Nội dung đang cập nhật.",
  },
  "sua-chua": {
    title: "Sửa Chữa",
    description: "Nội dung đang cập nhật.",
  },
  "gop-y": {
    title: "Góp Ý",
    description: "Nội dung đang cập nhật.",
  },
};

export default async function SupportPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supportPage = SUPPORT_PAGES[slug];
  if (!supportPage) notFound();

  if (slug === "hoi-dap") {
    return (
      <div className="mx-auto max-w-2xl scroll-mt-24 px-4 pt-10 pb-16 md:px-8 md:pt-14 md:pb-20">
        <h1 className="text-center text-2xl font-bold tracking-tight text-[#163832] md:text-3xl">
          {supportPage.title}
        </h1>
        <p className="mt-2.5 text-center text-sm leading-relaxed text-[#526b66] md:text-base">
          Nội dung đang cập nhật.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl scroll-mt-24 px-4 pt-10 pb-16 md:px-8 md:pt-14 md:pb-20">
      <h1 className="text-2xl font-bold tracking-tight text-[#163832] md:text-3xl">
        {supportPage.title}
      </h1>
      <p className="mt-2.5 text-sm leading-relaxed text-[#526b66] md:text-base">
        {supportPage.description}
      </p>
    </div>
  );
}
