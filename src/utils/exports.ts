import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { BRAND } from '@/config/brand';
import { escapeCSV, escapeSpreadsheetCell } from './format';

export interface ExportColumn<T> {
  header: string;
  accessor: (row: T) => string | number | boolean | null | undefined;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Export filtered rows to CSV with OWASP formula-injection escaping. */
export function exportToCSV<T>(filename: string, columns: ExportColumn<T>[], rows: T[]) {
  const headerLine = columns.map((c) => escapeCSV(c.header)).join(',');
  const dataLines = rows.map((row) =>
    columns.map((c) => escapeCSV(c.accessor(row))).join(',')
  );
  const csv = [headerLine, ...dataLines].join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

/** Export filtered rows to styled Excel (.xlsx) via ExcelJS with formula escaping. */
export async function exportToExcel<T>(
  filename: string,
  sheetTitle: string,
  columns: ExportColumn<T>[],
  rows: T[]
) {
  const wb = new ExcelJS.Workbook();
  wb.creator = BRAND.companyName;
  wb.created = new Date();

  const ws = wb.addWorksheet(sheetTitle.slice(0, 31));
  ws.addRow([`${BRAND.shortName} — ${sheetTitle}`]);
  ws.mergeCells(1, 1, 1, Math.max(1, columns.length));
  const titleCell = ws.getCell('A1');
  titleCell.font = { bold: true, size: 13, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF302238' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left' };
  ws.getRow(1).height = 24;

  ws.addRow([`${BRAND.demoNotice} | Powered by ${BRAND.companyName} (${BRAND.website})`]);
  ws.mergeCells(2, 1, 2, Math.max(1, columns.length));
  ws.getCell('A2').font = { italic: true, size: 9, color: { argb: 'FF6F6473' } };

  const headerRow = ws.addRow(columns.map((c) => c.header));
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF753D5B' } };
  });

  for (const row of rows) {
    ws.addRow(columns.map((c) => escapeSpreadsheetCell(c.accessor(row))));
  }

  ws.columns.forEach((col) => {
    col.width = 20;
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

/** Export filtered rows to branded PDF with LEO TalentBridge header and attribution. */
export function exportToPDF<T>(
  filename: string,
  title: string,
  columns: ExportColumn<T>[],
  rows: T[],
  subtitle?: string
) {
  const doc = new jsPDF({ orientation: columns.length > 5 ? 'landscape' : 'portrait' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(48, 34, 56);
  doc.rect(0, 0, pageWidth, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text(`${BRAND.shortName} — ${title}`, 14, 11);
  doc.setFontSize(8.5);
  doc.setTextColor(225, 210, 228);
  doc.text(subtitle ?? BRAND.tagline, 14, 18);

  doc.setTextColor(111, 100, 115);
  doc.setFontSize(7.5);
  doc.text(BRAND.demoNotice, 14, 30);

  autoTable(doc, {
    startY: 34,
    head: [columns.map((c) => c.header)],
    body: rows.map((r) => columns.map((c) => String(c.accessor(r) ?? '—'))),
    headStyles: {
      fillColor: [117, 61, 91],
      textColor: 255,
      fontSize: 8,
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [51, 43, 56],
    },
    alternateRowStyles: {
      fillColor: [248, 246, 244],
    },
    margin: { left: 14, right: 14 },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    const h = doc.internal.pageSize.getHeight();
    doc.setFontSize(7.5);
    doc.setTextColor(128, 117, 135);
    doc.text(`Powered by ${BRAND.companyName} (${BRAND.website})`, 14, h - 8);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 32, h - 8);
  }

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
