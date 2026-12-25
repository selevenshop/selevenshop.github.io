# Seleven

Xem [hướng dẫn GitHub Pages, Apps Script và CAPTCHA](SECURITY.md) để triển khai. Dùng `npm run build:pages` cho website tĩnh.

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Nhận đơn hàng trong Google Sheets

1. Dùng file Seleven gốc với quyền truy cập Hạn chế cho nhân viên xử lý đơn. Website đọc riêng tab Product từ doGet của cùng Apps Script, không đọc CSV trực tiếp của spreadsheet; Order không có endpoint đọc công khai.
2. Trong Google Apps Script, thêm mã từ `scripts/google-sheets-orders.gs`. Nếu dự án đã có hàm `doPost`, tích hợp nhánh nhận đơn vào hàm đó để giữ các webhook hiện có.
3. Trong Script Properties, đặt `ORDER_SPREADSHEET_ID` bằng ID spreadsheet nhận đơn và `ORDER_WEBHOOK_SECRET` bằng một secret riêng.
4. Chạy `setupOrderSheet` để tạo tab Order. Script đặt Order ngay trước Product nếu hai tab cùng file.
5. Triển khai phiên bản Web App chạy dưới tài khoản có quyền chỉnh spreadsheet và cho phép máy chủ checkout gọi endpoint. Điền URL triển khai vào `GOOGLE_SHEET_WEBHOOK_URL` và cùng secret vào `GOOGLE_SHEET_WEBHOOK_SECRET` ở môi trường máy chủ.
6. Checkout chỉ báo thành công sau khi webhook xác nhận ghi dòng đơn hàng cùng ID.

Mỗi đơn là một dòng. Phí ship và tổng thanh toán xuất hiện một lần sau danh sách sản phẩm. Thông tin khách hàng gồm tên, số điện thoại và địa chỉ ghép theo thứ tự địa chỉ, phường/xã, tỉnh/thành phố.

## Tra cứu đơn hàng

- `/order` chuyển hướng tới `/search/order`. Tra cứu mã ở `/search/order=MÃ`, tra cứu số điện thoại tại `/search/phone=SĐT`. Danh sách SĐT chỉ trả về mã đơn, không yêu cầu OTP hoặc mã đã biết. Khi chưa có quyền truy cập từ checkout, tra cứu chi tiết ẩn dữ liệu cá nhân (tên, SĐT, email, địa chỉ, ghi chú) và không cấp token. Sau checkout, URL là `/checkout=MÃ`; giữ giao diện xác nhận. Đường dẫn cũ `/order/[orderId]` chuyển đến trang search mới. Nút copy chỉ sao chép mã đơn.
- Apps Script SELEVEN_API phiên bản 11 lưu bản chụp đơn trong ghi chú của năm ô Order hiện có; không thêm cột và không mở quyền công khai. Các đơn cũ được đọc lại từ năm cột, ảnh lấy từ Product khi tìm thấy. Xem phần tích hợp trong `scripts/google-sheets-order-receipt.gs`.
- API tra cứu không công khai dữ liệu bằng mã đơn riêng lẻ, kiểm tra mã truy cập server hoặc SĐT; chỉ mã truy cập server cấp quyền xem thông tin cá nhân và không cache phản hồi riêng tư.

## Quản lý đơn hàng

- `/phone` chuyển hướng tới `/search/phone`.
- `/shop/don-hang` đọc dữ liệu Order mới nhất, có tìm kiếm và mở chi tiết. Đăng nhập một lần ở /auth bằng mã Gmail 6 số, hết hạn sau 5 phút; cookie HttpOnly hết hạn sau 8 giờ. Không sử dụng mã PIN theo giờ phía trình duyệt.
- Endpoint Apps Script `listShopOrders` chỉ trả dữ liệu sau khi kiểm tra secret; không thay đổi dữ liệu Order.

- Mã xác thực và thông báo đơn hàng gửi qua MailApp đến hộp thư quản lý đã chọn; hạn mức tài khoản Gmail cá nhân 100 người nhận/ngày. Đơn vẫn ghi thành công ngay cả khi gửi thông báo lỗi.
