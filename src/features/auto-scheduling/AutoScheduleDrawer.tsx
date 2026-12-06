import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Eye, Play, Save, Sparkles, Square, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { clsx } from 'clsx';
import { ISO_WEEKDAYS } from '../../domain/constants/schedule.constants';
import { matchesTeacherTerm } from '../../domain/engines/text.utils';
import type {
  AutoScheduleProgress,
  AutoScheduleResult,
  CandidatePlan,
  CriterionKey,
  RankingPreferences,
  TimeWindow,
} from '../../domain/models';
import { Badge, Button } from '../../shared/components';
import { formatDurationMinutes, hhmmToMinutes, minutesToHHmm } from '../../shared/utils/time.utils';
import { useSelectionStore } from '../../stores/selection.store';
import { useUiStore } from '../../stores/ui.store';
import { useWorkspaceStore } from '../../stores/workspace.store';
import type {
  AutoScheduleWorkerRequest,
  AutoScheduleWorkerResponse,
} from '../../workers/auto-schedule.protocol';
import styles from './AutoScheduleDrawer.module.scss';

export function AutoScheduleDrawer() {
  const open = useUiStore((s) => s.autoScheduleDrawerOpen);
  const setOpen = useUiStore((s) => s.setAutoScheduleDrawerOpen);
  const setPreviewCandidateGroupIds = useUiStore((s) => s.setPreviewCandidateGroupIds);

  const activeDataset = useWorkspaceStore((s) => s.activeDataset);
  const periodProfiles = useWorkspaceStore((s) => s.periodProfiles);
  const activePeriodProfileId = useWorkspaceStore((s) => s.activePeriodProfileId);
  const missingPeriods = useWorkspaceStore((s) => s.missingPeriods);
  const rankingPreferences = useWorkspaceStore((s) => s.rankingPreferences);
  const updateRankingPreferences = useWorkspaceStore((s) => s.updateRankingPreferences);
  const createNewPlan = useWorkspaceStore((s) => s.createNewPlan);

  const lockedGroupIds = useSelectionStore((s) => s.lockedGroupIds);
  const replaceSelection = useSelectionStore((s) => s.replaceSelection);

  const [tab, setTab] = useState<'CONSTRAINTS' | 'WEIGHTS' | 'RESULTS'>('CONSTRAINTS');
  const [requiredSubjects, setRequiredSubjects] = useState<string[]>([]);
  const [forbiddenWeekdays, setForbiddenWeekdays] = useState<number[]>([]);
  const [forbiddenWindows, setForbiddenWindows] = useState<TimeWindow[]>([]);
  const [winDay, setWinDay] = useState<string>('ALL');
  const [winStart, setWinStart] = useState('07:00');
  const [winEnd, setWinEnd] = useState('09:00');
  const [topK, setTopK] = useState<number>(20);
  const [teacherInput, setTeacherInput] = useState('');
  const [forbiddenTeacherInput, setForbiddenTeacherInput] = useState('');
  const [localPrefs, setLocalPrefs] = useState<RankingPreferences>(rankingPreferences);

  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<AutoScheduleProgress | null>(null);
  const [result, setResult] = useState<AutoScheduleResult | null>(null);
  const [syncedDatasetId, setSyncedDatasetId] = useState<string | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const activeRunIdRef = useRef<string | null>(null);

  const currentDatasetId = activeDataset?.dataset.id ?? null;
  if (currentDatasetId !== syncedDatasetId) {
    setSyncedDatasetId(currentDatasetId);
    setRequiredSubjects(activeDataset?.subjects.map((s) => s.code) ?? []);
    setResult(null);
    setProgress(null);
  }

  const [syncedPrefs, setSyncedPrefs] = useState(rankingPreferences);
  if (rankingPreferences !== syncedPrefs) {
    setSyncedPrefs(rankingPreferences);
    setLocalPrefs(rankingPreferences);
    setTeacherInput(rankingPreferences.preferredTeachers.join(', '));
    setForbiddenTeacherInput((rankingPreferences.forbiddenTeachers ?? []).join(', '));
  }

  const availableTeachers = useMemo(() => {
    if (!activeDataset) return [];
    const set = new Set<string>();
    for (const g of activeDataset.groups) {
      for (const r of g.scheduleRules) {
        const t = r.teacher?.trim();
        if (t) set.add(t);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [activeDataset]);

  const groupTeachersMap = useMemo(() => {
    const map = new Map<string, string>();
    if (!activeDataset) return map;
    for (const g of activeDataset.groups) {
      const ts = Array.from(
        new Set(
          g.scheduleRules
            .map((r) => r.teacher?.trim())
            .filter((t): t is string => Boolean(t)),
        ),
      );
      if (ts.length > 0) map.set(g.id, ts.join(', '));
    }
    return map;
  }, [activeDataset]);

  const parseCommaList = (raw: string) =>
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const matchedForbiddenSummary = useMemo(() => {
    if (!activeDataset) return { teachers: [] as string[], groupCount: 0 };
    const terms = parseCommaList(forbiddenTeacherInput);
    if (terms.length === 0) return { teachers: [] as string[], groupCount: 0 };
    const matchedTeachers = availableTeachers.filter((t) => matchesTeacherTerm(t, terms));
    const groupCount = activeDataset.groups.filter((g) =>
      g.scheduleRules.some((r) => r.teacher && matchesTeacherTerm(r.teacher, terms)),
    ).length;
    return { teachers: matchedTeachers, groupCount };
  }, [activeDataset, availableTeachers, forbiddenTeacherInput]);

  const toggleForbiddenTeacherChip = (teacher: string) => {
    const current = parseCommaList(forbiddenTeacherInput);
    const exists = current.some((t) => t.toLowerCase() === teacher.toLowerCase());
    const next = exists
      ? current.filter((t) => t.toLowerCase() !== teacher.toLowerCase())
      : [...current, teacher];
    setForbiddenTeacherInput(next.join(', '));
  };

  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  if (!open || !activeDataset) return null;

  const activeProfile = periodProfiles.find((p) => p.id === activePeriodProfileId) ?? null;
  const canRun = missingPeriods.length === 0 && activeProfile !== null && requiredSubjects.length > 0;

  const createFreshWorker = () => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    const w = new Worker(
      new URL('../../workers/auto-schedule.worker.ts', import.meta.url),
      { type: 'module' },
    );
    w.onmessage = (event: MessageEvent<AutoScheduleWorkerResponse>) => {
      const msg = event.data;
      if (msg.type === 'PROGRESS') {
        if (msg.payload.runId !== activeRunIdRef.current) return;
        setProgress(msg.payload);
      } else if (msg.type === 'RESULT') {
        if (msg.payload.runId !== activeRunIdRef.current) return;
        setRunning(false);
        setResult(msg.payload);
        setTab('RESULTS');
      } else if (msg.type === 'ERROR') {
        if (msg.runId !== activeRunIdRef.current) return;
        setRunning(false);
        toast.error(msg.message);
      }
    };
    workerRef.current = w;
    return w;
  };

  const handleStart = async () => {
    if (!activeProfile || missingPeriods.length > 0) {
      toast.error('Vui lòng cấu hình đầy đủ bảng tiết học trước khi xếp lịch tự động.');
      return;
    }

    const teachers = parseCommaList(teacherInput);
    const forbiddenTeachers = parseCommaList(forbiddenTeacherInput);
    const updatedPrefs: RankingPreferences = {
      ...localPrefs,
      preferredTeachers: teachers,
      forbiddenTeachers,
    };
    await updateRankingPreferences(updatedPrefs);

    const runId = `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    activeRunIdRef.current = runId;
    setRunning(true);
    setProgress(null);
    setResult(null);
    setTab('RESULTS');

    const worker = createFreshWorker();
    const req: AutoScheduleWorkerRequest = {
      type: 'START',
      payload: {
        runId,
        subjects: activeDataset.subjects,
        groups: activeDataset.groups,
        periodProfile: activeProfile,
        datasetRange: {
          startDate: activeDataset.dataset.startDate,
          endDate: activeDataset.dataset.endDate,
        },
        constraints: {
          requiredSubjectCodes: requiredSubjects,
          lockedGroupIds,
          forbiddenWeekdays,
          forbiddenTimeWindows: forbiddenWindows,
          forbiddenTeachers,
        },
        preferences: updatedPrefs,
        topK,
      },
    };
    worker.postMessage(req);
  };

  const handleCancel = () => {
    if (!running || !activeRunIdRef.current || !workerRef.current) return;
    const cancelReq: AutoScheduleWorkerRequest = {
      type: 'CANCEL',
      runId: activeRunIdRef.current,
    };
    workerRef.current.postMessage(cancelReq);
  };

  const handleApplyCandidate = (cand: CandidatePlan) => {
    setPreviewCandidateGroupIds(null);
    replaceSelection(cand.selectionMap);
    toast.success(`Đã áp dụng phương án #${cand.rank} vào phương án hiện tại.`);
  };

  const handleSaveAsNewPlan = async (cand: CandidatePlan) => {
    setPreviewCandidateGroupIds(null);
    const plan = await createNewPlan(
      `Gợi ý #${cand.rank} (${cand.finalScore}đ)`,
      cand.groupIds,
      lockedGroupIds,
    );
    if (plan) {
      toast.success(`Đã lưu thành phương án mới "${plan.name}".`);
    }
  };

  const WEIGHT_ITEMS: { key: CriterionKey; label: string }[] = [
    { key: 'attendanceDays', label: 'Ít ngày phải đi học' },
    { key: 'idleMinutes', label: 'Ít thời gian chờ giữa các môn' },
    { key: 'weekendDays', label: 'Hạn chế học cuối tuần' },
    { key: 'earlyStudy', label: 'Hạn chế học quá sớm' },
    { key: 'lateStudy', label: 'Hạn chế học buổi tối' },
    { key: 'preferredTeacher', label: 'Giảng viên ưu tiên' },
    { key: 'campusTransitions', label: 'Hạn chế đổi cơ sở' },
  ];

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label="Tự động xếp lịch"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className={styles.drawer} data-testid="auto-schedule-drawer">
        <div className={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={17} color="#A52629" />
            <h2 className={styles.title}>Tự động xếp lịch (CSP)</h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Đóng"
            style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        <div className={styles.tabs}>
          <button
            type="button"
            className={clsx(styles.tabBtn, tab === 'CONSTRAINTS' && styles.tabActive)}
            onClick={() => setTab('CONSTRAINTS')}
            data-testid="auto-tab-constraints"
          >
            Ràng buộc cứng
          </button>
          <button
            type="button"
            className={clsx(styles.tabBtn, tab === 'WEIGHTS' && styles.tabActive)}
            onClick={() => setTab('WEIGHTS')}
            data-testid="auto-tab-weights"
          >
            Trọng số xếp hạng
          </button>
          <button
            type="button"
            className={clsx(styles.tabBtn, tab === 'RESULTS' && styles.tabActive)}
            onClick={() => setTab('RESULTS')}
            data-testid="auto-tab-results"
          >
            Kết quả {result ? `(${result.candidates.length})` : ''}
          </button>
        </div>

        <div className={styles.body}>
          {missingPeriods.length > 0 ? (
            <div
              style={{
                padding: 10,
                backgroundColor: '#FFFBEB',
                border: '1px solid #FDE68A',
                borderRadius: 6,
                fontSize: 12,
                color: '#92400E',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertTriangle size={15} /> Thiếu giờ tiết học ({missingPeriods.join(', ')}).
              </span>
              <Link to="/settings" onClick={() => setOpen(false)}>
                <Button size="sm" variant="primary">
                  Cấu hình ngay
                </Button>
              </Link>
            </div>
          ) : null}

          {tab === 'CONSTRAINTS' ? (
            <>
              <div className={styles.section}>
                <div className={styles.sectionTitle}>
                  Học phần bắt buộc ({requiredSubjects.length}/{activeDataset.subjects.length})
                </div>
                <div className={styles.checkGrid}>
                  {activeDataset.subjects.map((s) => {
                    const checked = requiredSubjects.includes(s.code);
                    return (
                      <label key={s.code} className={styles.checkLabel}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) setRequiredSubjects((p) => [...p, s.code]);
                            else setRequiredSubjects((p) => p.filter((c) => c !== s.code));
                          }}
                        />
                        <span>
                          {s.code} – {s.name}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className={styles.section}>
                <div className={styles.sectionTitle}>
                  Nhóm đang khóa ({lockedGroupIds.length})
                </div>
                {lockedGroupIds.length === 0 ? (
                  <span style={{ fontSize: 12, color: '#64748B' }}>
                    Chưa khóa nhóm nào. Bạn có thể bấm biểu tượng ổ khóa trên bảng học phần.
                  </span>
                ) : (
                  <div className={styles.checkGrid}>
                    {lockedGroupIds.map((gid) => (
                      <Badge key={gid} variant="primary">
                        {gid}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className={styles.section}>
                <div className={styles.sectionTitle}>Ngày cấm học</div>
                <div className={styles.checkGrid}>
                  {ISO_WEEKDAYS.map((wd) => {
                    const checked = forbiddenWeekdays.includes(wd.value);
                    return (
                      <label key={wd.value} className={styles.checkLabel}>
                        <input
                          type="checkbox"
                          checked={checked}
                          data-testid={`forbid-weekday-${wd.value}`}
                          onChange={(e) => {
                            if (e.target.checked) setForbiddenWeekdays((p) => [...p, wd.value]);
                            else setForbiddenWeekdays((p) => p.filter((v) => v !== wd.value));
                          }}
                        />
                        <span>{wd.fullLabel}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className={styles.section}>
                <div className={styles.sectionTitle}>Khung giờ cấm</div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                  <select
                    className={styles.input}
                    value={winDay}
                    onChange={(e) => setWinDay(e.target.value)}
                  >
                    <option value="ALL">Mọi ngày</option>
                    {ISO_WEEKDAYS.map((w) => (
                      <option key={w.value} value={String(w.value)}>
                        {w.fullLabel}
                      </option>
                    ))}
                  </select>
                  <input
                    className={styles.input}
                    style={{ width: 68 }}
                    value={winStart}
                    onChange={(e) => setWinStart(e.target.value)}
                  />
                  <span>–</span>
                  <input
                    className={styles.input}
                    style={{ width: 68 }}
                    value={winEnd}
                    onChange={(e) => setWinEnd(e.target.value)}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      const s = hhmmToMinutes(winStart);
                      const e = hhmmToMinutes(winEnd);
                      if (s === null || e === null || s >= e) {
                        toast.error('Khung giờ cấm không hợp lệ.');
                        return;
                      }
                      setForbiddenWindows((p) => [
                        ...p,
                        {
                          weekday: winDay === 'ALL' ? null : Number(winDay),
                          startMinute: s,
                          endMinute: e,
                        },
                      ]);
                    }}
                  >
                    + Thêm
                  </Button>
                </div>
                {forbiddenWindows.map((w, idx) => (
                  <div
                    key={idx}
                    style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}
                  >
                    <span>
                      {w.weekday === null ? 'Mọi ngày' : `Thứ ${w.weekday + 1}`} ·{' '}
                      {minutesToHHmm(w.startMinute)}–{minutesToHHmm(w.endMinute)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setForbiddenWindows((p) => p.filter((_, i) => i !== idx))
                      }
                      style={{ border: 'none', background: 'transparent', color: '#EF4444', cursor: 'pointer' }}
                    >
                      Xóa
                    </button>
                  </div>
                ))}
              </div>

              <div className={styles.section}>
                <div className={styles.sectionTitle}>
                  Giảng viên muốn né (ràng buộc cứng, cách nhau dấu phẩy)
                </div>
                <input
                  className={styles.input}
                  placeholder="VD: Đ.N.Phong, T.T.V.Anh"
                  value={forbiddenTeacherInput}
                  onChange={(e) => setForbiddenTeacherInput(e.target.value)}
                  data-testid="forbidden-teachers-input"
                />
                {availableTeachers.length > 0 ? (
                  <div className={styles.checkGrid}>
                    {availableTeachers.map((t) => {
                      const active = parseCommaList(forbiddenTeacherInput).some(
                        (item) => item.toLowerCase() === t.toLowerCase(),
                      );
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => toggleForbiddenTeacherChip(t)}
                          style={{
                            padding: '3px 8px',
                            fontSize: 11,
                            borderRadius: 4,
                            border: active ? '1px solid #A52629' : '1px solid #CBD5E1',
                            backgroundColor: active ? '#FEF2F2' : '#F8FAFC',
                            color: active ? '#A52629' : '#475569',
                            fontWeight: active ? 600 : 400,
                            cursor: 'pointer',
                          }}
                        >
                          {active ? `✕ ${t}` : t}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
                {matchedForbiddenSummary.teachers.length > 0 ? (
                  <div style={{ fontSize: 11, color: '#B91C1C', fontWeight: 500 }}>
                    Đang loại trừ {matchedForbiddenSummary.groupCount} nhóm của:{' '}
                    {matchedForbiddenSummary.teachers.join(', ')}
                  </div>
                ) : null}
              </div>
            </>
          ) : null}

          {tab === 'WEIGHTS' ? (
            <>
              <div className={styles.section}>
                <div className={styles.sectionTitle}>Trọng số tiêu chí (tự động chuẩn hóa)</div>
                {WEIGHT_ITEMS.map((item) => (
                  <div key={item.key} className={styles.weightRow}>
                    <label>{item.label}</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      className={styles.input}
                      data-testid={`weight-input-${item.key}`}
                      value={localPrefs.weights[item.key]}
                      onChange={(e) =>
                        setLocalPrefs((p) => ({
                          ...p,
                          weights: {
                            ...p.weights,
                            [item.key]: Math.max(0, Number(e.target.value) || 0),
                          },
                        }))
                      }
                    />
                  </div>
                ))}
              </div>

              <div className={styles.section}>
                <div className={styles.sectionTitle}>Giảng viên ưu tiên (cách nhau dấu phẩy)</div>
                <input
                  className={styles.input}
                  placeholder="VD: Đ.N.Phong, T.T.V.Anh"
                  value={teacherInput}
                  onChange={(e) => setTeacherInput(e.target.value)}
                />
              </div>

              <div className={styles.section}>
                <div className={styles.sectionTitle}>
                  Giảng viên muốn né (ràng buộc cứng, cách nhau dấu phẩy)
                </div>
                <input
                  className={styles.input}
                  placeholder="VD: Đ.N.Phong, T.T.V.Anh"
                  value={forbiddenTeacherInput}
                  onChange={(e) => setForbiddenTeacherInput(e.target.value)}
                />
                {matchedForbiddenSummary.teachers.length > 0 ? (
                  <div style={{ fontSize: 11, color: '#B91C1C', fontWeight: 500 }}>
                    Đang loại trừ {matchedForbiddenSummary.groupCount} nhóm của:{' '}
                    {matchedForbiddenSummary.teachers.join(', ')}
                  </div>
                ) : null}
              </div>

              <div className={styles.section}>
                <div className={styles.sectionTitle}>Số phương án Top-K hiển thị</div>
                <select
                  className={styles.input}
                  value={topK}
                  onChange={(e) => setTopK(Number(e.target.value))}
                >
                  <option value={10}>Top 10</option>
                  <option value={20}>Top 20 (Mặc định)</option>
                  <option value={50}>Top 50</option>
                  <option value={100}>Top 100</option>
                </select>
                {matchedForbiddenSummary.teachers.length > 0 ? (
                  <div style={{ fontSize: 11, color: '#B91C1C', fontWeight: 500 }}>
                    Đang loại trừ {matchedForbiddenSummary.groupCount} nhóm của:{' '}
                    {matchedForbiddenSummary.teachers.join(', ')}
                  </div>
                ) : null}
              </div>
            </>
          ) : null}

          {tab === 'RESULTS' ? (
            <>
              {running ? (
                <div
                  style={{
                    padding: 14,
                    border: '1px solid #BFDBFE',
                    backgroundColor: '#EFF6FF',
                    borderRadius: 8,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                  data-testid="auto-schedule-progress"
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>Đang tìm kiếm tổ hợp lịch hợp lệ...</strong>
                    <Button size="sm" variant="danger" onClick={handleCancel} data-testid="cancel-auto-schedule-btn">
                      <Square size={12} /> Hủy tìm kiếm
                    </Button>
                  </div>
                  {progress ? (
                    <div style={{ fontSize: 12 }}>
                      Đã duyệt: {progress.exploredNodes} nhánh · Cắt tỉa: {progress.prunedBranches}{' '}
                      · Hợp lệ: {progress.validSolutionsFound} ({progress.elapsedMs}ms)
                    </div>
                  ) : null}
                </div>
              ) : null}

              {result ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                    <Badge
                      variant={
                        result.status === 'COMPLETED_EXHAUSTIVE'
                          ? 'success'
                          : result.status === 'NO_SOLUTION'
                            ? 'danger'
                            : 'warning'
                      }
                      data-testid="auto-schedule-status"
                    >
                      {result.status === 'COMPLETED_EXHAUSTIVE'
                        ? 'Đã duyệt toàn bộ không gian tìm kiếm'
                        : result.status === 'CANCELLED'
                          ? 'Đã hủy (kết quả chưa đầy đủ)'
                          : result.status === 'LIMIT_REACHED'
                            ? 'Đạt giới hạn duyệt (chưa đầy đủ)'
                            : 'Không có lời giải hợp lệ'}
                    </Badge>
                    <span style={{ color: '#64748B' }}>
                      {result.stats.validSolutionsFound} phương án · {result.stats.elapsedMs}ms
                    </span>
                  </div>

                  {result.diagnosis ? (
                    <div
                      style={{
                        padding: 12,
                        border: '1px solid #FECACA',
                        backgroundColor: '#FEF2F2',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                      data-testid="no-solution-diagnosis"
                    >
                      <div style={{ fontWeight: 700, color: '#B91C1C', marginBottom: 6 }}>
                        {result.diagnosis.summary}
                      </div>
                      {result.diagnosis.verifiedCauses.map((c, i) => (
                        <div key={i}>• {c}</div>
                      ))}
                      <div style={{ marginTop: 8, fontWeight: 600 }}>Đề xuất nới lỏng:</div>
                      {result.diagnosis.suggestions.map((s, i) => (
                        <div key={i}>– {s}</div>
                      ))}
                    </div>
                  ) : null}

                  {result.candidates.map((cand) => (
                    <div
                      key={cand.rank}
                      className={styles.candidateCard}
                      data-testid={`candidate-card-${cand.rank}`}
                    >
                      <div className={styles.candidateHeader}>
                        <strong>Phương án #{cand.rank}</strong>
                        <Badge variant="primary">{cand.finalScore} điểm</Badge>
                      </div>
                      <div style={{ fontSize: 12, color: '#475569' }}>
                        {cand.subjectCount} môn · {cand.totalCredits} TC · {cand.attendanceDays}{' '}
                        ngày học · Chờ {formatDurationMinutes(cand.totalIdleMinutes)} · Cuối tuần:{' '}
                        {cand.weekendAttendanceDays} ngày
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {cand.groupIds.map((gid) => {
                          const teacherLabel = groupTeachersMap.get(gid);
                          return (
                            <Badge key={gid} variant="neutral">
                              {gid}
                              {teacherLabel ? ` · ${teacherLabel}` : ''}
                            </Badge>
                          );
                        })}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: 11, color: '#64748B' }}>
                        {cand.criteria.map((c) => (
                          <span key={c.key} title={c.unavailableReason}>
                            {c.label}:{' '}
                            <strong>{c.available && c.score !== null ? `${c.score}đ` : 'N/A'}</strong>
                          </span>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setPreviewCandidateGroupIds(cand.groupIds)}
                          data-testid={`preview-candidate-${cand.rank}`}
                        >
                          <Eye size={13} /> Xem trước
                        </Button>
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => handleApplyCandidate(cand)}
                          data-testid={`apply-candidate-${cand.rank}`}
                        >
                          Áp dụng
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleSaveAsNewPlan(cand)}
                          data-testid={`save-candidate-plan-${cand.rank}`}
                        >
                          <Save size={13} /> Lưu thành Plan mới
                        </Button>
                      </div>
                    </div>
                  ))}
                </>
              ) : null}
            </>
          ) : null}
        </div>

        <div className={styles.footer}>
          <Button
            variant="secondary"
            onClick={() => {
              const teachers = parseCommaList(teacherInput);
              const forbiddenTeachers = parseCommaList(forbiddenTeacherInput);
              void updateRankingPreferences({
                ...localPrefs,
                preferredTeachers: teachers,
                forbiddenTeachers,
              }).then(() => toast.success('Đã lưu trọng số & danh sách giảng viên.'));
            }}
          >
            Lưu trọng số
          </Button>
          <Button
            variant="primary"
            disabled={!canRun || running}
            onClick={() => void handleStart()}
            data-testid="start-auto-schedule-btn"
          >
            <Play size={14} /> Tìm lịch tự động
          </Button>
        </div>
      </div>
    </div>
  );
}
