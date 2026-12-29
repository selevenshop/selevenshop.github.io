import { notFound } from "next/navigation";
import { FeedbackForm } from "@/components/FeedbackForm";
import { FaqAccordion } from "./FaqAccordion";

const FAQS = [
  {
    question: "Seleven Shop là một shop mới thành lập?",
    answer: "Seleven Shop không phải là shop mới thành lập. Seleven Shop có tiền thân là TVGear Shop và đã chuyển đổi thương hiệu. Mọi chính sách bảo hành và hậu mãi trước đó đều được giữ nguyên với khách hàng cũ. Từ ngày 1/1/2027, TVGear Shop chính thức đổi tên thành Seleven Shop.",
  },
  {
    question: "Shop có giao hàng toàn quốc không?",
    answer: "Seleven Shop có giao hàng toàn quốc. Tùy vào sản phẩm có sẵn ở chi nhánh, thời gian giao hàng sẽ từ 1 - 3 ngày hoặc trong ngày nếu có sẵn để giao hỏa tốc. Giao hỏa tốc chỉ áp dụng khu vực TP.HCM.",
    link: "/chinh-sach/van-chuyen",
    linkLabel: "Chính Sách Vận Chuyển",
    linkPrefix: "Xem thêm :",
  },
  {
    question: "Sản phẩm có bảo hành không?",
    answer: "Sản phẩm chuột được bảo hành 3 tháng, bàn phím, tai nghe, loa, webcam và phụ kiện 1 tháng. Một số phụ kiện đặc biệt và hàng thanh lý không áp dụng bảo hành. Sản phẩm đủ điều kiện đổi trả có thể được đổi hoặc hoàn tiền trong vòng 1 ngày sau khi giao hàng thành công.",
    link: "/chinh-sach/bao-hanh",
    linkLabel: "Chính Sách Bảo Hành",
    linkPrefix: "Xem thêm :",
    secondLink: "/chinh-sach/doi-tra",
    secondLinkLabel: "Chính Sách Đổi Trả",
  },
];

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

const REPAIR_SECTIONS = [
  {
    title: "Quy Định Sửa Chữa",
    items: [
      "Vì lý do công việc, shop không nhận sửa chữa các sản phẩm không do shop bán ra.",
      "Các sản phẩm có thể bị từ chối nếu tình trạng hư hỏng quá nặng và không thể khắc phục hoặc không có linh kiện để khắc phục tại thời điểm đó.",
      "Nếu khách báo sai tình trạng và lỗi sản phẩm, khi tiếp nhận shop sẽ không chịu bất kì trách nhiệm nào liên đới đến các lỗi khác phát sinh trong quá trình sửa chữa. Khách nên trao đổi trước với shop về tình trạng cụ thể và các lỗi liên quan trước khi gửi về sửa chữa.",
      "Sửa chữa sẽ có chi phí, shop sẽ báo trước chi phí khi nghiệm thu tình trạng sản phẩm để khách tham khảo trước khi quyết định. Trong lúc sửa chữa nếu có chi phí phát sinh shop cũng sẽ báo trước để khách quyết định.",
    ],
  },
  {
    title: "Sản Phẩm Hỗ Trợ",
    items: [
      "Hiện tại shop hỗ trợ sửa chữa duy nhất các sản phẩm chuột đã bán ra, hỗ trợ sau bảo hành với các lỗi: double click, liệt click, click lúc ăn lúc không, cuộn lăn bị lỗi, gãy trục lăn, đứt dây ngầm, chân feet mòn.",
      "Sản phẩm bàn phím chỉ hỗ trợ thay thế switch nếu có thể trong khả năng.",
      "Các sản phẩm khác không hỗ trợ hoặc chỉ hướng dẫn khắc phục tình trạng nếu có thể.",
    ],
  },
  {
    title: "Chi Phí Vận Chuyển",
    items: [
      "Khách sẽ chịu 2 đầu chi phí vận chuyển, shop có quyền từ chối bất kì sản phẩm nào gửi về với mục đích sửa chữa mà không thanh toán trước phí ship và phí COD.",
      "Chi phí sửa chữa hoặc phát sinh khi sửa chữa sẽ được thu khi gửi sản phẩm về thông qua hình thức COD nếu khách không thanh toán bằng chuyển khoản. Chi phí này chưa bao gồm phí ship.",
    ],
  },
  {
    title: "Bảo Hành Sau Sửa Chữa",
    items: [
      "Bảo hành 1 tháng các lỗi sau khi đã hỗ trợ.",
      "Không bảo hành các lỗi phát sinh khác không liên quan đến việc sửa chữa trước đó.",
      "Không bảo hành các lỗi phát sinh khác nếu sản phẩm được đem đến một bên khác sửa chữa.",
    ],
  },
];

export default async function SupportPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supportPage = SUPPORT_PAGES[slug];
  if (!supportPage) notFound();

  return (
    <div className="mx-auto max-w-2xl scroll-mt-24 px-4 pt-10 pb-16 md:px-8 md:pt-14 md:pb-20">
      <h1 className="text-center text-2xl font-bold tracking-tight text-[#163832]">
        {supportPage.title}
      </h1>
      <hr className="mt-4 border-0 border-t border-dashed border-[#d5dfdc]" />
      {slug === "gop-y" ? <FeedbackForm /> : slug === "hoi-dap" ? (
        <FaqAccordion faqs={FAQS} />
      ) : slug === "sua-chua" ? (
        <div className="mt-8 space-y-7">
          {REPAIR_SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="text-base font-bold tracking-tight text-[#163832] md:text-lg">
                {section.title}
              </h2>
              <ul className="mt-2.5 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#1a1a1a] md:text-base">
                {section.items.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <p className="mt-2.5 text-sm leading-relaxed text-[#526b66] md:text-base">
          {supportPage.description}
        </p>
      )}
    </div>
  );
}
