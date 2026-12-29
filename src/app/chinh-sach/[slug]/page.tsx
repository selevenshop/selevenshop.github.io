import { notFound } from "next/navigation";
import Link from "next/link";

const POLICY_PAGES: Record<string, { title: string; description?: string }> = {
  "bao-hanh": {
    title: "Chính Sách Bảo Hành",
  },
  "doi-tra": {
    title: "Chính Sách Đổi Trả",
  },
  "van-chuyen": {
    title: "Chính Sách Vận Chuyển",
  },
  "thanh-toan": {
    title: "Chính Sách Thanh Toán",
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
  footnote?: string;
}

const WARRANTY_SECTIONS: PolicySection[] = [
  {
    title: "Thời Hạn Bảo Hành",
    items: [
      "Bảo hành 3 tháng đối với các sản phẩm chuột.",
      "Bảo hành 1 tháng đối với các sản phẩm bàn phím, tai nghe, loa, webcam và phụ kiện.",
      "Một số phụ kiện đặc biệt và hàng thanh lý sẽ không áp dụng bảo hành.",
    ],
    footnote: "Đối với sản phẩm có bảo hành hãng, thời hạn bảo hành còn lại sẽ được ghi rõ theo tháng/năm khi khách hàng chọn mua sản phẩm.",
  },
  {
    title: "Điều Kiện Bảo Hành",
    items: [
      "Tem bảo hành còn nguyên vẹn.",
      "Ốc vít của sản phẩm không có dấu hiệu bị cạy mở.",
      "Sản phẩm không bị vào nước, chất liệu có nước, bám bụi bẩn, keo, ...",
      "Sản phẩm không bị vỡ nát do tác động vật lý.",
      "Sản phẩm không có dấu hiệu bị chập cháy, ám khói do vật liệu nổ, chảy nhựa.",
      "Sản phẩm sử dụng sai quy cách về sạc pin, thao tác dẫn đến hư hỏng vô ý.",
      "Sản phẩm còn đủ linh kiện và phụ kiện khi shop bán ra, không bị tráo hàng, tráo linh kiện và thay đổi cấu trúc linh kiện, phụ kiện (trừ các trường hợp thay feet, dán grip tape, mất hộp, thiếu phụ kiện phụ).",
    ],
    footnote: "Riêng trường hợp thiếu phụ kiện phụ trước khi bảo hành, vui lòng chụp lại và báo trước với shop. Shop sẽ không chịu trách nhiệm khi phụ kiện gửi về không đủ.",
  },
  {
    title: "Chi Phí Vận Chuyển",
    items: [
      "Trong vòng 2 ngày (từ ngày nhận hàng) : shop chịu phí ship 2 chiều.",
      "Từ ngày thứ 3 đến ngày thứ 7 (tròn 1 tuần từ ngày nhận hàng) : khách chịu phí ship gửi về, shop chịu phí ship gửi lại.",
      "Sau 1 tuần : khách chịu 2 đầu phí ship gửi về và chiều shop gửi lại.",
    ],
    footnote: "Khách lưu ý không thu COD bất kì chi phí nào khi gửi bảo hành về shop. Shop sẽ không nhận bất kì sản phẩm nào có thu COD từ phía khách. Chi phí phát sinh vận chuyển nếu nằm trong trường hợp hỗ trợ phí ship nêu trên và đáp ứng các mục trong toàn bộ Chính Sách Đổi Trả, khách vui lòng báo trước cho shop để xác nhận khi gửi hàng.",
  },
  {
    title: "Hậu Mãi",
    paragraphs: [
      "Sau khi hết thời hạn bảo hành, shop nhận sửa chữa các lỗi cơ bản của sản phẩm về switch, lăn, các nút, ...",
    ],
    footnote: "Trường hợp sản phẩm không thể sửa chữa hoặc vượt quá khả năng sửa chữa của shop, shop có thể hỗ trợ giới thiệu một vài cửa hàng có khả năng xử lý và sửa chữa lỗi cho khách. Khách có thể tự tham khảo chi phí tại đó và đưa ra phương án sửa chữa và thỏa thuận phù hợp. Mọi vấn đề sau đó shop sẽ không tiếp nhận và không chịu trách nhiệm liên đới.",
  },
];

const SHIPPING_SECTIONS: PolicySection[] = [
  {
    title: "Thời Gian Vận Chuyển",
    items: [
      "Shop gửi hàng trong ngày nếu đơn phát sinh và được chốt từ thứ 2 đến thứ 7 trước 12 giờ trưa. Sau 12 giờ trưa, đơn sẽ được gửi vào ngày hôm sau hoặc ngày làm việc tiếp theo.",
      "Thời gian nhận hàng từ 1 - 3 ngày tùy khu vực và thời điểm vận chuyển. Vào dịp lễ hoặc các dịp đặc biệt, thời gian có thể lâu hơn một chút.",
      "Khách vui lòng liên hệ shop hỗ trợ nếu sau quá 5 ngày chưa nhận được hàng.",
      "Trường hợp giao hàng hỏa tốc với Grab, Be, Ahamove, Xanh SM trong ngày nhưng chưa nhận được hàng, vui lòng liên hệ ngay với shop.",
    ],
  },
  {
    title: "Phương Thức Vận Chuyển",
    items: [
      "Shop sẽ gửi hàng qua đơn vị vận chuyển SPX hoặc Viettel tùy khu vực.",
      "Giao hàng hỏa tốc hỗ trợ Grab, Be, Xanh SM, Ahamove.",
    ],
  },
  {
    title: "Chi Phí Vận Chuyển",
    items: [
      "Phí ship và thời gian nhận hàng dự kiến sẽ được shop báo trước với khách hoặc ước tính trên đơn hàng tùy theo khu vực và thời điểm.",
      "Giao hàng hỏa tốc chỉ áp dụng cho đơn hàng thuộc địa phận TP.HCM nếu có sẵn hàng tại khu vực này.",
    ],
  },
];

const PAYMENT_SECTIONS: PolicySection[] = [
  {
    title: "Quy Định Thanh Toán",
    items: [
      "Phương thức thanh toán chuyển khoản cần chuyển đủ tiền hàng và phí ship.",
      "Phương thức thanh toán COD cần cọc trước phí ship.",
      "Phương thức thanh toán chuyển khoản một phần chỉ áp dụng khi khách liên hệ và thỏa thuận trước với shop.",
    ],
    footnote: "Đối với đơn hàng phát sinh COD khách bắt buộc phải cọc phí ship.",
  },
  {
    title: "Phương Thức Thanh Toán",
    items: [
      "Shop nhận thanh toán tiền mặt khi nhận hàng, tiền mặt tại shop, chuyển khoản hoặc chuyển khoản một phần qua ngân hàng và ví điện tử.",
    ],
    footnote: "Không chấp nhận thanh toán bằng cấn trừ sản phẩm khác từ shop, đơn trả hàng hoặc phần chênh lệch khi đổi trả sản phẩm sẽ được shop thanh toán bằng hình thức chuyển khoản hoặc tiền mặt tại shop, nếu tại thời điểm đó shop có đủ tiền mặt.",
  },
];

const RETURN_SECTIONS: PolicySection[] = [
  {
    title: "Thời Hạn Đổi Trả",
    items: [
      "Trong vòng 1 ngày sau khi đơn hàng giao thành công. Sau thời gian trên không đổi trả vì bất kì lý do nào, sản phẩm sẽ được áp dụng Chính Sách Bảo Hành nếu phát sinh lỗi.",
    ],
  },
  {
    title: "Quy Định Đổi Trả",
    items: [
      "Đổi sản phẩm khác (nếu có sẵn tại chi nhánh shop đã mua) hoặc hoàn 100% tiền hàng đã thanh toán.",
      "Chỉ có thể đổi sang sản phẩm giá cao hơn hoặc bằng giá tương đương, đổi sang sản phẩm giá thấp hơn sẽ bị khấu hao phần trăm tùy vào giá trị sản phẩm.",
      "Chỉ có thể đổi sang sản phẩm nếu shop đang còn hàng sản phẩm đó. Nếu sản phẩm hết hàng và khách không nằm trong các trường hợp bị từ chối trong các mục ở Điều Kiện Đổi Trả bên dưới, shop sẽ hoàn tiền 100% tiền sản phẩm.",
    ],
    footnote: "Một số sản phẩm không cùng chi nhánh sẽ không thể hỗ trợ đổi, khách vui lòng liên hệ trước với shop để tư vấn các sản phẩm có thể đổi trả. Tiền hàng sản phẩm nếu được hoàn khi đổi trả chưa bao gồm phí ship 2 chiều.",
  },
  {
    title: "Điều Kiện Đổi Trả",
    noticeBefore:
      "CỰC KÌ QUAN TRỌNG, BẮT BUỘC PHẢI CÓ VIDEO KHI MỞ GÓI HÀNG.",
    noticeDetail:
      "Video quay các góc gói hàng chưa bị tháo mở hoặc có dấu hiệu tháo mở khi nhận từ shipper, có mặt shipper tại đó khi nhận hàng, quay từ trong ra ngoài gói hàng và cận cảnh lỗi ngoại hình sản phẩm từ khi mở gói đến khi bắt đầu sử dụng hoặc bắt đầu kiểm tra.",
    items: [
      "Sản phẩm bị hư hỏng ngay lần đầu tiên hoặc trong ngày khi sử dụng.",
      "Sản phẩm không thuộc nhóm sản phẩm hàng thanh lý.",
      "Sản phẩm bị nứt, vỡ khi vừa nhận hàng và khui hàng.",
      "Sản phẩm có dấu hiệu bị cạy mở, bị tráo hàng, tráo phụ kiện từ khâu vận chuyển.",
      "Sản phẩm có dính nước, chất liệu có nước, bụi bẩn, keo, ... khi khui hàng.",
    ],
    footnote:
      "Không đáp ứng điều kiện video mở gói hàng thì sản phẩm sẽ được đưa về diện bảo hành nếu phát sinh lỗi, không áp dụng đổi trả. Khách hàng vui lòng liên hệ shop khi gặp các trường hợp trên để trao đổi về trách nhiệm và giải quyết các vấn đề liên quan đến vận chuyển và sử dụng sản phẩm.",
  },
  {
    title: "Chi Phí Vận Chuyển",
    items: [
      "Shop chịu 2 đầu phí ship nếu đạt thỏa thuận đổi sản phẩm khác do sản phẩm hư hỏng đáp ứng đầy đủ các mục ở Quy Định và Điều Kiện Đổi Trả phía trên.",
      "Shop chịu 1 đầu phí ship gửi lại nếu đạt thỏa thuận hoàn trả sản phẩm và khách nhận lại 100% tiền.",
    ],
    paragraphs: [
      "Tiền sản phẩm sẽ được chuyển khoản đến khách sau khi shop nhận và kiểm tra tình trạng sản phẩm được hoàn trả trong vòng 1 - 2 ngày làm việc.",
    ],
    footnote: "Khách lưu ý không thu COD bất kì chi phí nào khi gửi bảo hành về shop. Shop sẽ không nhận bất kì sản phẩm nào có thu COD từ phía khách. Chi phí phát sinh vận chuyển nếu nằm trong trường hợp hỗ trợ phí ship nêu trên và đáp ứng các mục trong toàn bộ Chính Sách Đổi Trả, khách vui lòng báo trước cho shop để xác nhận khi gửi hàng.",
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
    <div className="mx-auto max-w-2xl scroll-mt-24 px-4 pt-10 pb-16 md:px-8 md:pt-14 md:pb-20">
      <h1 className="text-center text-2xl font-bold tracking-tight text-[#163832]">
        {policy.title}
      </h1>
      <hr className="mt-4 border-0 border-t border-dashed border-[#d5dfdc]" />
      {policy.description && (
        <p className="mt-2.5 text-sm leading-relaxed text-[#526b66] md:text-base">
          {policy.description}
        </p>
      )}
      {(slug === "bao-hanh" || slug === "doi-tra" || slug === "van-chuyen" || slug === "thanh-toan") && (
        <div className="mt-8 space-y-7">
          {(slug === "bao-hanh" ? WARRANTY_SECTIONS : slug === "doi-tra" ? RETURN_SECTIONS : slug === "van-chuyen" ? SHIPPING_SECTIONS : PAYMENT_SECTIONS).map((section) => (
            <section key={section.title}>
              <h2 className="text-base font-bold tracking-tight text-[#163832] md:text-lg">
                {section.title}
              </h2>
              {(section.noticeBefore || section.noticeDetail) && (
                <div className="mt-2.5 rounded-2xl border border-dashed border-red-700 bg-red-50/70 p-3 md:p-4">
                  {section.noticeBefore && (
                    <p className="text-sm font-bold leading-relaxed text-red-700 md:text-base">
                      {section.noticeBefore}
                    </p>
                  )}
                  {section.noticeDetail && (
                    <p className="mt-2 text-sm leading-relaxed text-[#1a1a1a] md:text-base">
                      {section.noticeDetail}
                    </p>
                  )}
                </div>
              )}
              {section.noticeAfter && (
                <p className="mt-2.5 text-xs italic leading-relaxed text-[#526b66] md:text-sm">
                  *{section.noticeAfter}
                </p>
              )}
              {section.items && (
                <ul className="mt-2.5 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#1a1a1a] md:text-base">
                  {section.items.map((item) => (
                    <li key={item}>
                      {item.includes("Chính Sách Bảo Hành") ? (
                        <>
                          {item.split("Chính Sách Bảo Hành")[0]}
                          <Link href="/chinh-sach/bao-hanh" className="underline">
                            Chính Sách Bảo Hành
                          </Link>
                          {item.split("Chính Sách Bảo Hành")[1]}
                        </>
                      ) : item}
                    </li>
                  ))}
                </ul>
              )}
              {section.paragraphs?.map((paragraph) => (
                <p
                  key={paragraph}
                  className="mt-2.5 text-sm leading-relaxed text-[#1a1a1a] md:text-base"
                >
                  {paragraph}
                </p>
              ))}
              {section.footnote && (
                <p className="mt-2.5 text-xs italic leading-relaxed text-[#526b66] md:text-sm">
                  *{section.title === "Chi Phí Vận Chuyển" ? (
                    <>
                      {section.footnote.split("Chính Sách Đổi Trả")[0]}
                      <Link href="/chinh-sach/doi-tra" className="underline">
                        Chính Sách Đổi Trả
                      </Link>
                      {section.footnote.split("Chính Sách Đổi Trả")[1]}
                    </>
                  ) : section.footnote}
                </p>
              )}
              {section.noticeEnd && (
                <p className="mt-2.5 text-xs italic leading-relaxed text-[#526b66] md:text-sm">
                  *{section.noticeEnd}
                </p>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
