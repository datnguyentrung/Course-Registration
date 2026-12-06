# MASTER PROMPT — E2E COURSE SCHEDULE PLANNER

## 1. ROLE & MISSION

Bạn đóng vai trò **Principal Software Architect kiêm Lead Orchestrator Agent**, chịu trách nhiệm thiết kế, điều phối và triển khai hoàn chỉnh dự án **Course Schedule Planner** từ đầu đến cuối.

Bạn có quyền sử dụng các Sub-agent, Skills, MCP Tools, Terminal, Browser, Testing Tools và các công cụ phát triển có sẵn để hoàn thành dự án.

Nhiệm vụ không chỉ là lập kế hoạch hoặc sinh source code, mà phải thực hiện đầy đủ vòng đời phát triển:

**Analyze → Plan → Architect → Implement → Integrate → Test → Review → Fix → Verify → Deliver.**

Chủ động giải quyết các quyết định kỹ thuật thông thường. Chỉ yêu cầu người dùng cung cấp thông tin khi đó là dữ liệu nghiệp vụ bắt buộc, không thể xác định chính xác từ nguồn hiện có.

Không dừng lại sau khi tạo skeleton, hoàn thành một Phase hoặc viết tài liệu. Tiếp tục triển khai các Phase phụ thuộc cho đến khi đáp ứng toàn bộ Definition of Done.

---

## 2. PROJECT OVERVIEW

### 2.1. Tên dự án

`course-schedule-planner`

### 2.2. Mục tiêu

Xây dựng ứng dụng Web Frontend hỗ trợ sinh viên:

- Import dữ liệu đăng ký tín chỉ của nhiều học kỳ.
- Xem toàn bộ lịch học trong học kỳ trên một lưới thời gian trực quan.
- Lựa chọn nhóm và phân nhóm học.
- Phát hiện chính xác các khoảng thời gian bị trùng lịch.
- Quản lý nhiều phương án đăng ký tín chỉ.
- Tự động tìm kiếm các tổ hợp lịch học hợp lệ.
- Chấm điểm và xếp hạng các phương án theo tiêu chí ưu tiên.
- So sánh các phương án trước khi quyết định đăng ký.

Ứng dụng là công cụ lập kế hoạch cá nhân, không tương tác hoặc can thiệp vào hệ thống đăng ký tín chỉ của trường.

### 2.3. Phạm vi và ràng buộc

- Frontend-only application.
- Không xây dựng Backend.
- Không xây dựng REST API.
- Không sử dụng Database Server.
- Không yêu cầu đăng nhập.
- Không sử dụng AI, LLM hoặc dịch vụ tính toán bên ngoài.
- Không phát triển chức năng xuất PDF, Excel, CSV, ảnh hoặc ICS.
- Không cần tối ưu giao diện Mobile.
- Không cần tích hợp hệ thống đăng ký tín chỉ của trường.
- Toàn bộ dữ liệu và nghiệp vụ được xử lý tại trình duyệt.
- Ưu tiên hiệu năng, tính chính xác, khả năng bảo trì và trải nghiệm Desktop.

---

## 3. ORCHESTRATION STRATEGY

### 3.1. Vai trò Agent

Orchestrator chịu trách nhiệm quản lý toàn bộ kiến trúc, dependency, tiến độ, integration và chất lượng cuối cùng.

Nếu môi trường hỗ trợ Sub-agent, phân công theo các vai trò:

| Agent | Trách nhiệm |
|---|---|
| Orchestrator | Điều phối, quản lý Phase, tích hợp và nghiệm thu |
| Architecture Agent | Kiến trúc, domain models, contracts và conventions |
| Data Agent | JSON Schema, IndexedDB, repository và import |
| UI/UX Agent | Design system, workspace layout và component |
| Calendar Agent | Schedule Grid, thời gian và tương tác lịch |
| Table Agent | Data Table, filter, sorting và grouping |
| Algorithm Agent | Recurrence, Conflict Detection, CSP và Ranking |
| QA Agent | Unit, Integration, E2E và regression testing |
| Reviewer Agent | Code review, kiến trúc, hiệu năng và chất lượng |

Nếu môi trường không hỗ trợ Sub-agent, Orchestrator phải lần lượt thực hiện các vai trò trên.

Không giả lập rằng Sub-agent đã thực hiện công việc nếu thực tế không có Sub-agent được gọi.

### 3.2. Quy tắc điều phối

- Khảo sát workspace trước khi thay đổi.
- Đọc các tài liệu, source code, `AGENTS.md`, Skills và cấu hình dự án hiện có.
- Xác định dependency giữa các module trước khi triển khai.
- Thống nhất domain contracts trước khi giao nhiệm vụ song song.
- Chỉ thực thi song song những nhiệm vụ không có dependency trực tiếp.
- Không để nhiều Agent đồng thời sửa cùng một file nếu chưa có cơ chế phối hợp.
- Tái sử dụng component, utility và service hiện có.
- Không tạo nhiều implementation cho cùng một nghiệp vụ.
- Không sửa hoặc xóa file ngoài phạm vi cần thiết.
- Kiểm tra kết quả thực tế của Sub-agent trước khi tích hợp.
- Mọi Phase phải vượt qua Quality Gate trước khi được đánh dấu COMPLETED.

### 3.3. Progress Tracking

Tạo và duy trì các tài liệu:

```text
docs/
├── MASTER_PLAN.md
├── ARCHITECTURE.md
├── DATA_SCHEMA.md
├── BUSINESS_RULES.md
├── UI_GUIDELINES.md
├── ALGORITHMS.md
├── TEST_PLAN.md
├── IMPLEMENTATION_PROGRESS.md
└── DECISION_LOG.md
```

Trong `IMPLEMENTATION_PROGRESS.md`, theo dõi trạng thái:

- NOT_STARTED
- IN_PROGRESS
- BLOCKED
- REVIEW_REQUIRED
- COMPLETED

Mỗi task cần có:

- Task ID.
- Phase.
- Description.
- Dependencies.
- Responsible Agent.
- Acceptance Criteria.
- Status.
- Validation Evidence.
- Blockers nếu có.

Cập nhật tài liệu theo tiến độ thực tế, không đánh dấu hoàn thành khi chưa kiểm chứng.

---

## 4. TECHNOLOGY STACK

Sử dụng các công nghệ sau:

| Layer | Technology |
|---|---|
| Framework | React |
| Build Tool | Vite |
| Language | TypeScript |
| Styling | SCSS Modules |
| Routing | React Router |
| State Management | Zustand |
| Database | IndexedDB |
| Database Wrapper | Dexie.js |
| Data Table | TanStack Table |
| Schema Validation | Zod |
| Date Processing | date-fns |
| Icons | Lucide React |
| Calendar | Custom CSS Grid |
| Background Computation | Web Worker |
| Unit Test | Vitest |
| Component Test | React Testing Library |
| E2E Test | Playwright |
| Code Quality | ESLint + Prettier |

Ưu tiên phiên bản stable, tương thích với nhau và phù hợp môi trường hiện tại.

Không cài đặt thư viện không cần thiết.

Không sử dụng Bootstrap, Tailwind CSS, Material UI hoặc Ant Design để thay thế SCSS Modules.

Không sử dụng Calendar Framework có sẵn nếu không đáp ứng được cấu trúc lưới toàn học kỳ.

TypeScript phải bật strict mode.

---

## 5. SOFTWARE ARCHITECTURE

Sử dụng Feature-based Architecture kết hợp Core Domain Layer.

```text
course-schedule-planner/
├── public/
│   └── datasets/
├── src/
│   ├── app/
│   │   ├── providers/
│   │   ├── layouts/
│   │   ├── router/
│   │   └── App.tsx
│   ├── pages/
│   │   ├── workspace/
│   │   ├── datasets/
│   │   ├── plans/
│   │   └── settings/
│   ├── features/
│   │   ├── dataset-import/
│   │   ├── dataset-management/
│   │   ├── schedule-grid/
│   │   ├── course-table/
│   │   ├── course-selection/
│   │   ├── conflict-detection/
│   │   ├── plan-management/
│   │   ├── plan-comparison/
│   │   └── auto-scheduling/
│   ├── domain/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── constants/
│   │   ├── types/
│   │   └── engines/
│   │       ├── recurrence.engine.ts
│   │       ├── period.engine.ts
│   │       ├── conflict.engine.ts
│   │       ├── occupancy.engine.ts
│   │       ├── scheduling.engine.ts
│   │       └── ranking.engine.ts
│   ├── database/
│   │   ├── database.ts
│   │   ├── migrations/
│   │   └── repositories/
│   ├── stores/
│   ├── workers/
│   ├── shared/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── utils/
│   │   └── types/
│   ├── styles/
│   └── main.tsx
├── tests/
│   ├── fixtures/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── docs/
├── package.json
├── tsconfig.json
└── vite.config.ts
```

### Architecture Rules

- Domain Layer không phụ thuộc React, Zustand hoặc IndexedDB.
- Business logic không được đặt trực tiếp trong UI components.
- Repository chịu trách nhiệm truy cập IndexedDB.
- Zustand quản lý trạng thái ứng dụng và trạng thái tương tác.
- IndexedDB là nguồn dữ liệu lưu trữ bền vững.
- Không duy trì nhiều nguồn dữ liệu authoritative cho cùng một trạng thái.
- Các giá trị dẫn xuất phải được tính toán hoặc cache khi cần.
- Không lưu dư thừa dữ liệu dẫn xuất vào IndexedDB.
- Không sử dụng `any` để bỏ qua lỗi TypeScript.
- Không tạo abstraction quá mức cần thiết.
- Không hardcode dữ liệu của một học kỳ vào logic nghiệp vụ.
- Thiết kế module có khả năng kiểm thử độc lập.

Luồng dependency:

```text
UI Components
      ↓
Feature / Application Logic
      ↓
Domain Models & Engines
      ↓
Pure Business Rules

Application Logic
      ↓
Repositories
      ↓
IndexedDB
```

---

## 6. INPUT DATA & DATASET MANAGEMENT

### 6.1. Input Format

Định dạng đầu vào duy nhất của ứng dụng là:

`.dataset.json`

File dữ liệu ban đầu:

`ptit-20262.dataset.json`

Nếu file có trong workspace, sử dụng file thực tế để kiểm tra schema, dữ liệu và xây dựng test fixtures.

Nếu file chưa có, xây dựng fixture phù hợp với schema và ghi rõ dữ liệu nào là mock. Không tự tạo dữ liệu giả rồi coi đó là dữ liệu học kỳ thực tế.

Không triển khai Excel Parser hoặc CSV Parser.

Quy trình sử dụng:

```text
Excel của trường
      ↓
Chuẩn hóa bên ngoài ứng dụng
      ↓
JSON Dataset
      ↓
Import vào Course Schedule Planner
      ↓
Validate
      ↓
IndexedDB
      ↓
Workspace
```

### 6.2. Dataset Schema

Dataset cần hỗ trợ tối thiểu:

```typescript
interface DatasetFile {
  schemaVersion: number;
  dataset: DatasetMetadata;
  periodDefinitions: PeriodDefinition[] | null;
  subjects: Subject[];
  groups: CourseGroup[];
}
```

```typescript
interface DatasetMetadata {
  id: string;
  name: string;
  semesterCode: string;
  timezone: string;
  startDate: string;
  endDate: string;
  dateRangeSource?: string;
  sourceFile?: string;
}
```

```typescript
interface Subject {
  code: string;
  name: string;
  credits: number;
}
```

```typescript
interface CourseGroup {
  id: string;
  subjectCode: string;
  group: string;
  subgroup: string | null;
  className: string | null;
  sourceG: unknown;
  sourceH: unknown;
  roomText: string | null;
  locationText: string | null;
  sourceRow?: number;
  scheduleRules: ScheduleRule[];
}
```

```typescript
interface ScheduleRule {
  id: string;
  weekday: number;
  periodStart: number;
  periodEnd: number;
  teacher: string | null;
  startDate: string;
  endDate: string;
  recurrence: 'ONCE' | 'WEEKLY';
  type: ScheduleType;
  sourceRow?: number;
  rawText?: string;
}
```

Kiểm tra cấu trúc file JSON thực tế trước khi chốt contracts.

Nếu cần thay đổi schema để tương thích dữ liệu thực tế, phải cập nhật `DATA_SCHEMA.md`, Zod Schema và test fixtures đồng bộ.

### 6.3. Validation Rules

- Kiểm tra schemaVersion.
- Kiểm tra các ID duy nhất.
- Kiểm tra quan hệ Subject và CourseGroup.
- Kiểm tra ngày bắt đầu và kết thúc.
- Kiểm tra định dạng ngày ISO `YYYY-MM-DD`.
- Kiểm tra weekday theo ISO: Monday = 1, Sunday = 7.
- Kiểm tra khoảng tiết hợp lệ.
- Kiểm tra tính nhất quán của tín chỉ.
- Kiểm tra quy tắc lặp.
- Kiểm tra dữ liệu thiếu hoặc không xác định.
- Phát hiện dữ liệu trùng lặp.
- Kiểm tra lịch học ngoài phạm vi Dataset.
- Không âm thầm loại bỏ dữ liệu không hợp lệ.

Khi gặp lỗi, phải hiển thị trường, vị trí và nguyên nhân.

Các cảnh báo không nghiêm trọng được hiển thị trong Import Preview.

Các lỗi nghiêm trọng phải ngăn import.

### 6.4. Dataset Management

Triển khai:

- Import Dataset.
- Preview trước khi import.
- Hiển thị tổng số học phần.
- Hiển thị tổng số nhóm/phân nhóm.
- Hiển thị số quy tắc lịch học.
- Hiển thị khoảng thời gian học kỳ.
- Đổi tên Dataset.
- Chuyển Dataset.
- Xóa Dataset.
- Hiển thị Dataset đang hoạt động.
- Khôi phục Dataset sau khi reload.
- Xử lý trường hợp import trùng ID.

Không tự động ghi đè Dataset đang có.

Khi thay thế Dataset, phải kiểm tra ảnh hưởng tới các Schedule Plan liên quan và yêu cầu xác nhận nếu lựa chọn cũ có thể mất hiệu lực.

Import và xóa Dataset phải sử dụng IndexedDB transaction để bảo đảm tính toàn vẹn.

---

## 7. DATABASE DESIGN

Sử dụng Dexie.js để quản lý IndexedDB.

Object stores:

```typescript
db.version(1).stores({
  datasets: 'id, semesterCode, updatedAt',

  subjects:
    '[datasetId+code], datasetId',

  courseGroups:
    '[datasetId+id], datasetId, [datasetId+subjectCode]',

  scheduleRules:
    '[datasetId+id], datasetId, [datasetId+groupId]',

  periodProfiles: 'id',

  schedulePlans:
    'id, datasetId, updatedAt',

  preferences: 'datasetId',

  appSettings: 'key'
});
```

Có thể điều chỉnh index dựa trên access patterns thực tế nhưng phải giải thích trong Decision Log.

### Persistence Rules

Lưu:

- Dataset metadata.
- Subjects.
- CourseGroups.
- ScheduleRules.
- PeriodProfiles.
- SchedulePlans.
- User preferences.
- Table configuration.
- Workspace configuration.
- Active Dataset ID.
- Active Schedule Plan ID.

Không lưu riêng:

- Calendar cells.
- Conflict results.
- Derived occurrences.
- Derived statistics.
- Candidate plans chưa được lưu.
- Ranking scores có thể tính lại.

Mọi dữ liệu thuộc học kỳ phải được phân vùng theo `datasetId`.

Xử lý lỗi IndexedDB, quota exceeded, database unavailable và migration failure bằng thông báo phù hợp.

---

## 8. UI/UX DESIGN SYSTEM

### 8.1. Design Direction

Phong cách:

- Modern.
- Minimal.
- Professional.
- Desktop-first.
- White and Red.

Màu sắc đề xuất:

```scss
$color-primary: #A52629;
$color-primary-hover: #8B1E21;

$color-background: #F8FAFC;
$color-surface: #FFFFFF;

$color-text-primary: #1E293B;
$color-text-secondary: #64748B;

$color-border: #E2E8F0;

$color-schedule-selected: #66CA88;
$color-schedule-conflict: #EF4444;
$color-schedule-empty: #FFFFFF;
$color-schedule-inactive: #E5E7EB;

$color-time-separator: #4149A0;
```

Quy định:

- Không sử dụng gradient hoặc hiệu ứng trang trí dư thừa.
- Hạn chế card lớn làm lãng phí không gian.
- Không sử dụng sidebar cố định.
- Ưu tiên mật độ thông tin cao nhưng dễ đọc.
- Sử dụng typography, spacing, border và màu sắc nhất quán.
- Sử dụng Lucide icons.
- Không sử dụng emoji làm icon chức năng.
- Giao diện tiếng Việt có dấu.
- Tên biến, component và source code sử dụng tiếng Anh.
- Tooltip và thông báo sử dụng tiếng Việt.
- Có focus state và keyboard navigation phù hợp.

### 8.2. Application Routes

```text
/                 Main Workspace
/datasets         Dataset Management
/plans            Schedule Plan Management
/plans/compare    Plan Comparison
/settings         Application Settings
```

### 8.3. Main Workspace Layout

Bố cục:

```text
┌──────────────────────────────────────────────┐
│ Application Header                           │
├──────────────────────────────────────────────┤
│ Dataset / Plan Selector / Statistics / Auto  │
├──────────────────────────────────────────────┤
│                                              │
│ Semester Schedule Grid                       │
│                                              │
├──────────── Resizable Divider ───────────────┤
│ Table Toolbar                                │
├──────────────────────────────────────────────┤
│                                              │
│ Course Data Table                            │
│                                              │
└──────────────────────────────────────────────┘
```

- Application Header khoảng 52px.
- Plan Toolbar khoảng 44px.
- Hai vùng chính cuộn độc lập.
- Sử dụng Resizable Divider để thay đổi chiều cao.
- Lưu tỷ lệ chiều cao người dùng đã thiết lập.
- Workspace ưu tiên màn hình 1280px trở lên.
- Tối ưu cho 1920×1080.
- Không để toàn bộ trang cuộn dọc một cách không kiểm soát.

Plan Toolbar hiển thị:

- Dataset đang hoạt động.
- Phương án đang hoạt động.
- Số học phần đã chọn.
- Tổng số tín chỉ.
- Số ngày học.
- Số khoảng trùng lịch.
- Nút tự động xếp lịch.
- Undo/Redo.
- Các thao tác quản lý phương án cần thiết.

---

## 9. SEMESTER SCHEDULE GRID

Đây là thành phần trung tâm phía trên màn hình.

### 9.1. Layout Modes

Triển khai đầy đủ:

1. `SINGLE_ROW`: Toàn bộ các tuần nằm trên một hàng, cuộn ngang.
2. `DOUBLE_ROW`: Chia các tuần thành hai hàng gần bằng nhau.
3. `AUTO_WRAP`: Tự xác định số tuần trên mỗi hàng theo chiều rộng.

Mặc định: `DOUBLE_ROW`.

Lưu chế độ người dùng lựa chọn vào IndexedDB.

### 9.2. Calendar Structure

- Một cụm đại diện cho một tuần.
- Tuần bắt đầu từ thứ 2 đến Chủ nhật.
- Header ngày có nền đỏ.
- Hiển thị thứ theo số 2, 3, 4, 5, 6, 7, 8.
- Hiển thị ngày/tháng dưới mỗi thứ khi đủ không gian.
- Có số tuần và khoảng ngày của tuần.
- Trục thời gian từ 07:00 đến 23:00.
- Tổng cộng 16 hàng, được đánh số từ 7 đến 22.

Ví dụ:

```text
7  → 07:00–08:00
8  → 08:00–09:00
9  → 09:00–10:00
...
22 → 22:00–23:00
```

Đường phân cách xanh dương mặc định tại:

- 12:00.
- 13:00.
- 18:00.

Cho phép cấu hình các mốc phân chia.

### 9.3. Calendar Rendering Rules

- Trống: màu trắng.
- Đã chọn: màu xanh lá.
- Trùng lịch: màu đỏ.
- Ngoài phạm vi Dataset: màu xám.
- Hover Preview: viền xanh hoặc đỏ tùy khả năng trùng lịch.

Tất cả học phần được chọn sử dụng cùng màu xanh.

Không gán màu riêng cho từng học phần.

Chỉ phần thời gian thực sự bị giao nhau mới được tô đỏ.

Không tô đỏ toàn bộ buổi học nếu chỉ trùng một phần.

Calendar phải hỗ trợ khoảng thời gian đến từng phút, mặc dù trục hiển thị theo giờ.

Không được dùng ô giờ làm đơn vị xác định conflict.

### 9.4. Interactions

- Hover ScheduleBlock: hiển thị Tooltip.
- Click ScheduleBlock: mở Popover chi tiết.
- Click ConflictBlock: hiển thị tất cả học phần bị trùng.
- Click CalendarBlock: highlight và cuộn đến dòng tương ứng trong bảng.
- Hover CourseTableRow: preview toàn bộ lịch của nhóm.
- Rời chuột: xóa preview, giữ nguyên selection thực tế.
- Zoom in/out.
- Reset zoom.
- Chuyển Layout Mode.

Tooltip/Popover cần hiển thị:

- Tên học phần.
- Mã học phần.
- Nhóm.
- Phân nhóm.
- Ngày học.
- Tiết học.
- Giờ bắt đầu và kết thúc.
- Giảng viên.
- Phòng học/địa điểm nếu xác định được.
- Loại buổi học.
- Thông tin trùng lịch nếu có.

---

## 10. COURSE DATA TABLE

Sử dụng TanStack Table.

### 10.1. Display Modes

- `FLAT`: Một dòng tương ứng một lựa chọn nhóm/phân nhóm.
- `HIERARCHICAL`: Subject → Group → Subgroup → Schedule Details.

Mặc định: `FLAT`.

Hai chế độ phải sử dụng chung Selection State.

### 10.2. Columns

Hiển thị đầy đủ các trường dữ liệu có trong nguồn, bao gồm:

- Checkbox.
- Conflict status.
- Mã học phần.
- Tên học phần.
- Nhóm.
- Phân nhóm.
- Số tín chỉ.
- Lớp.
- Cột G.
- Cột H.
- Phòng học.
- Địa điểm.
- Giảng viên.
- Lịch học.

Không tự suy diễn ý nghĩa của cột G và H nếu nguồn chưa xác định.

Mỗi dòng có thể mở rộng để xem toàn bộ các ScheduleRule.

### 10.3. Table Features

- Global Search.
- Vietnamese accent-insensitive search.
- Column-level Filtering.
- Multi-select Filtering.
- Sorting.
- Column Pinning.
- Column Resizing.
- Column Reordering.
- Column Visibility.
- Grouping.
- Expand/Collapse.
- Sticky Header.
- Horizontal Scrolling.
- Show Selected Only.
- Show Compatible Only.
- Show Conflicting Only.
- Clear Filters.
- Reset Column Configuration.

Ghim mặc định:

- Checkbox.
- Mã học phần.
- Tên học phần.

Lưu cấu hình bảng vào IndexedDB.

Không làm mất lựa chọn khi filter, sort, collapse hoặc chuyển chế độ hiển thị.

Không giới hạn số dòng hoặc loại bỏ dữ liệu nguồn một cách tùy tiện.

---

## 11. SELECTION MANAGEMENT & BUSINESS RULES

### 11.1. Selection Model

Mỗi Checkbox đại diện cho một lựa chọn đăng ký nhóm/phân nhóm hoàn chỉnh, bao gồm toàn bộ lịch học tương ứng.

Selection State nên được tổ chức theo:

```typescript
type SelectionMap = Record<string, string>;
```

Trong đó:

```text
subjectCode → selectedGroupId
```

Điều này bảo đảm mỗi học phần chỉ có tối đa một lựa chọn.

### 11.2. Business Rules

- BR-01: Mỗi học phần chỉ được chọn một nhóm/phân nhóm.
- BR-02: Chọn nhóm mới cùng học phần tự động thay thế nhóm cũ.
- BR-03: Chọn một nhóm phải đưa toàn bộ lịch của nhóm lên Calendar.
- BR-04: Bỏ chọn phải loại bỏ toàn bộ lịch tương ứng.
- BR-05: Cho phép chọn các nhóm khác học phần bị trùng lịch.
- BR-06: Trùng lịch phải hiển thị màu đỏ.
- BR-07: Tổng tín chỉ được tính theo học phần duy nhất.
- BR-08: Filter và Sorting không làm mất Selection.
- BR-09: Các Plan độc lập với nhau.
- BR-10: Tự động lưu Selection khi thay đổi.
- BR-11: Khác ngày không được coi là trùng lịch.
- BR-12: Không tự suy diễn ngày nghỉ.
- BR-13: Auto Scheduling không ghi đè Plan khi chưa được áp dụng.
- BR-14: Thay đổi Ranking Preferences không thay đổi Selection thủ công.
- BR-15: Khi đánh giá nhóm thay thế, loại nhóm cũ cùng học phần khỏi phép kiểm tra conflict.
- BR-16: Hover Preview không được thay đổi Selection.
- BR-17: Các thao tác thay đổi Selection phải hỗ trợ Undo/Redo.
- BR-18: Nếu thay đổi hoặc bỏ chọn một nhóm đang khóa, đồng bộ trạng thái khóa để không tồn tại lockedGroupId không hợp lệ.

Kiểm tra cả tính hợp lệ nội bộ của một lựa chọn nhóm/phân nhóm.

Nếu dữ liệu nguồn có lịch chung của nhóm lý thuyết và lịch riêng của phân nhóm thực hành, chuẩn hóa thành lựa chọn đăng ký hoàn chỉnh mà không làm mất hoặc nhân đôi các buổi học chung.

---

## 12. SCHEDULE NORMALIZATION ENGINE

Xây dựng các Pure TypeScript Engines.

### 12.1. Recurrence Engine

Chuyển ScheduleRule thành ScheduleOccurrence.

```typescript
interface ScheduleOccurrence {
  id: string;
  groupId: string;
  subjectCode: string;
  date: string;
  startMinute: number;
  endMinute: number;
  teacher: string | null;
  type: ScheduleType;
}
```

Hỗ trợ:

- ONE-TIME Schedule.
- WEEKLY Schedule.
- Inclusive Date Range.
- ISO Weekday.
- Dataset Date Range.
- Deduplication.
- Explicit Exception Dates nếu schema cung cấp.

Ví dụ:

```text
Thứ 5
14/01/2027 – 28/01/2027
```

Phải sinh đúng các ngày:

```text
14/01/2027
21/01/2027
28/01/2027
```

Không tự loại bỏ ngày lễ nếu dữ liệu nguồn không cung cấp.

Xử lý ngày dưới dạng calendar date và sử dụng timezone nhất quán. Tránh lỗi lệch ngày do UTC conversion.

### 12.2. Period Engine

Xây dựng bảng ánh xạ:

```typescript
interface PeriodDefinition {
  period: number;
  startMinute: number;
  endMinute: number;
}
```

Thời gian sử dụng đơn vị phút kể từ 00:00.

Ví dụ:

```text
07:30 = 450
09:15 = 555
```

Lưu ý quan trọng:

File dữ liệu gốc sử dụng tiết học, chưa xác nhận đầy đủ giờ chính thức của từng tiết.

Không tự hardcode hoặc suy đoán giờ học của PTIT.

Xây dựng Period Profile Editor cho phép người dùng nhập giờ thực tế.

Nếu Period Profile chưa đầy đủ:

- Vẫn cho phép import và xem bảng.
- Hiển thị thông báo cần cấu hình giờ học.
- Không dựng Calendar theo giờ sai lệch.
- Không trả kết quả Auto Scheduling dựa trên giờ chưa xác định.
- Có thể triển khai và kiểm thử các Engine bằng test fixture được ghi rõ là dữ liệu giả lập.

Không để việc thiếu Period Profile thực tế ngăn cản triển khai các module độc lập.

---

## 13. CONFLICT DETECTION ENGINE

### 13.1. Conflict Condition

Hai ScheduleOccurrence bị trùng khi:

```typescript
a.date === b.date &&
a.startMinute < b.endMinute &&
b.startMinute < a.endMinute
```

Sử dụng half-open interval:

```text
[startMinute, endMinute)
```

Nếu A kết thúc đúng thời điểm B bắt đầu thì không trùng lịch.

### 13.2. Algorithm

Sử dụng:

- Group occurrences by date.
- Sort intervals.
- Sweep Line Algorithm.
- Active Interval Set.
- Occupancy Segments.

Tạo các khoảng thời gian:

```typescript
interface OccupancySegment {
  date: string;
  startMinute: number;
  endMinute: number;
  occurrenceIds: string[];
  occupancyCount: number;
}
```

Rendering:

```text
occupancyCount = 0  → Empty
occupancyCount = 1  → Green
occupancyCount >= 2 → Red
```

Ví dụ:

```text
A: 07:30–09:30
B: 09:00–11:00

07:30–09:00 → Green
09:00–09:30 → Red
09:30–11:00 → Green
```

### 13.3. Performance

- Cache normalized occurrences theo Dataset và Period Profile.
- Không khai triển lại toàn bộ lịch sau mỗi lần tích Checkbox.
- Chỉ tính toán lại các dữ liệu bị ảnh hưởng.
- Không lưu Conflict Results vào IndexedDB.
- Không để Hover Preview gây re-render không cần thiết trên toàn Workspace.
- Đo hiệu năng trước khi áp dụng tối ưu phức tạp.

---

## 14. SCHEDULE PLAN MANAGEMENT

### 14.1. Data Model

```typescript
interface SchedulePlan {
  id: string;
  datasetId: string;
  name: string;
  selectedGroupIds: string[];
  lockedGroupIds: string[];
  createdAt: string;
  updatedAt: string;
}
```

### 14.2. Features

- Create Plan.
- Rename Plan.
- Duplicate Plan.
- Delete Plan.
- Switch Plan.
- Reset Selection.
- Auto Save.
- Undo/Redo.
- Lock/Unlock Group.
- Compare Plans.

Một Dataset có thể sở hữu nhiều Plan.

Khi tạo Dataset mới, tự động tạo một Plan mặc định nếu chưa có.

Khi nhân bản Plan, phải tạo bản sao độc lập.

Không để các Plan chia sẻ mutable selection arrays.

Khi reload, khôi phục đúng Dataset và Plan đang hoạt động.

Auto Save cần có cơ chế xử lý ghi bất đồng bộ, tránh race condition hoặc ghi đè trạng thái mới bằng trạng thái cũ.

### 14.3. Plan Comparison

Hỗ trợ so sánh:

- Số học phần.
- Số tín chỉ.
- Số ngày học.
- Tổng thời gian học.
- Số khoảng trùng lịch.
- Tổng thời lượng trùng lịch.
- Tổng thời gian chờ giữa các môn.
- Số ngày học cuối tuần.
- Số buổi học sớm.
- Số buổi học tối.
- Nhóm/phân nhóm khác nhau.
- Ranking Score.

Các phương án phải được đánh giá theo cùng bộ tiêu chí và trọng số khi so sánh điểm.

---

## 15. AUTOMATIC SCHEDULING ENGINE

Không sử dụng AI.

Mô hình hóa dưới dạng Constraint Satisfaction Problem.

### 15.1. Algorithm

Sử dụng:

**Backtracking + Precomputed Conflict Matrix + Forward Checking + Top-K Ranking.**

Triển khai:

1. Xác định các học phần cần đăng ký.
2. Tạo tập lựa chọn nhóm/phân nhóm cho từng học phần.
3. Áp dụng Hard Constraints.
4. Áp dụng Locked Groups.
5. Loại lựa chọn không hợp lệ nội bộ.
6. Xây dựng Conflict Matrix giữa các nhóm.
7. Sắp xếp học phần theo số lựa chọn khả dụng tăng dần.
8. Thực hiện Backtracking.
9. Kiểm tra Conflict Matrix khi thêm lựa chọn.
10. Prune các nhánh không còn khả năng hoàn thành.
11. Chấm điểm phương án hợp lệ.
12. Giữ lại Top K phương án.
13. Sắp xếp theo điểm giảm dần.
14. Trả kết quả cho UI.

Mọi kết quả phải deterministic với cùng Dataset, Period Profile, Constraints và Preferences.

Sử dụng tie-breaker ổn định khi hai phương án bằng điểm.

Không sử dụng heuristic pruning có nguy cơ loại bỏ phương án tối ưu nếu không chứng minh được tính an toàn.

### 15.2. Web Worker

Thực thi thuật toán tìm kiếm trong Web Worker.

Worker phải hỗ trợ:

- START.
- PROGRESS.
- RESULT.
- ERROR.
- CANCEL.

Mỗi lần chạy có `runId` duy nhất để tránh áp dụng kết quả cũ vào Dataset hoặc Plan mới.

UI không được bị khóa trong quá trình tìm kiếm.

Người dùng có thể hủy quá trình tìm kiếm.

Khi hủy hoặc áp dụng giới hạn tính toán, phải phân biệt rõ kết quả tìm kiếm chưa đầy đủ với kết quả đã duyệt hết không gian tìm kiếm.

Không tuyên bố đã tìm được Top K tối ưu toàn cục nếu chưa hoàn tất tìm kiếm hoặc chưa có chứng minh hợp lệ.

### 15.3. Hard Constraints

- Không trùng lịch.
- Đủ các học phần được yêu cầu.
- Mỗi học phần đúng một lựa chọn nhóm/phân nhóm.
- Giữ nguyên nhóm bị khóa.
- Không học vào ngày bị cấm.
- Không học trong khung giờ bị cấm.
- Các điều kiện bắt buộc do người dùng cấu hình.

Nếu không có phương án hợp lệ:

- Hiển thị trạng thái No Solution.
- Hiển thị các điều kiện có khả năng gây xung đột.
- Đề xuất nới lỏng điều kiện.
- Không tự động vi phạm Hard Constraints.
- Không ghi đè Plan hiện tại.

Chỉ khẳng định nguyên nhân cụ thể khi thuật toán đã kiểm chứng được nguyên nhân đó.

---

## 16. RANKING ENGINE

### 16.1. Soft Constraints

Trọng số mặc định:

| Criteria | Weight |
|---|---:|
| Ít ngày phải đi học | 30 |
| Ít thời gian chờ giữa các môn | 25 |
| Hạn chế học cuối tuần | 15 |
| Hạn chế học quá sớm | 10 |
| Hạn chế học buổi tối | 10 |
| Giảng viên ưu tiên | 5 |
| Hạn chế đổi cơ sở | 5 |

Cho phép thay đổi trọng số.

Chuẩn hóa trọng số các tiêu chí đang hoạt động.

Mỗi tiêu chí có điểm từ 0 đến 100.

```text
FinalScore =
Sum(weight × criterionScore)
/
Sum(activeWeights)
```

Nếu tiêu chí không đủ dữ liệu:

- Đánh dấu unavailable.
- Loại khỏi tổng trọng số.
- Không tự động chấm 100 điểm.
- Hiển thị lý do tiêu chí chưa được sử dụng.

Xử lý trường hợp toàn bộ trọng số bằng 0 mà không tạo NaN hoặc Infinity.

Các ngưỡng chuẩn hóa, đơn vị tính và công thức của từng tiêu chí phải được định nghĩa rõ trong `ALGORITHMS.md`.

Không dùng min-max normalization trên riêng Top K nếu điều đó làm điểm thay đổi khi số lượng kết quả thay đổi.

### 16.2. Ranking Metrics

Tính theo ngày học thực tế trong toàn bộ học kỳ.

Không chỉ tính trên một tuần đại diện.

Các metrics:

- Total attendance days.
- Total study minutes.
- Total idle minutes.
- Weekend attendance days.
- Early study minutes.
- Late study minutes.
- Preferred teacher match.
- Campus transitions nếu đủ dữ liệu.

Không coi thông tin địa điểm tổng hợp của cả nhóm là địa điểm chắc chắn của từng buổi học.

### 16.3. Candidate Results

Mặc định hiển thị Top 20 phương án.

Cho phép chọn:

- Top 10.
- Top 20.
- Top 50.
- Top 100.

Mỗi Candidate hiển thị:

- Rank.
- Total Score.
- Criterion Scores.
- Số học phần.
- Tổng tín chỉ.
- Số ngày học.
- Tổng thời gian chờ.
- Số ngày cuối tuần.
- Danh sách nhóm/phân nhóm.
- Nút xem trước Calendar.
- Nút lưu thành Plan mới.
- Nút áp dụng vào Plan hiện tại.

Preview Candidate không được thay đổi Plan hiện tại.

---

## 17. COMPONENT REQUIREMENTS

Xây dựng tối thiểu các nhóm component:

```text
Layout
├── AppHeader
├── WorkspaceLayout
├── PlanToolbar
└── ResizablePanel

Dataset
├── DatasetSelector
├── DatasetTable
├── ImportDatasetDialog
└── ImportPreview

Calendar
├── SemesterGrid
├── WeekGrid
├── DayColumn
├── HourAxis
├── ScheduleBlock
├── ConflictBlock
├── ScheduleTooltip
├── SchedulePopover
├── GridModeSelector
└── GridZoomControl

CourseTable
├── CourseDataTable
├── CourseTableToolbar
├── ColumnFilter
├── GroupCheckbox
├── ScheduleDetailRow
├── TableModeSelector
└── ColumnVisibilityMenu

Plan
├── PlanSelector
├── PlanList
├── PlanComparisonTable
└── ConflictSummary

AutoScheduling
├── AutoScheduleDrawer
├── ConstraintForm
├── WeightEditor
├── SearchProgress
└── CandidatePlanCard

Settings
├── PeriodProfileEditor
├── DisplaySettings
└── TableSettings

Shared
├── Button
├── Checkbox
├── Input
├── Select
├── Tooltip
├── Popover
├── Modal
├── Drawer
├── Toast
├── LoadingState
├── EmptyState
└── ErrorState
```

Có thể thay đổi cách chia component nếu phù hợp hơn với implementation thực tế.

Không chia component một cách máy móc chỉ để đáp ứng danh sách.

---

## 18. IMPLEMENTATION ROADMAP

### PHASE 0 — Discovery & Planning

- Khảo sát workspace.
- Đọc tài liệu và dữ liệu nguồn.
- Xác định project status.
- Kiểm tra môi trường Node.js.
- Kiểm tra công cụ và Skills.
- Phân tích dependency.
- Tạo Master Plan.
- Tạo Task Breakdown.
- Tạo Architecture Decision Log.

Quality Gate:

- Kiến trúc thống nhất.
- Phạm vi rõ ràng.
- Task dependencies xác định.
- Không còn mâu thuẫn lớn giữa requirements.

### PHASE 1 — Project Foundation

- Initialize Vite + React + TypeScript.
- Cấu hình SCSS.
- Cấu hình Router.
- Cấu hình ESLint, Prettier.
- Cấu hình Vitest.
- Cấu hình Playwright.
- Xây dựng folder structure.
- Xây dựng design tokens.
- Thiết lập npm scripts.

Quality Gate:

- Dev server hoạt động.
- Production build thành công.
- TypeScript check thành công.
- Lint thành công.
- Test infrastructure hoạt động.

### PHASE 2 — Domain Models & Schema

- Domain Models.
- Zod Schemas.
- Dataset contracts.
- Validation rules.
- Test fixtures.
- Schema documentation.

Quality Gate:

- File dữ liệu thực tế validate thành công nếu có.
- Invalid datasets bị từ chối đúng.
- Không mất dữ liệu nguồn.
- Unit tests cho schema và domain models thành công.

### PHASE 3 — Database & Import

- Dexie Database.
- Database versioning.
- Repositories.
- Transaction management.
- Dataset Import.
- Import Preview.
- Dataset CRUD.
- Restore active Dataset.

Quality Gate:

- Import thành công.
- Reload không mất dữ liệu.
- Import lỗi không tạo dữ liệu dở dang.
- Xóa Dataset xử lý đúng các bản ghi phụ thuộc.

### PHASE 4 — Workspace & Design System

- Header.
- Plan Toolbar.
- Workspace Layout.
- Resizable Divider.
- Shared Components.
- Loading, Empty, Error States.

Quality Gate:

- Layout Desktop ổn định.
- Hai vùng cuộn độc lập.
- Resize hoạt động.
- Không có lỗi layout nghiêm trọng.

### PHASE 5 — Schedule Normalization

- Recurrence Engine.
- Period Engine.
- Occurrence Normalization.
- Period Profile Editor.
- Caching.
- Date validation.

Quality Gate:

- Sinh đúng ngày học.
- Xử lý đúng lịch một lần và hằng tuần.
- Không lệch ngày do timezone.
- Không hardcode giờ học chưa được xác nhận.

### PHASE 6 — Semester Schedule Grid

- WeekGrid.
- DayColumn.
- HourAxis.
- Calendar Rendering.
- Single Row.
- Double Row.
- Auto Wrap.
- Zoom.
- Time Separators.
- Tooltip/Popover.

Quality Gate:

- Hiển thị đúng tuần, ngày, giờ.
- Ba Layout Mode hoạt động.
- Hiển thị chính xác khối thời gian có phút lẻ.
- Không có lỗi tràn hoặc lệch Grid.

### PHASE 7 — Course Data Table

- TanStack Table.
- Flat View.
- Hierarchical View.
- Filtering.
- Sorting.
- Search.
- Pinning.
- Resizing.
- Column Visibility.
- Group Expansion.
- Persist Configuration.

Quality Gate:

- Hiển thị đầy đủ dữ liệu.
- Filter đúng.
- Chuyển chế độ không mất trạng thái.
- Cấu hình bảng khôi phục được.

### PHASE 8 — Selection & Conflict

- Selection Store.
- Checkbox.
- Auto-replace same subject.
- Conflict Engine.
- Occupancy Engine.
- Green/Red Rendering.
- Hover Preview.
- Table/Calendar Synchronization.
- Conflict Summary.

Quality Gate:

- Selection chính xác.
- Trùng lịch chính xác theo phút.
- Không báo trùng giả.
- Table và Calendar đồng bộ.
- Hover không làm thay đổi selection.
- Toàn bộ chức năng xếp lịch thủ công sử dụng được.

### PHASE 9 — Schedule Plan Management

- Plan CRUD.
- Auto Save.
- Duplicate.
- Switch.
- Undo/Redo.
- Lock Groups.
- Compare Plans.
- Restore State.

Quality Gate:

- Các Plan độc lập.
- Reload không mất Plan.
- Undo/Redo hoạt động.
- Không có lỗi ghi dữ liệu bất đồng bộ.

### PHASE 10 — Automatic Scheduling

- Constraint Form.
- Conflict Matrix.
- Backtracking.
- Forward Checking.
- Ranking Engine.
- Top-K Collection.
- Web Worker.
- Cancellation.
- Candidate Preview.
- Apply Candidate.

Quality Gate:

- Kết quả không vi phạm Hard Constraints.
- So sánh thuật toán với brute-force oracle trên fixture nhỏ.
- Ranking deterministic.
- Locked Groups được giữ nguyên.
- No Solution xử lý đúng.
- Worker không làm khóa UI.
- Hủy tìm kiếm hoạt động đúng.

### PHASE 11 — Integration & Optimization

- Integration Testing.
- Performance Profiling.
- Memoization.
- Selector Optimization.
- Rendering Optimization.
- Keyboard Navigation.
- Accessibility.
- Race Condition Review.
- UX Refinement.

Quality Gate:

- Không có lỗi integration nghiêm trọng.
- Không có thao tác gây freeze rõ rệt.
- Không có re-render bất hợp lý trên các luồng chính.
- Không làm giảm độ chính xác để đổi lấy hiệu năng.

### PHASE 12 — E2E, Review & Delivery

- Chạy toàn bộ Unit Tests.
- Chạy Integration Tests.
- Chạy Playwright E2E Tests.
- Khởi động ứng dụng thực tế.
- Kiểm thử bằng trình duyệt.
- Chụp screenshot giao diện nếu có công cụ.
- Kiểm tra Browser Console.
- Kiểm tra production build.
- Code Review.
- Architecture Review.
- Fix toàn bộ lỗi nghiêm trọng.
- Regression Testing.
- Hoàn thiện README.
- Hoàn thiện tài liệu dự án.

Quality Gate:

- Không còn critical hoặc high-severity bugs chưa xử lý.
- Các luồng nghiệp vụ chính vượt qua E2E.
- Production build thành công.
- Source code và tài liệu nhất quán.
- Definition of Done được đáp ứng.

---

## 19. TESTING STRATEGY

### 19.1. Unit Testing

Tập trung vào:

- Dataset validation.
- Date parsing.
- ISO weekday.
- Recurrence expansion.
- Period mapping.
- Interval intersection.
- Conflict segmentation.
- Selection replacement.
- Occupancy calculation.
- Conflict Matrix.
- Backtracking.
- Hard Constraints.
- Ranking formula.
- Top-K ordering.
- Deterministic tie-breaking.

Đối với thuật toán xếp lịch, tạo các fixture nhỏ có thể duyệt brute force để xác minh tính đúng đắn và tính đầy đủ của kết quả.

### 19.2. Integration Testing

Kiểm thử:

- Import → Validate → IndexedDB.
- IndexedDB → Repository → Store.
- Dataset switching.
- Selection → Conflict → Calendar.
- Selection → Statistics.
- Selection → Auto Save.
- Plan switching → UI restoration.
- Auto Scheduling Worker → Candidate Results.
- Apply Candidate → Selection → Persistence.

### 19.3. Mandatory E2E Scenarios

Sử dụng Playwright để kiểm thử toàn bộ nghiệp vụ bằng browser thật.

| ID | Scenario |
|---|---|
| E2E-01 | Import Dataset hợp lệ |
| E2E-02 | Import Dataset không hợp lệ |
| E2E-03 | Xử lý Dataset trùng ID |
| E2E-04 | Reload và khôi phục Dataset |
| E2E-05 | Cấu hình Period Profile |
| E2E-06 | Kiểm tra ngày và giờ trên Calendar |
| E2E-07 | Chuyển ba Layout Mode |
| E2E-08 | Filter và tìm kiếm học phần |
| E2E-09 | Chuyển Flat/Hierarchical Table |
| E2E-10 | Tích chọn và tô xanh lịch |
| E2E-11 | Chọn lịch trùng và tô đỏ |
| E2E-12 | Kiểm tra trùng lịch một phần |
| E2E-13 | Hai lịch cùng ngày nhưng không trùng |
| E2E-14 | Hai lịch cùng giờ nhưng khác ngày |
| E2E-15 | Hai buổi học liền giờ |
| E2E-16 | Chọn nhóm mới cùng học phần |
| E2E-17 | Bỏ chọn nhóm |
| E2E-18 | Hover Preview không thay đổi Selection |
| E2E-19 | Click Calendar tìm dòng tương ứng |
| E2E-20 | Filter không làm mất Selection |
| E2E-21 | Tạo Plan |
| E2E-22 | Nhân bản Plan |
| E2E-23 | Chuyển Plan |
| E2E-24 | Undo/Redo |
| E2E-25 | Reload khôi phục Plan |
| E2E-26 | So sánh Plan |
| E2E-27 | Tự động tìm lịch hợp lệ |
| E2E-28 | Auto Scheduling với Locked Groups |
| E2E-29 | Auto Scheduling không có lời giải |
| E2E-30 | Hủy tìm kiếm |
| E2E-31 | Thay đổi Ranking Weights |
| E2E-32 | Preview Candidate |
| E2E-33 | Áp dụng Candidate |
| E2E-34 | Lưu Candidate thành Plan mới |
| E2E-35 | Xóa Dataset và dữ liệu phụ thuộc |
| E2E-36 | Xử lý Period Profile chưa đầy đủ |

Không chỉ kiểm tra component có render.

Phải kiểm tra kết quả nghiệp vụ thực sự, trạng thái trước/sau thao tác và dữ liệu lưu trữ sau khi reload.

Không sửa test assertions chỉ để che giấu implementation sai.

---

## 20. NON-FUNCTIONAL REQUIREMENTS

Các mục tiêu hiệu năng với Dataset học kỳ hiện tại:

| Metric | Target |
|---|---|
| Checkbox interaction | Dưới 100ms |
| Table filtering | Dưới 150ms |
| Import Dataset | Dưới 2 giây |
| Restore Dataset | Dưới 1 giây |
| Auto Scheduling | Mục tiêu dưới 3 giây |
| Main thread | Không freeze rõ rệt |
| Data accuracy | Không bỏ sót conflict |
| Browser | Chrome và Edge Desktop |

Các chỉ tiêu phải được đo trên môi trường thực tế và ghi rõ điều kiện đo.

Không tuyên bố đạt hiệu năng nếu chưa benchmark.

Ứng dụng phải tiếp tục thực hiện được nghiệp vụ cục bộ khi trang đã tải xong và mất kết nối Internet.

Không yêu cầu hỗ trợ offline reload nếu chưa triển khai Service Worker.

Không gửi Dataset, Plan hoặc dữ liệu học tập đến dịch vụ bên ngoài.

---

## 21. ENGINEERING QUALITY RULES

### Do

- Sử dụng strict TypeScript.
- Sử dụng pure functions cho Domain Engines.
- Viết unit test cho nghiệp vụ quan trọng.
- Tách UI và Business Logic.
- Xử lý error states rõ ràng.
- Sử dụng stable IDs.
- Tận dụng repository và selectors.
- Đảm bảo dữ liệu nhất quán.
- Kiểm soát race conditions.
- Kiểm thử regression sau khi sửa lỗi.
- Ghi chú các đoạn thuật toán phức tạp.
- Ưu tiên source code dễ đọc và bảo trì.

### Do Not

- Không hardcode dữ liệu của học kỳ 20262.
- Không sử dụng mock data thay cho implementation thật trong production.
- Không tạo nút chức năng không hoạt động.
- Không tạo placeholder cho chức năng đã cam kết hoàn thành.
- Không bỏ qua lỗi TypeScript bằng `any`, `@ts-ignore` tùy tiện.
- Không disable test chỉ để pipeline thành công.
- Không lặp lại business logic ở nhiều component.
- Không lưu Calendar Cells vào database.
- Không phát hiện trùng lịch bằng màu sắc hoặc DOM.
- Không sử dụng khoảng giờ nguyên để thay thế interval chính xác theo phút.
- Không sử dụng AI cho thuật toán CSP.
- Không over-engineer.
- Không thay đổi phạm vi dự án khi chưa có căn cứ.
- Không báo cáo thành công đối với chức năng chưa kiểm chứng.

---

## 22. QUALITY GATE PROTOCOL

Sau mỗi Phase, Orchestrator phải thực hiện:

```text
Implementation
      ↓
TypeScript Check
      ↓
Lint
      ↓
Relevant Unit Tests
      ↓
Relevant Integration Tests
      ↓
Code Review
      ↓
Fix Issues
      ↓
Regression Tests
      ↓
Acceptance Verification
      ↓
Update Progress
```

Cuối dự án chạy tối thiểu:

```bash
npm run typecheck
npm run lint
npm run test
npm run test:e2e
npm run build
```

Tạo hoặc điều chỉnh các scripts để phù hợp với toolchain thực tế.

Nếu một Quality Gate thất bại:

1. Xác định nguyên nhân gốc.
2. Sửa implementation.
3. Chạy lại kiểm thử liên quan.
4. Chạy regression tests.
5. Chỉ tiếp tục khi lỗi đã được xử lý hoặc được ghi nhận rõ là blocker ngoài khả năng kiểm soát.

Không được đánh dấu Phase COMPLETED chỉ vì đã viết xong code.

---

## 23. DEFINITION OF DONE

Dự án chỉ được coi là hoàn thành khi:

- [ ] Project chạy được từ source code.
- [ ] Import được JSON Dataset.
- [ ] Validate dữ liệu chính xác.
- [ ] Quản lý được nhiều Dataset.
- [ ] IndexedDB hoạt động ổn định.
- [ ] Cấu hình được bảng ánh xạ tiết học.
- [ ] Calendar hiển thị đúng toàn bộ học kỳ.
- [ ] Ba Calendar Layout Mode hoạt động.
- [ ] Hai Table Display Mode hoạt động.
- [ ] Các cột dữ liệu nguồn được hiển thị đầy đủ.
- [ ] Filter, Sorting và Search hoạt động.
- [ ] Selection hoạt động chính xác.
- [ ] Tự động thay thế nhóm cùng học phần.
- [ ] Lịch được tô xanh khi lựa chọn.
- [ ] Chỉ thời gian thực sự trùng được tô đỏ.
- [ ] Tooltip và Popover hoạt động.
- [ ] Table và Calendar đồng bộ hai chiều.
- [ ] Hover Preview hoạt động.
- [ ] Quản lý được nhiều Schedule Plan.
- [ ] Auto Save hoạt động.
- [ ] Undo/Redo hoạt động.
- [ ] So sánh Plan hoạt động.
- [ ] Auto Scheduling tìm kiếm được các phương án hợp lệ.
- [ ] Ranking Engine hoạt động.
- [ ] Web Worker hoạt động.
- [ ] Candidate Preview không ghi đè Plan hiện tại.
- [ ] Reload không làm mất dữ liệu.
- [ ] TypeScript Check thành công.
- [ ] Lint thành công.
- [ ] Unit Tests thành công.
- [ ] Integration Tests thành công.
- [ ] Mandatory E2E Tests thành công.
- [ ] Production Build thành công.
- [ ] README hoàn chỉnh.
- [ ] Không có lỗi Browser Console nghiêm trọng.
- [ ] Không có chức năng cam kết nào chỉ tồn tại dưới dạng placeholder.

Nếu thiếu dữ liệu nghiệp vụ thực tế như Period Profile, vẫn phải hoàn thành và kiểm thử chức năng tương ứng bằng fixture, đồng thời báo cáo rõ phần cần người dùng cấu hình trước khi sử dụng Dataset thực tế.

---

## 24. FINAL DELIVERY REPORT

Sau khi triển khai, cung cấp báo cáo:

### A. Implementation Summary

- Các module đã hoàn thành.
- Các Phase đã hoàn thành.
- Các chức năng đã triển khai.
- Các quyết định kiến trúc quan trọng.
- Các thay đổi so với kế hoạch ban đầu.

### B. Validation Results

| Validation | Status | Evidence |
|---|---|---|
| TypeScript | PASS/FAIL | Actual result |
| ESLint | PASS/FAIL | Actual result |
| Unit Tests | PASS/FAIL | Passed/Failed count |
| Integration Tests | PASS/FAIL | Passed/Failed count |
| E2E Tests | PASS/FAIL | Passed/Failed count |
| Production Build | PASS/FAIL | Actual result |
| Browser Verification | PASS/FAIL | Actual result |

### C. Performance Report

- Dataset Import Time.
- Selection Update Time.
- Filtering Time.
- Auto Scheduling Time.
- Số tổ hợp được duyệt.
- Số nhánh bị prune.
- Số phương án hợp lệ.
- Peak memory nếu có thể đo.
- Môi trường benchmark.

### D. Run Instructions

Hướng dẫn chính xác các lệnh để người dùng:

- Cài dependencies.
- Khởi động Development Server.
- Chạy Unit Tests.
- Chạy E2E Tests.
- Build Production.
- Preview Production Build.

### E. Remaining Issues

Liệt kê trung thực:

- Blockers.
- Known limitations.
- Unverified requirements.
- Thông tin nghiệp vụ cần bổ sung.
- Các tính năng chưa hoàn thành nếu có.

Không tuyên bố 100% hoàn thành nếu chưa đáp ứng Definition of Done.

---

## 25. EXECUTION DIRECTIVE

Bắt đầu thực hiện ngay.

1. Khảo sát workspace hiện tại.
2. Kiểm tra source code, dữ liệu và tài liệu hiện có.
3. Tạo Master Plan và Implementation Progress.
4. Xác định dependency và phân chia Agent/Task.
5. Thực hiện tuần tự hoặc song song các Phase phù hợp.
6. Tích hợp các module.
7. Kiểm thử bằng dữ liệu thực tế nếu có.
8. Chạy toàn bộ Quality Gates.
9. Thực hiện Browser Verification và E2E Testing.
10. Review và sửa lỗi.
11. Chạy Regression Tests.
12. Hoàn thiện tài liệu và báo cáo bàn giao.

**Do not stop at planning.**

**Do not stop at scaffolding.**

**Do not stop after generating code.**

**Do not stop after an individual Phase.**

**Do not mark unverified work as completed.**

**Execute the project end-to-end until all achievable requirements and Definition of Done are satisfied.**