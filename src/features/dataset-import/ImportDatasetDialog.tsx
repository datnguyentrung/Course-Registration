import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { toast } from 'sonner';
import { mapDatabaseError } from '../../database/database';
import {
  analyzeReplaceImpact,
  getDatasetMetadata,
  importDataset,
  type ImportMode,
  type ReplaceImpactAnalysis,
} from '../../database/repositories/dataset.repository';
import { validateDatasetFile, type DatasetValidationResult } from '../../domain/schemas/dataset.schema';
import { Button, Modal } from '../../shared/components';
import { useWorkspaceStore } from '../../stores/workspace.store';
import styles from './ImportDatasetDialog.module.scss';
import { ImportPreview } from './ImportPreview';

interface ImportDatasetDialogProps {
  open: boolean;
  onClose: () => void;
}

export function ImportDatasetDialog({ open, onClose }: ImportDatasetDialogProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const switchDataset = useWorkspaceStore((s) => s.switchDataset);

  const [fileName, setFileName] = useState<string>('');
  const [validation, setValidation] = useState<DatasetValidationResult | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [duplicateExists, setDuplicateExists] = useState(false);
  const [replaceImpact, setReplaceImpact] = useState<ReplaceImpactAnalysis | null>(null);
  const [importMode, setImportMode] = useState<ImportMode>('CREATE');
  const [newId, setNewId] = useState('');
  const [newName, setNewName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetState = () => {
    setFileName('');
    setValidation(null);
    setParseError(null);
    setDuplicateExists(false);
    setReplaceImpact(null);
    setImportMode('CREATE');
    setNewId('');
    setNewName('');
    setSubmitting(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const processFile = async (file: File) => {
    setParseError(null);
    setValidation(null);
    setDuplicateExists(false);
    setReplaceImpact(null);
    setFileName(file.name);

    try {
      const text = await file.text();
      const json: unknown = JSON.parse(text);
      const res = validateDatasetFile(json);
      setValidation(res);

      if (res.valid && res.data) {
        const existing = await getDatasetMetadata(res.data.dataset.id);
        if (existing) {
          setDuplicateExists(true);
          setImportMode('CLONE_NEW_ID');
          setNewId(`${res.data.dataset.id}-${Date.now().toString().slice(-4)}`);
          setNewName(`${res.data.dataset.name} (Bản mới)`);
          const impact = await analyzeReplaceImpact(res.data.dataset.id, res.data);
          setReplaceImpact(impact);
        } else {
          setDuplicateExists(false);
          setImportMode('CREATE');
          setNewName(res.data.dataset.name);
        }
      }
    } catch (err) {
      setParseError(
        err instanceof Error ? `Không thể đọc file JSON: ${err.message}` : 'File JSON không hợp lệ.',
      );
    }
  };

  const handleConfirmImport = async () => {
    if (!validation?.valid || !validation.data) return;
    if (importMode === 'CLONE_NEW_ID' && !newId.trim()) {
      toast.error('Vui lòng nhập Dataset ID mới.');
      return;
    }

    setSubmitting(true);
    try {
      const { dataset, defaultPlanId } = await importDataset(validation.data, {
        mode: importMode,
        newId: importMode === 'CLONE_NEW_ID' ? newId.trim() : undefined,
        newName: newName.trim() || validation.data.dataset.name,
      });
      await switchDataset(dataset.id, defaultPlanId);
      toast.success(`Đã import Dataset "${dataset.name}" thành công.`);
      handleClose();
    } catch (err) {
      toast.error(mapDatabaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Import Dataset (.dataset.json)"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={handleClose}>
            Hủy
          </Button>
          <Button
            variant="primary"
            disabled={!validation?.valid || submitting}
            onClick={() => void handleConfirmImport()}
            data-testid="confirm-import-btn"
          >
            {submitting
              ? 'Đang import...'
              : duplicateExists && importMode === 'REPLACE'
                ? 'Xác nhận thay thế Dataset'
                : 'Import Dataset'}
          </Button>
        </>
      }
    >
      <div
        className={styles.dropzone}
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files[0];
          if (f) void processFile(f);
        }}
      >
        <Upload size={24} color="#A52629" />
        <div className={styles.dropzoneTitle}>Chọn hoặc kéo thả file .dataset.json vào đây</div>
        <p className={styles.dropzoneSub}>
          Hỗ trợ định dạng JSON chuẩn hóa theo schemaVersion = 1.
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.dataset.json"
          className={styles.fileInput}
          data-testid="dataset-file-input"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void processFile(f);
            e.target.value = '';
          }}
        />
      </div>

      {parseError ? (
        <div className={`${styles.section} ${styles.issueList} ${styles.errorBox}`}>
          {parseError}
        </div>
      ) : null}

      {validation ? <ImportPreview fileName={fileName} validation={validation} /> : null}

      {validation?.valid && duplicateExists ? (
        <div className={`${styles.section} ${styles.conflictBox}`} data-testid="duplicate-id-box">
          <div style={{ fontWeight: 600, fontSize: 13 }}>
            Dataset ID <code>{validation.data?.dataset.id}</code> đã tồn tại trong hệ thống
          </div>
          <div className={styles.radioRow}>
            <label className={styles.radioLabel}>
              <input
                type="radio"
                name="importMode"
                checked={importMode === 'CLONE_NEW_ID'}
                onChange={() => setImportMode('CLONE_NEW_ID')}
              />
              <span>Tạo Dataset mới với ID khác (không ghi đè dữ liệu cũ)</span>
            </label>
            <label className={styles.radioLabel}>
              <input
                type="radio"
                name="importMode"
                checked={importMode === 'REPLACE'}
                onChange={() => setImportMode('REPLACE')}
              />
              <span>
                Thay thế Dataset hiện có
                {replaceImpact && replaceImpact.totalInvalidatedSelections > 0
                  ? ` (Cảnh báo: ${replaceImpact.totalInvalidatedSelections} lựa chọn nhóm ở ${replaceImpact.affectedPlans.length} phương án sẽ bị mất hiệu lực)`
                  : ''}
              </span>
            </label>
          </div>

          {importMode === 'CLONE_NEW_ID' ? (
            <div className={styles.fieldRow}>
              <label className={styles.field}>
                Dataset ID mới
                <input
                  className={styles.input}
                  value={newId}
                  onChange={(e) => setNewId(e.target.value)}
                  data-testid="clone-dataset-id-input"
                />
              </label>
              <label className={styles.field}>
                Tên Dataset mới
                <input
                  className={styles.input}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </label>
            </div>
          ) : null}
        </div>
      ) : null}
    </Modal>
  );
}
