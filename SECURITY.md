# Seleven trên GitHub Pages

## Triển khai lần đầu

1. Tạo repository và dùng nhánh main. Chọn Settings → Pages → Build and deployment → Source → GitHub Actions.
2. Trong Settings → Secrets and variables → Actions → Variables, tạo biến PAGES_API. Giá trị là URL web app Google Apps Script kết thúc bằng /exec, cùng giá trị với GOOGLE_SHEET_WEBHOOK_URL trong .env.local. URL này sẽ hiển thị trong trình duyệt. Không nhập khóa webhook vào biến này.
3. Chạy npm ci bằng Node 24 và npm run check:security. Sau khi stage, chạy npm run check:secrets từ thư mục gốc có .env.local. Kiểm tra danh sách file Git trước khi push. Công cụ kiểm tra các giá trị trong .env.local và tên file ở index, không quét lịch sử hoặc mọi dạng khóa.
4. Push lên main hoặc chọn Run workflow tại Actions → Seleven Pages. Workflow lấy đường dẫn từ GitHub, build và chỉ tải thư mục out lên Pages. Không commit .env.local, build, out hoặc .next. Không đưa bất kỳ bí mật nào vào frontend.
5. Để kiểm tra bản tĩnh ở máy cá nhân, chạy npm run build:pages rồi phục vụ thư mục out bằng máy chủ HTTP. PAGES_BASE có thể đặt thành /Seleven nếu máy chủ ánh xạ thư mục này tới /Seleven/. Trang tĩnh dùng React và các thành phần của dự án, không cần chạy Next.js trên GitHub. Các đường dẫn động dùng 404.html khi truy cập trực tiếp, nên máy chủ có thể trả HTTP 404 dù ứng dụng hiển thị bình thường.

## Xác thực

Trên /auth, bấm Gửi mã đăng nhập. Từ lần thứ 6 trong ngày (giờ Việt Nam), nhập thêm 5 số trong ảnh. Bộ đếm dùng chung cho email quản trị và chỉ tính lần gửi thành công. Nhập OTP 6 số từ Gmail trên cùng tab. Ảnh có hạn 3 phút và chỉ thử được một lần. Ảnh do Apps Script tạo, chưa tích hợp Turnstile. CAPTCHA này chỉ cản được một phần bot. Giới hạn chung là 60 giây giữa hai mail, 5 mail mỗi giờ và 20 mail trong 24 giờ. OTP có hiệu lực tối đa 5 phút với 5 lần thử. Gửi lại trên cùng tab vô hiệu hóa mã trước đó.

Pages lưu mã phiên trong sessionStorage của tab thay vì cookie HttpOnly. Phiên được kiểm tra tại Apps Script và hết hạn sau tối đa 8 giờ. Đăng xuất để thu hồi ngay. Không đặt trang hoặc script không tin cậy trên cùng tên miền GitHub Pages vì các dự án dưới cùng tên miền chia sẻ origin. Dùng tên miền tách biệt cho quản trị nếu có nhiều dự án. Hạn chế cấp quyền sửa repo và workflow. Không đưa mã OTP, mã phiên hoặc dữ liệu khách vào log.

Khách nhập đúng số điện thoại để nhận danh sách mã đơn trên mọi thiết bị; nhập mã đơn để xem sản phẩm và thanh toán, không cần OTP. Kết quả công khai không trả tên, số điện thoại, địa chỉ, ghi chú hoặc token hóa đơn. Quyền riêng tư của phiếu checkout đầy đủ vẫn được giữ bằng token. Mỗi bản Next.js và Pages dùng cơ chế cấp quyền hóa đơn riêng. Dữ liệu danh mục công khai và URL API có thể đọc được. Để Google Sheet ở chế độ Restricted và kiểm tra các bản triển khai cũ độc lập.

## Google Apps Script

Mã chạy trên Google gồm các hàm trong `scripts/google-sheets-order-receipt.gs`, `scripts/shop-webapp.gs` và khối JavaScript được tạo từ `scripts/pages/backend.js`. Đặt ID bảng tính trong biến môi trường `SELEVEN_SHEET_ID` hoặc tệp riêng `build/SpreadsheetId.txt`, rồi chạy `npm run check:security`. Dùng toàn bộ `build/SELEVENSHOP_API.txt` vừa tạo để cập nhật Mã.gs. Kiểm tra ID bảng tính trước khi lưu. Tệp WebApp.template.txt chỉ dùng kiểm thử.

Giữ `ORDER_WEBHOOK_SECRET` và `SHOP_ADMIN_EMAIL` trong Script Properties. Cập nhật phiên bản qua Quản lý tùy chọn triển khai để giữ URL. GitHub Actions chỉ cập nhật giao diện. Nếu thay URL, đồng bộ biến Actions `PAGES_API` và `GOOGLE_SHEET_WEBHOOK_URL` trong .env.local, chạy lại workflow và kiểm tra trang công khai trước khi ngừng deployment cũ.

## Máy phát triển Next.js

npm run dev và npm run build vẫn chạy phiên bản Next.js có API riêng. .env.local cần GOOGLE_SHEET_WEBHOOK_URL, GOOGLE_SHEET_WEBHOOK_SECRET, SHOP_SESSION_SECRET và ORDER_ACCESS_SECRET. Hai khóa sau có thể tạo bằng node scripts/setup-secrets.mjs. Không cần SHOP_DEVICE_KEY. Không dùng máy chủ phát triển làm website công khai.
