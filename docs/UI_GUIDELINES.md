# UI GUIDELINES — Course Schedule Planner

## 1. Phong cách thiết kế
- Modern, Minimal, Professional, Desktop-first (1280px+ tối ưu 1920x1080), White & Red.
- Không gradient/hiệu ứng trang trí thừa, không sidebar cố định, không emoji làm icon chức năng (dùng Lucide Icons).
- Toàn bộ giao diện, tooltip và thông báo sử dụng tiếng Việt có dấu.

## 2. Design Tokens
- Primary: `#A52629`, Hover: `#8B1E21`
- Background: `#F8FAFC`, Surface: `#FFFFFF`, Border: `#E2E8F0`
- Text Primary: `#1E293B`, Text Secondary: `#64748B`
- Schedule Selected: `#66CA88`, Conflict: `#EF4444`, Empty: `#FFFFFF`, Inactive: `#E5E7EB`
- Time Separator: `#4149A0`

## 3. Bố cục Workspace (`/`)
- `AppHeader`: 52px.
- `PlanToolbar`: 44px.
- `ResizablePanel`: Chia 2 vùng cuộn độc lập (Semester Schedule Grid phía trên, Course Data Table phía dưới), lưu tỷ lệ chia vào IndexedDB.
- Khung trục giờ Calendar: 07:00–23:00 (hàng `7..22`), tuần từ Thứ 2 (`2`) đến Chủ nhật (`8`), header ngày nền đỏ `#A52629`, đường phân cách xanh dương `#4149A0` mặc định tại 12:00, 13:00, 18:00.
