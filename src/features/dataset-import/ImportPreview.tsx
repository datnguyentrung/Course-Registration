import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { formatDisplayDate } from '../../domain/engines/date.utils';
import type { DatasetValidationResult } from '../../domain/schemas/dataset.schema';
import { Badge } from '../../shared/components';
import styles from './ImportDatasetDialog.module.scss';

interface ImportPreviewProps {
  fileName: string;
  validation: DatasetValidationResult;
}

export function ImportPreview({ fileName, validation }: ImportPreviewProps) {
  const { valid, errors, warnings, summary, data } = validation;

  return (
    <div className={styles.section} data-testid="import-preview">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontWeight: 600 }}>{fileName}</span>
        {valid ? (
          <Badge variant="success">
            <CheckCircle2 size={12} /> Hợp lệ
          </Badge>
        ) : (
          <Badge variant="danger">
            <XCircle size={12} /> Không hợp lệ ({errors.length} lỗi)
          </Badge>
        )}
      </div>

      {summary && data ? (
        <>
          <div style={{ fontSize: 12, color: '#64748B' }}>
            Dataset: <strong>{data.dataset.name}</strong> (ID: <code>{data.dataset.id}</code>) ·
            Học kỳ: <strong>{data.dataset.semesterCode}</strong> · Thời gian:{' '}
            <strong>
              {formatDisplayDate(summary.startDate)} – {formatDisplayDate(summary.endDate)}
            </strong>
          </div>
          <div className={styles.statsGrid}>
            <div className={styles.statBox}>
              <div className={styles.statLabel}>Học phần</div>
              <div className={styles.statValue}>{summary.subjectCount}</div>
            </div>
            <div className={styles.statBox}>
              <div className={styles.statLabel}>Nhóm / Phân nhóm</div>
              <div className={styles.statValue}>
                {summary.groupCount} ({summary.subgroupCount} PN)
              </div>
            </div>
            <div className={styles.statBox}>
              <div className={styles.statLabel}>Quy tắc lịch</div>
              <div className={styles.statValue}>{summary.ruleCount}</div>
            </div>
            <div className={styles.statBox}>
              <div className={styles.statLabel}>Bảng giờ tiết</div>
              <div className={styles.statValue}>
                {summary.hasPeriodDefinitions ? 'Có sẵn' : 'Chưa có'}
              </div>
            </div>
          </div>
        </>
      ) : null}

      {errors.length > 0 ? (
        <div className={`${styles.issueList} ${styles.errorBox}`} data-testid="import-errors">
          <div style={{ fontWeight: 600, fontSize: 12, color: '#B91C1C' }}>
            Lỗi nghiêm trọng (ngăn import):
          </div>
          {errors.slice(0, 30).map((err, idx) => (
            <div key={idx} className={styles.issueItem}>
              <div>
                <strong>{err.field}</strong>: {err.message}
              </div>
              <div className={styles.issueLoc}>Vị trí: {err.location}</div>
            </div>
          ))}
          {errors.length > 30 ? (
            <div className={styles.issueItem}>... và {errors.length - 30} lỗi khác.</div>
          ) : null}
        </div>
      ) : null}

      {warnings.length > 0 ? (
        <div className={`${styles.issueList} ${styles.warningBox}`} data-testid="import-warnings">
          <div
            style={{
              fontWeight: 600,
              fontSize: 12,
              color: '#92400E',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <AlertTriangle size={13} /> Cảnh báo ({warnings.length}):
          </div>
          {warnings.slice(0, 20).map((w, idx) => (
            <div key={idx} className={styles.issueItem}>
              <div>
                <strong>{w.field}</strong>: {w.message}
              </div>
              <div className={styles.issueLoc}>Vị trí: {w.location}</div>
            </div>
          ))}
          {warnings.length > 20 ? (
            <div className={styles.issueItem}>... và {warnings.length - 20} cảnh báo khác.</div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
