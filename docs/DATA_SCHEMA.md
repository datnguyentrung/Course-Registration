# DATA SCHEMA — Course Schedule Planner

## 1. Dataset File Contract (`.dataset.json`)
Đã đối chiếu trực tiếp với `references/ptit-20262.dataset.json`:
- `schemaVersion`: `1`
- `dataset`: `{ id, name, semesterCode, timezone, startDate, endDate, dateRangeSource?, sourceFile? }`
- `periodDefinitions`: `PeriodDefinition[] | null`
- `subjects`: `Array<{ code, name, credits }>`
- `groups`: `Array<CourseGroup>`
  - `id`, `subjectCode`, `group`, `subgroup: string | null`, `className: string | null`, `sourceG: unknown`, `sourceH: unknown`, `roomText: string | null`, `locationText: string | null`, `sourceRow?: number`, `scheduleRules: ScheduleRule[]`
- `ScheduleRule`:
  - `id`, `weekday` (ISO 1..7), `periodStart` (>=1), `periodEnd` (>=periodStart), `teacher: string | null`, `startDate` (`YYYY-MM-DD`), `endDate` (`YYYY-MM-DD`), `recurrence: 'ONCE' | 'WEEKLY'`, `type: 'UNSPECIFIED' | 'THEORY' | 'PRACTICE' | 'LAB' | 'EXAM'`, `sourceRow?: number`, `rawText?: string`, `exceptionDates?: string[]`

## 2. Validation Rules
- Kiểm tra `schemaVersion === 1`.
- Kiểm tra tính duy nhất của `subject.code`, `group.id`, `rule.id`.
- Kiểm tra mọi `group.subjectCode` đều tồn tại trong `subjects`.
- Kiểm tra ngày hợp lệ theo lịch thực tế (`YYYY-MM-DD`, từ chối ngày không tồn tại như `2027-02-30`) và `startDate <= endDate`.
- Kiểm tra `weekday` trong `[1, 7]`, `periodStart >= 1`, `periodEnd >= periodStart`, `credits > 0`.
- Phát hiện trùng lặp `ScheduleRule` trong cùng `CourseGroup` (warning) và lịch nằm ngoài phạm vi `dataset.startDate..dataset.endDate` (warning).
- Cảnh báo nếu `periodDefinitions === null`.
- Không âm thầm loại bỏ bản ghi lỗi; mọi lỗi/cảnh báo trả về `{ code, field, location, message }`.

## 3. IndexedDB Schema (Dexie v1)
- `datasets`: `'id, semesterCode, updatedAt'`
- `subjects`: `'[datasetId+code], datasetId'`
- `courseGroups`: `'[datasetId+id], datasetId, [datasetId+subjectCode]'`
- `scheduleRules`: `'[datasetId+id], datasetId, [datasetId+groupId]'`
- `periodProfiles`: `'id'`
- `schedulePlans`: `'id, datasetId, updatedAt'`
- `preferences`: `'datasetId'`
- `appSettings`: `'key'`
