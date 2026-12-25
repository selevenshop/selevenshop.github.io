import React from "react";
import { notFound } from "next/navigation";
import { ShieldCheck } from "lucide-react";

const POLICY_PAGES: Record<string, { title: string; description: string }> = {
  "bao-hanh": {
    title: "Chính Sách Bảo Hành",
    description: "Chỉnh sửa và áp dụng lần cuối từ 1/12/2026.",
  },
  "doi-tra": {
    title: "Chính Sách Đổi Trả",
    description: "Chỉnh sửa và áp dụng lần cuối từ 1/12/2026.",
  },
  "van-chuyen": {
    title: "Chính Sách Vận Chuyển",
    description: "Thông tin về giao nhận và vận chuyển đơn hàng tại Seleven Shop.",
  },
  "thanh-toan": {
    title: "Chính Sách Thanh Toán",
    description: "Thông tin về các phương thức thanh toán tại Seleven Shop.",
  },
  "hoi-dap": {
    title: "Hỏi Đáp",
    description: "Câu trả lời cho các thắc mắc thường gặp khi mua hàng tại Seleven Shop.",
  },
  "cach-dat-hang": {
    title: "Cách Đặt Hàng",
    description: "Thông tin hướng dẫn đặt hàng tại Seleven Shop.",
  },
  "sua-chua": {
    title: "Sửa Chữa",
    description: "Thông tin dịch vụ sửa chữa sản phẩm tại Seleven Shop.",
  },
};

interface PolicySection {
  title: string;
  items?: string[];
  paragraphs?: string[];
  noticeBefore?: string;
  noticeDetail?: string;
  noticeAfter?: string;
  noticeEnd?: string;
}

const WARRANTY_SECTIONS: PolicySection[] = [
  {
    title: "Thời hạn bảo hành",
    items: [
      "Chuột: 3 tháng bảo hành tại shop.",
      "Phím, tai nghe và phụ kiện khác: 1 tháng bảo hành tại shop.",
      "Một số phụ kiện đặc biệt sẽ không có bảo hành (pad chuột, feet chuột, ...).",
      "Sản phẩm có bảo hành hãng sẽ ghi tháng/năm bảo hành từ hãng. Khách mua có thể tự xử lí với hãng sau khi mua sản phẩm có bảo hành hãng.",
    ],
  },
  {
    title: "Điều kiện bảo hành",
    items: [
      "Tem bảo hành còn nguyên vẹn.",
      "Ốc vít của sản phẩm không có dấu hiệu bị cạy mở.",
      "Sản phẩm không bị vào nước, chất liệu có nước, bám bụi bẩn, keo, ...",
      "Sản phẩm không bị vỡ nát do tác động vật lý dù vô ý hay cố ý.",
      "Sản phẩm không có dấu hiệu bị chập cháy, ám khói do vật liệu nổ, chảy nhựa.",
      "Sản phẩm sử dụng sai quy cách về sạc pin, thao tác dẫn đến hư hỏng vô ý.",
      "Sản phẩm còn đủ linh kiện và phụ kiện khi shop bán ra, không bị tráo hàng, tráo linh kiện và thay đổi cấu trúc linh kiện, phụ kiện (trừ các trường hợp thay feet, dán grip tape, mất hộp, thiếu phụ kiện phụ). Riêng trường hợp thiếu phụ kiện phụ trước khi bảo hành, vui lòng chụp lại và báo trước với shop. Shop sẽ không chịu trách nhiệm khi phụ kiện gửi về không đủ.",
    ],
  },
  {
    title: "Chi Phí Vận chuyển",
    items: [
      "Trong vòng 3 ngày (từ ngày nhận hàng): shop chịu phí ship 2 chiều.",
      "Từ ngày thứ 4 đến ngày thứ 30 (tròn 1 tháng từ ngày nhận hàng): khách chịu phí ship gửi về, shop chịu phí ship gửi lại.",
      "Sau 1 tháng: khách chịu 2 đầu phí ship gửi về và chiều shop gửi lại.",
    ],
  },
  {
    title: "Hậu Mãi",
    paragraphs: [
      "Shop sẽ sẵn sàng hỗ trợ những trường hợp còn có thể cứu vãn sản phẩm trong thời gian còn bảo hành, thông qua thảo luận về chi phí sửa chữa và nguồn linh kiện phục vụ cho sửa chữa nếu có thể. Nếu không đạt được thỏa thuận, shop có thể tư vấn khách đem đến một shop quen khác chuyên sửa chữa gaming gear chuyên sâu để khách hàng tự quyết định việc sửa chữa sản phẩm với các thỏa thuận khác.",
      "Sau khi hết thời hạn bảo hành, shop có nhận sửa chữa các lỗi cơ bản của sản phẩm về switch, lăn, các nút, ... Nếu không thể sửa chữa các lỗi nặng hơn, shop có thể tư vấn khách đem đến một shop quen khác chuyên sửa chữa gaming gear chuyên sâu để khách hàng có thể sửa chữa sản phẩm.",
    ],
  },
];

const RETURN_SECTIONS: PolicySection[] = [
  {
    title: "Thời hạn đổi trả",
    items: [
      "Tối đa 1 ngày sau khi đơn hàng giao thành công.",
      "Đổi sản phẩm khác (sẵn tại chi nhánh shop) hoặc hoàn 100% tiền hàng đã thanh toán.",
      "Sau thời gian trên không đổi trả vì bất kì lý do nào; sản phẩm sẽ được bảo hành nếu phát sinh lỗi.",
    ],
  },
  {
    title: "Điều kiện đổi trả",
    noticeBefore:
      "CỰC KÌ QUAN TRỌNG, BẮT BUỘC PHẢI CÓ VIDEO KHI MỞ GÓI HÀNG.",
    noticeDetail:
      "Video quay các góc gói hàng chưa bị tháo mở hoặc có dấu hiệu tháo mở khi nhận từ shipper, có mặt shipper tại đó khi nhận hàng, quay từ trong ra ngoài gói hàng và cận cảnh lỗi ngoại hình sản phẩm từ khi mở gói đến khi bắt đầu sử dụng hoặc bắt đầu kiểm tra.",
    noticeAfter:
      "Không đáp ứng điều kiện video mở gói hàng thì sản phẩm sẽ được đưa về diện bảo hành nếu phát sinh lỗi, không áp dụng đổi trả.",
    items: [
      "Sản phẩm bị hư hỏng ngay lần đầu tiên hoặc trong ngày khi sử dụng.",
      "Sản phẩm không thuộc nhóm sản phẩm hàng thanh lý.",
      "Sản phẩm bị nứt, vỡ khi vừa nhận hàng và khui hàng.",
      "Sản phẩm có dấu hiệu bị cạy mở, bị tráo hàng, tráo phụ kiện từ khâu vận chuyển.",
      "Sản phẩm có dính nước, chất liệu có nước, bụi bẩn, keo, ... khi khui hàng.",
    ],
    noticeEnd:
      "Khách hàng vui lòng liên hệ shop khi gặp các trường hợp trên để trao đổi về trách nhiệm và giải quyết các vấn đề liên quan đến vận chuyển và sử dụng sản phẩm.",
  },
  {
    title: "Chi Phí Vận chuyển",
    items: [
      "Shop chịu 2 đầu phí ship nếu đạt thỏa thuận đổi sản phẩm khác do sản phẩm hư hỏng.",
      "Shop chịu 1 đầu phí ship gửi lại nếu đạt thỏa thuận hoàn trả sản phẩm và nhận lại 100% tiền.",
    ],
  },
];

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const policy = POLICY_PAGES[slug];
  if (!policy) notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 md:px-8 md:py-20">
      <div className="flex items-center gap-3">
        {slug === "bao-hanh" && (
          <ShieldCheck
            className="h-7 w-7 flex-shrink-0 text-[#1a1a1a]"
            strokeWidth={1.8}
            aria-hidden="true"
          />
        )}
        <h1 className="text-2xl font-bold tracking-tight text-[#1a1a1a] md:text-3xl">
          {policy.title}
        </h1>
      </div>
      <p className="mt-3 text-lg leading-relaxed text-[#1a1a1a] md:text-xl">
        {policy.description}
      </p>
      {slug === "bao-hanh" && (
        <div className="mt-8 space-y-8">
          {WARRANTY_SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="text-2xl font-bold tracking-tight text-[#1a1a1a] md:text-3xl">
                {section.title}
              </h2>
              {section.items && (
                <ul className="mt-3 list-disc space-y-2 pl-5 text-lg leading-relaxed text-[#1a1a1a] md:text-xl">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {section.paragraphs?.map((paragraph) => (
                <p
                  key={paragraph}
                  className="mt-3 text-lg leading-relaxed text-[#1a1a1a] md:text-xl"
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
      )}
      {slug === "doi-tra" && (
        <div className="mt-8 space-y-8">
          {RETURN_SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="text-2xl font-bold tracking-tight text-[#1a1a1a] md:text-3xl">
                {section.title}
              </h2>
              {section.noticeBefore && (
                <p className="mt-3 text-lg font-bold leading-relaxed text-red-600 md:text-xl">
                  {section.noticeBefore}
                </p>
              )}
              {section.noticeDetail && (
                <p className="mt-2 text-lg leading-relaxed text-[#1a1a1a] md:text-xl">
                  {section.noticeDetail}
                </p>
              )}
              {section.noticeAfter && (
                <p className="mt-3 text-lg font-bold italic leading-relaxed text-red-600 md:text-xl">
                  *{section.noticeAfter}*
                </p>
              )}
              {section.items && (
                <ul className="mt-3 list-disc space-y-2 pl-5 text-lg leading-relaxed text-[#1a1a1a] md:text-xl">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {section.noticeEnd && (
                <p className="mt-3 text-lg font-bold italic leading-relaxed text-red-600 md:text-xl">
                  *{section.noticeEnd}*
                </p>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
