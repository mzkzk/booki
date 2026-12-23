import writeXlsxFile, { type Row, type Sheet } from 'write-excel-file/browser';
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

function computeColWidths(headers: string[], rows: (string | number | boolean | null | undefined)[][]): { width: number }[] {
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
    return { width: Math.min(Math.max(maxLen + 4, 12), 52) };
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

  const usedNames = new Set<string>();
  const workbookSheets: Sheet<Blob>[] = sheets.map((sheet) => {
    let sheetName = (sheet.name || 'Sheet').replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 31) || 'Sheet';
    let suffix = 1;
    while (usedNames.has(sheetName)) {
      const tag = `_${suffix++}`;
      sheetName = sheetName.slice(0, 31 - tag.length) + tag;
    }
    usedNames.add(sheetName);

    const headerRow: Row = sheet.headers.map((header) => ({
      value: neutralizeCsvFormula(String(header ?? '')),
      fontWeight: 'bold' as const,
    }));

    const dataRows: Row[] = sheet.rows.map((row) =>
      row.map((cell) => {
        if (cell === null || cell === undefined) return '';
        if (typeof cell === 'number') return Number.isFinite(cell) ? cell : '';
        if (typeof cell === 'string') return neutralizeCsvFormula(cell);
        return cell;
      })
    );

    const sheetConfig: Sheet<Blob> = {
      sheet: sheetName,
      data: [headerRow, ...dataRows],
      columns: computeColWidths(sheet.headers, sheet.rows),
      rightToLeft: Boolean(isRtl),
      autoFilter:
        sheet.headers.length > 0
          ? {
              from: { row: 1, column: 1 },
              to: { row: Math.max(dataRows.length + 1, 1), column: sheet.headers.length },
            }
          : undefined,
    };

    return sheetConfig;
  });

  const filename = `booki_${safeBase}_${dateStamp}.xlsx`;
  void writeXlsxFile(workbookSheets, { worker: false })
    .toFile(filename)
    .catch((err) => {
      console.error('Failed to generate XLSX export:', err);
    });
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
