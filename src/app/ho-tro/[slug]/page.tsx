import React from "react";
import { notFound } from "next/navigation";
import { FaqSection } from "@/components/home/FaqSection";

const SUPPORT_PAGES: Record<string, { title: string; description: string }> = {
  "hoi-dap": {
    title: "Hỏi Đáp",
    description: "Câu trả lời cho các thắc mắc thường gặp khi mua hàng tại Seleven Shop.",
  },
  "dat-hang": {
    title: "Đặt Hàng",
    description: "Hướng dẫn đặt hàng tại Seleven Shop.",
  },
  "sua-chua": {
    title: "Sửa Chữa",
    description: "Thông tin dịch vụ sửa chữa sản phẩm tại Seleven Shop.",
  },
  "gop-y": {
    title: "Góp Ý",
    description: "Gửi góp ý để Seleven Shop cải thiện sản phẩm và dịch vụ.",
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
      <>
        <div className="mx-auto max-w-2xl px-4 pt-12 md:px-8 md:pt-20">
          <h1 className="text-3xl font-bold tracking-tight text-[#1a1a1a]">
            {supportPage.title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#1a1a1a]">
            {supportPage.description}
          </p>
        </div>
        <FaqSection />
      </>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 md:px-8 md:py-20">
      <h1 className="text-3xl font-bold tracking-tight text-[#1a1a1a]">
        {supportPage.title}
      </h1>
      <p className="mt-3 text-base leading-relaxed text-[#1a1a1a]">
        {supportPage.description}
      </p>
    </div>
  );
}
