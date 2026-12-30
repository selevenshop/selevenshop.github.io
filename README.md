# Seleven

Xem [hướng dẫn GitHub Pages và Apps Script](SECURITY.md) để triển khai. Dùng `npm run build:pages` cho website tĩnh.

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

## Sản phẩm và đơn hàng trong Google Sheets

Website hiển thị sản phẩm từ tab Product. Khách chọn Liên Hệ Mua để sao chép thông tin và gửi qua Facebook. Website không tạo đơn hàng cho khách.

Triển khai Apps Script từ `npm run build:gas` theo hướng dẫn trong SECURITY.md. Cấu hình `GOOGLE_SHEET_WEBHOOK_URL` và `GOOGLE_SHEET_WEBHOOK_SECRET` trên máy chủ. Admin tạo, sửa và xóa đơn tại `/shop/don-hang`; thông tin khách hàng được lưu trong tab Order.

## Tra cứu đơn hàng

`/order` chuyển tới `/search/phone`. Khách nhập số điện thoại để xem danh sách mã đơn, sau đó chọn mã để mở chi tiết. Mã đơn được sinh ngẫu nhiên trên máy chủ khi admin lưu đơn mới.

## Quản lý đơn hàng

- `/phone` chuyển hướng tới `/search/phone`.
- `/shop/don-hang` đọc dữ liệu Order mới nhất, có tìm kiếm và mở chi tiết. Đăng nhập ở /auth bằng mã Google Authenticator 6 số. Phiên Next.js dùng cookie HttpOnly hết hạn sau 8 giờ.
- Endpoint Apps Script `listShopOrders` chỉ trả dữ liệu sau khi kiểm tra secret; không thay đổi dữ liệu Order.

- Xem SECURITY.md để thiết lập Google Authenticator.
