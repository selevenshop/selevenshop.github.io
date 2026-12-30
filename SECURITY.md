# Seleven trên GitHub Pages

## Triển khai lần đầu

1. Tạo repository và dùng nhánh main. Chọn Settings → Pages → Build and deployment → Source → GitHub Actions.
2. Trong Settings → Secrets and variables → Actions → Variables, tạo biến PAGES_API. Giá trị là URL web app Google Apps Script kết thúc bằng /exec, cùng giá trị với GOOGLE_SHEET_WEBHOOK_URL trong .env.local. URL này sẽ hiển thị trong trình duyệt. Không nhập khóa webhook vào biến này.
3. Chạy npm ci bằng Node 24 và npm run check:security. Sau khi stage, chạy npm run check:secrets từ thư mục gốc có .env.local. Kiểm tra danh sách file Git trước khi push. Công cụ kiểm tra các giá trị trong .env.local và tên file ở index, không quét lịch sử hoặc mọi dạng khóa.
4. Push lên main hoặc chọn Run workflow tại Actions → Seleven Pages. Workflow lấy đường dẫn từ GitHub, build và chỉ tải thư mục out lên Pages. Không commit .env.local, build, out hoặc .next. Không đưa bất kỳ bí mật nào vào frontend.
5. Để kiểm tra bản tĩnh ở máy cá nhân, chạy npm run build:pages rồi phục vụ thư mục out bằng máy chủ HTTP. PAGES_BASE có thể đặt thành /Seleven nếu máy chủ ánh xạ thư mục này tới /Seleven/. Trang tĩnh dùng React và các thành phần của dự án, không cần chạy Next.js trên GitHub. Các đường dẫn động dùng 404.html khi truy cập trực tiếp, nên máy chủ có thể trả HTTP 404 dù ứng dụng hiển thị bình thường.

## Xác thực

Trên /auth, nhập mã 6 số từ Google Authenticator. Mã đổi mỗi 30 giây. Apps Script kiểm tra mã trong cửa sổ thời gian ngắn, giới hạn số lần thử và chặn dùng lại mã.

Pages lưu mã phiên trong sessionStorage của tab thay vì cookie HttpOnly. Phiên được kiểm tra tại Apps Script và hết hạn sau tối đa 8 giờ. Đăng xuất để thu hồi ngay. Không đặt trang hoặc script không tin cậy trên cùng tên miền GitHub Pages vì các dự án dưới cùng tên miền chia sẻ origin. Dùng tên miền tách biệt cho quản trị nếu có nhiều dự án. Hạn chế cấp quyền sửa repo và workflow. Không đưa mã xác thực, mã phiên hoặc dữ liệu khách vào log.

Khách nhập số điện thoại để nhận danh sách mã đơn và mở đầy đủ chi tiết. Quyền mở chi tiết hết hạn sau 15 phút. Biết số điện thoại là đủ để xem thông tin cá nhân của đơn tương ứng, kể cả địa chỉ và ghi chú. Cân nhắc rủi ro này trước khi công khai website. Dữ liệu danh mục công khai và URL API có thể đọc được. Để Google Sheet ở chế độ Restricted và kiểm tra các bản triển khai cũ độc lập.

## Google Apps Script

Mã chạy trên Google gồm các hàm trong `scripts/google-sheets-order-receipt.gs`, `scripts/shop-webapp.gs` và khối JavaScript được tạo từ `scripts/pages/backend.js`. Đặt ID bảng tính trong biến môi trường `SELEVEN_SHEET_ID` hoặc tệp riêng `build/SpreadsheetId.txt`, rồi chạy `npm run check:security`. Dùng toàn bộ `build/SELEVENSHOP_API.txt` vừa tạo để cập nhật Mã.gs. Kiểm tra ID bảng tính trước khi lưu. Tệp WebApp.template.txt chỉ dùng kiểm thử.

Giữ `ORDER_WEBHOOK_SECRET` trong Script Properties. Thiết lập `SHOP_TOTP_SECRET` bằng khóa từ Google Authenticator. Tạo khóa và QR trên máy bằng `node scripts/setup-totp.mjs your@email.com`. Quét `.totp-setup.svg` và nhập nội dung `.totp-setup-key.local` vào Script Properties với tên `SHOP_TOTP_SECRET`. Giữ các tệp này riêng tư và xóa sau khi thiết lập thành công. Cập nhật phiên bản qua Quản lý tùy chọn triển khai để giữ URL. GitHub Actions chỉ cập nhật giao diện. Nếu thay URL, đồng bộ biến Actions `PAGES_API` và `GOOGLE_SHEET_WEBHOOK_URL` trong .env.local, chạy lại workflow và kiểm tra trang công khai trước khi ngừng deployment cũ.

## Máy phát triển Next.js

npm run dev và npm run build vẫn chạy phiên bản Next.js có API riêng. .env.local cần GOOGLE_SHEET_WEBHOOK_URL, GOOGLE_SHEET_WEBHOOK_SECRET, SHOP_SESSION_SECRET. Khóa SHOP_SESSION_SECRET có thể tạo bằng node scripts/setup-secrets.mjs. Không cần SHOP_DEVICE_KEY. Không dùng máy chủ phát triển làm website công khai.
