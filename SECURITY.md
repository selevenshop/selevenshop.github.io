# Seleven trên GitHub Pages

## Triển khai lần đầu

1. Tạo repository và dùng nhánh main. Chọn Settings → Pages → Build and deployment → Source → GitHub Actions.
2. Trong Settings → Secrets and variables → Actions → Variables, tạo biến PAGES_API. Giá trị là URL web app Google Apps Script kết thúc bằng /exec, cùng giá trị với GOOGLE_SHEET_WEBHOOK_URL trong .env.local. URL này sẽ hiển thị trong trình duyệt. Không nhập khóa webhook vào biến này.
3. Chạy npm ci bằng Node 24 và npm run check:security. Sau khi stage, chạy npm run check:secrets từ thư mục gốc có .env.local. Kiểm tra danh sách file Git trước khi push. Công cụ kiểm tra các giá trị trong .env.local và tên file ở index, không quét lịch sử hoặc mọi dạng khóa.
4. Push lên main hoặc chọn Run workflow tại Actions → Seleven Pages. Workflow lấy đường dẫn từ GitHub, build và chỉ tải thư mục out lên Pages. Không commit .env.local, build, out hoặc .next. Không đưa bất kỳ bí mật nào vào frontend.
5. Để kiểm tra bản tĩnh ở máy cá nhân, chạy npm run build:pages rồi phục vụ thư mục out bằng máy chủ HTTP. PAGES_BASE có thể đặt thành /Seleven nếu máy chủ ánh xạ thư mục này tới /Seleven/. Trang tĩnh dùng React và các thành phần của dự án, không cần chạy Next.js trên GitHub. Các đường dẫn động dùng 404.html khi truy cập trực tiếp, nên máy chủ có thể trả HTTP 404 dù ứng dụng hiển thị bình thường.

## Xác thực

Trên /auth, nhập 5 số của ảnh và bấm Gửi mã đăng nhập. Nhập OTP 6 số từ Gmail trên cùng tab. Ảnh có hạn 3 phút và chỉ thử được một lần. Ảnh do Apps Script tạo, chưa tích hợp Turnstile. CAPTCHA này chỉ cản được một phần bot. Giới hạn chung là 60 giây giữa hai mail, 5 mail mỗi giờ và 20 mail mỗi ngày. OTP có hiệu lực tối đa 5 phút với 5 lần thử. Gửi lại trên cùng tab vô hiệu hóa mã trước đó.

Pages lưu mã phiên trong sessionStorage của tab thay vì cookie HttpOnly. Phiên được kiểm tra tại Apps Script và hết hạn sau tối đa 8 giờ. Đăng xuất để thu hồi ngay. Không đặt trang hoặc script không tin cậy trên cùng tên miền GitHub Pages vì các dự án dưới cùng tên miền chia sẻ origin. Dùng tên miền tách biệt cho quản trị nếu có nhiều dự án. Hạn chế cấp quyền sửa repo và workflow. Không đưa mã OTP, mã phiên hoặc dữ liệu khách vào log.

Khách nhập đúng số điện thoại để nhận danh sách mã đơn trên mọi thiết bị; nhập mã đơn để xem sản phẩm và thanh toán, không cần OTP. Kết quả công khai không trả tên, số điện thoại, địa chỉ, ghi chú hoặc token hóa đơn. Quyền riêng tư của phiếu checkout đầy đủ vẫn được giữ bằng token. Mỗi bản Next.js và Pages dùng cơ chế cấp quyền hóa đơn riêng. Dữ liệu danh mục công khai và URL API có thể đọc được. Để Google Sheet ở chế độ Restricted và kiểm tra các bản triển khai cũ độc lập.

## Google Apps Script

Bản 13 của SELEVEN_API có hàm doPost quản lý script lock, gọi SelevenPages.dispatch cho pagesAction, chuyển yêu cầu ghi đã kiểm tra qua handleShopRequest_ và đọc CSV qua catalogCsv_. Giữ nguyên ORDER_WEBHOOK_SECRET và SHOP_ADMIN_EMAIL trong Script Properties. Đừng thay toàn bộ dự án Google bằng một tệp helper trong scripts.

Khi sửa scripts/pages/backend.js, chạy npm run check:security. Kiểm tra phần build/SelevenPages.txt rồi thay khối var SelevenPages ở cuối Mã.gs bằng khối mới. Giữ nguyên các hàm trước khối này. Lưu và cập nhật phiên bản từ Manage deployments để giữ URL. Push GitHub chỉ cập nhật giao diện, không tự triển khai Apps Script.

## Máy phát triển Next.js

npm run dev và npm run build vẫn chạy phiên bản Next.js có API riêng. .env.local cần GOOGLE_SHEET_WEBHOOK_URL, GOOGLE_SHEET_WEBHOOK_SECRET, SHOP_SESSION_SECRET và ORDER_ACCESS_SECRET. Hai khóa sau có thể tạo bằng node scripts/setup-secrets.mjs. Không cần SHOP_DEVICE_KEY. Không dùng máy chủ phát triển làm website công khai.
