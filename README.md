# Course Schedule Planner

Ứng dụng Web Frontend hỗ trợ sinh viên lập kế hoạch đăng ký tín chỉ trực quan, chạy hoàn toàn tại trình duyệt (không Backend, không REST API, không AI/LLM).

## Tính năng chính

- **Import & Quản lý Dataset (`.dataset.json`)**: Kiểm tra cấu trúc chặt chẽ bằng Zod v4, xem trước thống kê/lỗi/cảnh báo, xử lý trùng ID (tạo bản mới hoặc thay thế kèm phân tích ảnh hưởng), lưu trữ bền vững trên IndexedDB (Dexie.js).
- **Cấu hình bảng ánh xạ tiết học (Period Profile Editor)**: Không hardcode giờ học chưa xác nhận; cho phép người dùng tự cấu hình giờ bắt đầu/kết thúc từng tiết và kiểm tra tính đầy đủ theo Dataset.
- **Lưới lịch học kỳ (Semester Schedule Grid)**: Hiển thị toàn bộ các tuần trong học kỳ với 3 chế độ bố cục (`DOUBLE_ROW`, `SINGLE_ROW`, `AUTO_WRAP`), thu phóng, đường phân cách giờ xanh dương, tô xanh buổi đã chọn, tô đỏ chính xác đến từng phút phần giao nhau bị trùng, Tooltip và Popover chi tiết.
- **Bảng dữ liệu học phần (TanStack Table)**: Hỗ trợ 2 chế độ hiển thị (`FLAT` và `HIERARCHICAL`), tìm kiếm tiếng Việt không dấu, lọc nhanh (Đã chọn / Tương thích / Bị trùng), sắp xếp, ghim cột, thay đổi độ rộng và thứ tự cột, ẩn/hiện cột, mở rộng chi tiết từng `ScheduleRule`, đồng bộ 2 chiều và Hover Preview với Calendar.
- **Quản lý & So sánh phương án**: Tạo, đổi tên, nhân bản độc lập, xóa, tự động lưu chống race condition, Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), khóa nhóm, và so sánh nhiều phương án theo 12 chỉ số.
- **Tự động xếp lịch (CSP + Web Worker)**: Thuật toán Backtracking + Conflict Matrix + Forward Checking chạy trong Web Worker (không khóa UI, hỗ trợ hủy giữa chừng, chẩn đoán nguyên nhân khi vô nghiệm) và chấm điểm xếp hạng Top-K theo trọng số tùy chỉnh.

## Yêu cầu hệ thống

- Node.js >= 20
- npm >= 10

## Cài đặt & Chạy ứng dụng

```bash
# Cài đặt dependencies
npm install

# Khởi động Development Server
npm run dev

# Kiểm tra TypeScript (strict mode)
npm run typecheck

# Kiểm tra ESLint
npm run lint

# Chạy Unit & Integration Tests (Vitest)
npm run test

# Chạy E2E Tests (Playwright Chromium)
npm run test:e2e

# Build Production
npm run build

# Xem trước Production Build
npm run preview
```

## Lưu ý về dữ liệu mẫu & Bảng tiết học

- File dữ liệu thực tế `ptit-20262.dataset.json` (được đặt tại `public/datasets/ptit-20262.dataset.json`) có `periodDefinitions: null`.
- Sau khi import Dataset, vui lòng vào mục **Cài đặt** để nhập giờ bắt đầu và kết thúc thực tế của các tiết học trước khi xem Calendar hoặc chạy Tự động xếp lịch.
