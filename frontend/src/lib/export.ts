import * as XLSX from 'xlsx';
import api from './api';

export type ExportFormat = 'xlsx' | 'csv';

export interface ExportSheet {
  name: string;
  headers: string[];
  rows: (string | number | boolean | null | undefined)[][];
}

export interface ExportOptions {
  filenameBase: string;
  format: ExportFormat;
  isRtl?: boolean;
  sheets: ExportSheet[];
}

function getDateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sanitizeFilename(base: string): string {
  return base.toLowerCase().replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'export';
}

function neutralizeCsvFormula(value: string): string {
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

function formatCellForCsv(val: string | number | boolean | null | undefined): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : '';
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
  const safe = neutralizeCsvFormula(String(val));
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function computeColWidths(headers: string[], rows: (string | number | boolean | null | undefined)[][]): { wch: number }[] {
  return headers.map((header, colIdx) => {
    let maxLen = String(header || '').length;
    for (const row of rows) {
      const cell = row[colIdx];
      if (cell === null || cell === undefined) continue;
      const str = String(cell);
      // Arabic characters render slightly wider than ASCII in Excel
      const hasArabic = /[\u0600-\u06FF]/.test(str);
      const weightedLen = hasArabic ? Math.ceil(str.length * 1.25) : str.length;
      if (weightedLen > maxLen) maxLen = weightedLen;
    }
    return { wch: Math.min(Math.max(maxLen + 4, 12), 52) };
  });
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportWorkbook({ filenameBase, format, isRtl = false, sheets }: ExportOptions): void {
  const dateStamp = getDateStamp();
  const safeBase = sanitizeFilename(filenameBase);

  if (sheets.length === 0) return;

  if (format === 'csv') {
    const firstSheet = sheets[0];
    const lines: string[] = [
      firstSheet.headers.map(formatCellForCsv).join(','),
      ...firstSheet.rows.map((row) => row.map(formatCellForCsv).join(',')),
    ];
    // UTF-8 BOM ensures Excel opens Arabic/RTL headers cleanly
    const csvContent = `\uFEFF${lines.join('\r\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, `booki_${safeBase}_${dateStamp}.csv`);
    return;
  }

  const workbook = XLSX.utils.book_new();
  if (isRtl) {
    workbook.Workbook = {
      Views: [{ RTL: true }],
    };
  }

  const usedNames = new Set<string>();
  for (const sheet of sheets) {
    let sheetName = (sheet.name || 'Sheet').replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 31) || 'Sheet';
    let suffix = 1;
    while (usedNames.has(sheetName)) {
      const tag = `_${suffix++}`;
      sheetName = sheetName.slice(0, 31 - tag.length) + tag;
    }
    usedNames.add(sheetName);

    const aoa: (string | number | boolean | null | undefined)[][] = [
      sheet.headers,
      ...sheet.rows.map((row) =>
        row.map((cell) => {
          if (cell === null || cell === undefined) return '';
          if (typeof cell === 'string') return neutralizeCsvFormula(cell);
          return cell;
        })
      ),
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(aoa);
    worksheet['!cols'] = computeColWidths(sheet.headers, sheet.rows);

    // Enable auto-filter on header row if there are columns
    if (sheet.headers.length > 0) {
      const lastCol = XLSX.utils.encode_col(sheet.headers.length - 1);
      const lastRow = aoa.length;
      worksheet['!autofilter'] = { ref: `A1:${lastCol}${lastRow}` };
    }

    // Apply explicit RTL view properties for Arabic readability
    (worksheet as Record<string, unknown>)['!views'] = [{ rightToLeft: Boolean(isRtl) }];
    if (isRtl) {
      (worksheet as Record<string, unknown>)['!dir'] = 'rtl';
    }

    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  }

  const xlsxBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([xlsxBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, `booki_${safeBase}_${dateStamp}.xlsx`);
}

export async function fetchExportPayload(
  moduleName: 'books' | 'orders' | 'users' | 'wallets' | 'codes' | 'reports',
  params?: Record<string, string | undefined>
) {
  const cleanParams: Record<string, string> = {};
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v && v !== 'ALL' && v !== 'all') cleanParams[k] = v;
    });
  }
  const { data } = await api.get(`/export/${moduleName}`, { params: cleanParams });
  return data;
}
