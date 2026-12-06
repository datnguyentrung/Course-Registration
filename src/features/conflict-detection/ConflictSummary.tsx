import { useState } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { formatDisplayDate } from '../../domain/engines/date.utils';
import type { ConflictSummaryData } from '../../domain/models';
import { Badge, Button } from '../../shared/components';
import { formatDurationMinutes, minutesToHHmm } from '../../shared/utils/time.utils';
import { useUiStore } from '../../stores/ui.store';

interface ConflictSummaryProps {
  conflictSummary: ConflictSummaryData;
}

export function ConflictSummary({ conflictSummary }: ConflictSummaryProps) {
  const [open, setOpen] = useState(false);
  const setHighlightedGroupId = useUiStore((s) => s.setHighlightedGroupId);

  if (conflictSummary.conflictCount === 0) {
    return (
      <Badge variant="success" data-testid="toolbar-conflict-badge">
        <CheckCircle2 size={12} /> 0 trùng lịch
      </Badge>
    );
  }

  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        data-testid="toolbar-conflict-badge"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          padding: '2px 8px',
          borderRadius: 9999,
          fontSize: 11,
          fontWeight: 600,
          backgroundColor: '#FEF2F2',
          color: '#B91C1C',
          border: '1px solid #FECACA',
          cursor: 'pointer',
        }}
      >
        <AlertTriangle size={12} />
        {conflictSummary.conflictCount} trùng ({formatDurationMinutes(conflictSummary.totalConflictMinutes)})
      </button>

      {open ? (
        <div
          style={{
            position: 'absolute',
            top: 30,
            right: 0,
            zIndex: 45,
            width: 360,
            maxHeight: 340,
            overflowY: 'auto',
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: 8,
            boxShadow: '0 10px 25px rgba(15,23,42,0.14)',
            padding: 12,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 8,
            }}
          >
            <strong style={{ fontSize: 13 }}>Chi tiết trùng lịch</strong>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
            >
              <X size={14} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {conflictSummary.conflictSegments.slice(0, 25).map((seg, i) => (
              <div
                key={i}
                style={{
                  padding: 8,
                  border: '1px solid #FECACA',
                  backgroundColor: '#FEF2F2',
                  borderRadius: 6,
                  fontSize: 12,
                }}
              >
                <div style={{ fontWeight: 600, color: '#B91C1C' }}>
                  {formatDisplayDate(seg.date)} · {minutesToHHmm(seg.startMinute)}–
                  {minutesToHHmm(seg.endMinute)}
                </div>
                <div style={{ marginTop: 4, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  {seg.groupIds.map((gid) => (
                    <Button
                      key={gid}
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setHighlightedGroupId(gid);
                        setOpen(false);
                      }}
                    >
                      {gid}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
