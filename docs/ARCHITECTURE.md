# ARCHITECTURE — Course Schedule Planner

## 1. Kiến trúc tổng thể
Ứng dụng sử dụng **Feature-based Architecture** kết hợp **Pure Core Domain Layer**:

```text
UI Components (React + SCSS Modules)
       ↓
Feature / Application Logic & Zustand Stores
       ↓
Pure Domain Models, Schemas & Engines (Zero React/Dexie/Zustand deps)
       ↓
Repositories (Dexie.js / IndexedDB) & Web Worker
```

## 2. Cấu trúc thư mục
- `src/app/`: `App.tsx`, `layouts/`, `providers/`, `router/`
- `src/pages/`: `workspace/`, `datasets/`, `plans/`, `settings/`
- `src/features/`: `dataset-import/`, `dataset-management/`, `schedule-grid/`, `course-table/`, `course-selection/`, `conflict-detection/`, `plan-management/`, `plan-comparison/`, `auto-scheduling/`
- `src/domain/`: `models/`, `schemas/`, `constants/`, `types/`, `engines/` (`date.utils.ts`, `period.engine.ts`, `recurrence.engine.ts`, `occupancy.engine.ts`, `conflict.engine.ts`, `ranking.engine.ts`, `scheduling.engine.ts`)
- `src/database/`: `database.ts`, `repositories/`
- `src/stores/`: `workspace.store.ts`, `selection.store.ts`, `ui.store.ts`
- `src/workers/`: `auto-schedule.worker.ts`, `auto-schedule.protocol.ts`
- `src/shared/`: `components/`, `hooks/`, `utils/`, `types/`
- `src/styles/`: `_tokens.scss`, `_mixins.scss`, `global.scss`

## 3. Ràng buộc kiến trúc
1. Domain Layer thuần TypeScript, không import React, Zustand hoặc Dexie.
2. Không lưu dữ liệu dẫn xuất (calendar cells, occupancy segments, conflict results, ranking scores) vào IndexedDB.
3. Mọi dữ liệu học kỳ được phân vùng theo `datasetId`.
4. Hover preview state tách biệt khỏi selection state để tránh re-render toàn workspace.
5. Auto Save sử dụng hàng đợi ghi tuần tự theo `planId` kết hợp revision counter để loại bỏ race condition.
6. Web Worker sử dụng `runId` duy nhất để loại bỏ kết quả cũ.
