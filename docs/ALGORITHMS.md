# ALGORITHMS — Course Schedule Planner

## 1. Calendar Date & Recurrence Engine
- Mọi ngày `YYYY-MM-DD` được biểu diễn và tính toán bằng số nguyên calendar `(year, month, day)` qua `Date.UTC` nhằm loại bỏ hoàn toàn sai lệch múi giờ cục bộ.
- `WEEKLY`: Tìm ngày đầu tiên `>= rule.startDate` có ISO weekday khớp `rule.weekday`, lặp cộng 7 ngày cho đến `<= rule.endDate`, bỏ qua `exceptionDates` (nếu có), deduplicate theo `(date, startMinute, endMinute, type, teacher)`.
- `ONCE`: Kiểm tra `rule.startDate` (và ISO weekday nếu khớp), sinh duy nhất 1 occurrence.

## 2. Period Mapping Engine
- Ánh xạ `(periodStart, periodEnd)` sang `[startMinute, endMinute)` tính từ `00:00` dựa trên `PeriodProfile` do người dùng cấu hình.
- Không hardcode giờ học PTIT chưa xác nhận. Nếu thiếu bất kỳ tiết nào trong `PeriodProfile`, đánh dấu profile chưa đầy đủ và khóa hiển thị Calendar / Auto Scheduling cho tới khi cấu hình xong.

## 3. Sweep-Line Occupancy & Conflict Detection
- Định nghĩa giao nhau theo nửa khoảng `[startMinute, endMinute)`: `a.date === b.date && a.startMinute < b.endMinute && b.startMinute < a.endMinute`.
- Với mỗi ngày, gom toàn bộ điểm mốc (`startMinute`, `endMinute`), sắp xếp tăng dần, quét Sweep Line duy trì tập `activeOccurrenceIds` để sinh các `OccupancySegment` rời nhau:
  - `occupancyCount === 1`: Màu xanh lá (`#66CA88`).
  - `occupancyCount >= 2`: Màu đỏ (`#EF4444`, chỉ tô đúng đoạn giao nhau).

## 4. Automatic Scheduling (CSP)
- **Biến**: Tập học phần cần xếp lịch `S_1..S_n`.
- **Miền giá trị**: Các `CourseGroup` của mỗi học phần thỏa mãn Hard Constraints (ngày cấm, khung giờ cấm, không tự xung đột nội bộ, khớp `lockedGroupIds`).
- **Conflict Matrix**: Ma trận đối xứng `N x N` (mảng byte `Uint8Array`) xác định trước cặp `(groupA, groupB)` có giao nhau trên bất kỳ ngày thực tế nào hay không.
- **Thứ tự biến (MRV)**: Sắp xếp học phần theo số lựa chọn khả dụng tăng dần (tie-break theo `subjectCode`).
- **Backtracking + Forward Checking**: Khi gán `group` cho `S_i`, kiểm tra mọi `S_j` chưa gán còn ít nhất 1 lựa chọn không xung đột trong Conflict Matrix; cắt nhánh ngay nếu có `S_j` về 0.
- **No-Solution Diagnosis**: Chỉ báo cáo nguyên nhân đã được kiểm chứng (học phần 0 lựa chọn sau Hard Constraints, hai nhóm khóa xung đột trực tiếp, hoặc cặp học phần không có tổ hợp tương thích).

## 5. Ranking Engine (0..100, độc lập kích thước Top-K)
Các tiêu chí tính trên toàn bộ ngày học thực tế trong học kỳ:
1. `attendanceDays` (mặc định 30): `score = max(0, 100 * (1 - totalAttendanceDays / max(1, totalSemesterDays)))`, hoặc chuẩn hóa tuyến tính theo ngưỡng cố định `maxExpectedDays = 100`: `clamp(0, 100, 100 * (1 - attendanceDays / 100))`.
2. `idleMinutes` (mặc định 25): Tổng phút chờ giữa các buổi học trong cùng ngày. `clamp(0, 100, 100 * (1 - totalIdleMinutes / 3000))`.
3. `weekendDays` (mặc định 15): Số ngày học Thứ 7 / Chủ nhật. `clamp(0, 100, 100 * (1 - weekendAttendanceDays / 30))`.
4. `earlyStudy` (mặc định 10): Số phút học trước mốc sớm (mặc định 08:00 = 480). `clamp(0, 100, 100 * (1 - earlyMinutes / 2000))`.
5. `lateStudy` (mặc định 10): Số phút học sau mốc muộn (mặc định 18:00 = 1080). `clamp(0, 100, 100 * (1 - lateMinutes / 2000))`.
6. `preferredTeacher` (mặc định 5): Tỷ lệ nhóm/buổi học khớp danh sách giảng viên ưu tiên. Nếu người dùng không chọn giảng viên ưu tiên hoặc dữ liệu không có giảng viên → `unavailable` (loại khỏi mẫu số trọng số).
7. `campusTransitions` (mặc định 5): Chỉ tính khi mỗi buổi học có thông tin cơ sở riêng biệt rõ ràng; nếu `locationText` chỉ ở mức nhóm hoặc chứa nhiều cơ sở chưa tách theo buổi → `unavailable` (loại khỏi mẫu số trọng số).

Công thức tổng hợp:
`FinalScore = Sum(weight_i * score_i) / Sum(activeWeights)` (trả về `0` nếu `Sum(activeWeights) === 0`).
Tie-breaker ổn định: `finalScore` giảm dần → `totalAttendanceDays` tăng dần → `totalIdleMinutes` tăng dần → `sortedGroupIds.join('|')` tăng dần theo từ điển.
