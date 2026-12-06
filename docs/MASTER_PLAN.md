# MASTER PLAN — Course Schedule Planner

## 1. Mục tiêu dự án
Xây dựng ứng dụng Web Frontend **Course Schedule Planner** chạy hoàn toàn trên trình duyệt (không backend, không AI/LLM), hỗ trợ sinh viên import `.dataset.json`, cấu hình bảng ánh xạ tiết học, xem lịch toàn học kỳ, phát hiện trùng lịch chính xác đến từng phút, quản lý và so sánh nhiều phương án đăng ký, và tự động tìm kiếm/xếp hạng tổ hợp lịch học hợp lệ qua Web Worker.

## 2. Lộ trình triển khai (Phase 0 → Phase 12)
| Phase | Tên Phase | Phụ thuộc | Quality Gate |
|---|---|---|---|
| Phase 0 | Discovery & Planning | - | Tài liệu kiến trúc, schema, rules, algorithms, test plan, progress log |
| Phase 1 | Project Foundation | Phase 0 | `typecheck`, `lint`, `build`, `test` (smoke) |
| Phase 2 | Domain Models & Schema | Phase 1 | Validate `ptit-20262.dataset.json`, reject invalid, unit tests pass |
| Phase 3 | Database & Import | Phase 2 | Dexie transactions, reload persistence, cascade delete, integration tests |
| Phase 4 | Workspace & Design System | Phase 1 | Desktop 100vh layout, 2 independent scroll panes, ResizablePanel |
| Phase 5 | Schedule Normalization | Phase 2, 3, 4 | Recurrence, Period Engine, Period Profile Editor, no hardcoded hours |
| Phase 6 | Semester Schedule Grid | Phase 4, 5 | 3 layout modes, zoom, minute-accurate blocks, blue separators, tooltip/popover |
| Phase 7 | Course Data Table | Phase 4, 5 | TanStack Table, Flat/Hierarchical, filters, pinning, resize, reorder, persist config |
| Phase 8 | Selection & Conflict | Phase 6, 7 | BR-01..BR-18, sweep-line occupancy, green/red segments, hover preview, 2-way sync |
| Phase 9 | Schedule Plan Management | Phase 8 | Plan CRUD, race-safe Auto Save, Undo/Redo, Lock groups, Plan Comparison |
| Phase 10 | Automatic Scheduling | Phase 5, 8, 9 | CSP Backtracking + Conflict Matrix + Forward Checking, Ranking, Web Worker, brute-force oracle |
| Phase 11 | Integration & Optimization | Phase 6-10 | Performance benchmarks, memoization, a11y, keyboard navigation, race-condition audit |
| Phase 12 | E2E, Review & Delivery | Phase 11 | 36 Playwright E2E scenarios, browser console check, production build, Final Delivery Report |
