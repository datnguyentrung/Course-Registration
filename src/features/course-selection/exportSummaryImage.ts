import { ISO_WEEKDAYS } from '../../domain/constants/schedule.constants';
import { formatDisplayDate } from '../../domain/engines/date.utils';
import type { CourseGroup, Subject } from '../../domain/models';
import { formatDurationMinutes } from '../../shared/utils/time.utils';

export interface SummaryImageRow {
  subject: Subject;
  group: CourseGroup;
  teachers: string;
  isLocked: boolean;
  isConflicting: boolean;
}

export interface ExportSummaryImageParams {
  datasetName: string;
  semesterCode: string;
  planName: string;
  rows: SummaryImageRow[];
  totalCredits: number;
  attendanceDays: number;
  totalStudyMinutes: number;
  conflictCount: number;
  totalConflictMinutes: number;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function measureTextWidth(
  ctx: CanvasRenderingContext2D | null,
  text: string,
): number {
  if (ctx) return ctx.measureText(text).width;
  return text.length * 6.8;
}

function wrapText(
  ctx: CanvasRenderingContext2D | null,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['-'];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (measureTextWidth(ctx, candidate) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export function buildSummarySvg(params: ExportSummaryImageParams): string {
  const width = 1240;
  const padding = 28;
  const contentWidth = width - padding * 2;
  const fontFamily = 'Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif';

  const measureCanvas =
    typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const mCtx = measureCanvas ? measureCanvas.getContext('2d') : null;
  if (mCtx) {
    mCtx.font = `12px ${fontFamily}`;
  }

  const colDefs = [
    { label: 'STT', width: 42 },
    { label: 'Mã HP', width: 84 },
    { label: 'Tên học phần', width: 210 },
    { label: 'TC', width: 38 },
    { label: 'Nhóm', width: 62 },
    { label: 'Lớp', width: 95 },
    { label: 'Phòng / Địa điểm', width: 155 },
    { label: 'Giảng viên', width: 120 },
    { label: 'Lịch học chi tiết', width: 288 },
    { label: 'Trạng thái', width: 90 },
  ];

  const preparedRows = params.rows.map((row, idx) => {
    const groupLabel = `${row.group.group}${row.group.subgroup ? `.${row.group.subgroup}` : ''}`;
    const roomLines = wrapText(mCtx, row.group.roomText ?? '-', colDefs[6].width - 14);
    if (row.group.locationText) {
      roomLines.push(...wrapText(mCtx, row.group.locationText, colDefs[6].width - 14));
    }

    const scheduleLines =
      row.group.scheduleRules.length === 0
        ? ['-']
        : row.group.scheduleRules.map((rule) => {
            const wd =
              ISO_WEEKDAYS.find((w) => w.value === rule.weekday)?.fullLabel ??
              `Thứ ${rule.weekday}`;
            return `${wd}, tiết ${rule.periodStart}–${rule.periodEnd} (${formatDisplayDate(rule.startDate)}→${formatDisplayDate(rule.endDate)})`;
          });

    const cells: string[][] = [
      [String(idx + 1)],
      [row.subject.code],
      wrapText(mCtx, row.subject.name, colDefs[2].width - 14),
      [String(row.subject.credits)],
      [groupLabel],
      wrapText(mCtx, row.group.className ?? '-', colDefs[5].width - 14),
      roomLines,
      wrapText(mCtx, row.teachers, colDefs[7].width - 14),
      scheduleLines,
      [row.isConflicting ? 'Trùng lịch' : 'Hợp lệ', ...(row.isLocked ? ['Đã khóa'] : [])],
    ];

    const maxLines = Math.max(...cells.map((c) => c.length));
    const rowHeight = Math.max(34, maxLines * 17 + 14);
    return { cells, rowHeight, isConflicting: row.isConflicting };
  });

  const headerSectionHeight = 74;
  const statsHeight = 64;
  const conflictBannerHeight = params.conflictCount > 0 ? 46 : 0;
  const tableHeaderHeight = 34;
  const tableRowsHeight = preparedRows.reduce((sum, r) => sum + r.rowHeight, 0);
  const footerHeight = 34;

  const totalHeight =
    padding +
    headerSectionHeight +
    14 +
    statsHeight +
    14 +
    conflictBannerHeight +
    (conflictBannerHeight > 0 ? 12 : 0) +
    tableHeaderHeight +
    tableRowsHeight +
    footerHeight +
    padding;

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${totalHeight}" viewBox="0 0 ${width} ${totalHeight}" font-family="${escapeXml(fontFamily)}">`,
  );
  parts.push(`<rect x="0" y="0" width="${width}" height="${totalHeight}" fill="#FFFFFF"/>`);
  parts.push(`<rect x="0" y="0" width="${width}" height="6" fill="#A52629"/>`);

  let cursorY = padding;

  // Title & metadata
  parts.push(
    `<text x="${padding}" y="${cursorY + 20}" font-size="20" font-weight="700" fill="#1E293B">TỔNG KẾT CÁC HỌC PHẦN ĐÃ CHỌN</text>`,
  );
  parts.push(
    `<text x="${padding}" y="${cursorY + 44}" font-size="13" fill="#64748B">Dataset: ${escapeXml(params.datasetName)}</text>`,
  );
  parts.push(
    `<text x="${padding}" y="${cursorY + 64}" font-size="13" fill="#64748B">Phương án: ${escapeXml(params.planName)}</text>`,
  );

  cursorY += headerSectionHeight + 14;

  // 5 KPI boxes
  const statItems = [
    { label: 'Số học phần', value: String(params.rows.length), color: '#1E293B' },
    { label: 'Tổng tín chỉ', value: String(params.totalCredits), color: '#A52629' },
    { label: 'Số ngày học', value: String(params.attendanceDays), color: '#1E293B' },
    { label: 'Tổng giờ học', value: formatDurationMinutes(params.totalStudyMinutes), color: '#1E293B' },
    {
      label: 'Trùng lịch',
      value: String(params.conflictCount),
      color: params.conflictCount > 0 ? '#EF4444' : '#16A34A',
    },
  ];

  const boxGap = 10;
  const boxWidth = (contentWidth - boxGap * (statItems.length - 1)) / statItems.length;
  statItems.forEach((stat, idx) => {
    const bx = padding + idx * (boxWidth + boxGap);
    parts.push(
      `<rect x="${bx}" y="${cursorY}" width="${boxWidth}" height="${statsHeight}" rx="6" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1"/>`,
    );
    parts.push(
      `<text x="${bx + 12}" y="${cursorY + 22}" font-size="11" fill="#64748B">${escapeXml(stat.label)}</text>`,
    );
    parts.push(
      `<text x="${bx + 12}" y="${cursorY + 48}" font-size="18" font-weight="700" fill="${stat.color}">${escapeXml(stat.value)}</text>`,
    );
  });

  cursorY += statsHeight + 14;

  if (params.conflictCount > 0) {
    parts.push(
      `<rect x="${padding}" y="${cursorY}" width="${contentWidth}" height="38" rx="6" fill="#FEF2F2" stroke="#FECACA" stroke-width="1"/>`,
    );
    parts.push(
      `<text x="${padding + 12}" y="${cursorY + 23}" font-size="12" font-weight="600" fill="#B91C1C">${escapeXml(
        `Cảnh báo: Đang có ${params.conflictCount} khoảng trùng lịch (tổng ${formatDurationMinutes(params.totalConflictMinutes)}).`,
      )}</text>`,
    );
    cursorY += conflictBannerHeight + 12;
  }

  // Table header
  parts.push(
    `<rect x="${padding}" y="${cursorY}" width="${contentWidth}" height="${tableHeaderHeight}" fill="#A52629"/>`,
  );
  let colX = padding;
  for (const col of colDefs) {
    parts.push(
      `<text x="${colX + 8}" y="${cursorY + 21}" font-size="12" font-weight="600" fill="#FFFFFF">${escapeXml(col.label)}</text>`,
    );
    colX += col.width;
  }
  cursorY += tableHeaderHeight;

  // Table rows
  preparedRows.forEach((row, rIdx) => {
    const bgColor = row.isConflicting
      ? '#FEF2F2'
      : rIdx % 2 === 1
        ? '#F8FAFC'
        : '#FFFFFF';
    parts.push(
      `<rect x="${padding}" y="${cursorY}" width="${contentWidth}" height="${row.rowHeight}" fill="${bgColor}" stroke="#E2E8F0" stroke-width="1"/>`,
    );

    let x = padding;
    row.cells.forEach((lines, cIdx) => {
      const isCodeCol = cIdx === 1;
      const isStatusCol = cIdx === 9;
      const fontWeight = isCodeCol || isStatusCol ? '700' : '400';

      lines.forEach((line, lIdx) => {
        let fill = '#1E293B';
        if (isStatusCol) {
          fill = line === 'Trùng lịch' ? '#B91C1C' : line === 'Đã khóa' ? '#A52629' : '#166534';
        } else if (cIdx === 6 && lIdx > 0) {
          fill = '#64748B';
        }
        parts.push(
          `<text x="${x + 8}" y="${cursorY + 20 + lIdx * 17}" font-size="12" font-weight="${fontWeight}" fill="${fill}">${escapeXml(line)}</text>`,
        );
      });
      x += colDefs[cIdx].width;
    });

    cursorY += row.rowHeight;
  });

  // Footer
  parts.push(
    `<text x="${padding}" y="${cursorY + 22}" font-size="11" fill="#94A3B8">${escapeXml(
      `Xuất từ Course Schedule Planner · ${new Date().toLocaleString('vi-VN')}`,
    )}</text>`,
  );

  parts.push('</svg>');
  return parts.join('\n');
}

export function exportSummaryToSvg(params: ExportSummaryImageParams): void {
  const svgString = buildSummarySvg(params);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeCode = (params.semesterCode || 'schedule').replace(/[^a-zA-Z0-9_-]/g, '_');
  link.download = `tong-ket-${safeCode}.svg`;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copySummaryPngToClipboard(
  params: ExportSummaryImageParams,
): Promise<void> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard?.write ||
    typeof ClipboardItem === 'undefined'
  ) {
    throw new Error('Trình duyệt không hỗ trợ copy ảnh PNG vào clipboard.');
  }

  const svgString = buildSummarySvg(params);
  const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Không thể render SVG sang ảnh PNG.'));
    image.src = svgDataUrl;
  });

  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth * scale;
  canvas.height = img.naturalHeight * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Không thể khởi tạo Canvas 2D context.');

  ctx.scale(scale, scale);
  ctx.drawImage(img, 0, 0);

  const pngBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Không thể tạo dữ liệu ảnh PNG.'));
    }, 'image/png');
  });

  await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
}
