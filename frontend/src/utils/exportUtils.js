import * as XLSX from 'xlsx';

const sanitizeFilename = (name = 'export') =>
  String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80) || 'export';

const escapeCSV = (value) => {
  if (value === null || value === undefined) return '';
  const str = typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const escapeHTML = (value) => {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const formatExportDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const filterItemsByDateRange = (
  items = [],
  start = '',
  end = '',
  dateKeys = ['createdAt', 'date', 'updatedAt']
) => {
  if (!start && !end) return items;
  const startTime = start ? new Date(`${start}T00:00:00`).getTime() : null;
  const endTime = end ? new Date(`${end}T23:59:59.999`).getTime() : null;

  return items.filter((item) => {
    const rawDate = dateKeys.map((k) => item?.[k]).find(Boolean);
    if (!rawDate) return true;
    const t = new Date(rawDate).getTime();
    if (Number.isNaN(t)) return true;
    if (startTime !== null && t < startTime) return false;
    if (endTime !== null && t > endTime) return false;
    return true;
  });
};

/**
 * Converts an array of objects to a CSV string.
 * @param {Array<Object>} data - The data to convert.
 * @param {Array<string>|null} columns - Optional column order.
 * @returns {string} - The CSV string.
 */
export const convertToCSV = (data = [], columns = null) => {
  const safeRows = Array.isArray(data) ? data : [];
  if (safeRows.length === 0) return '';

  const keys =
    columns ||
    Array.from(
      safeRows.reduce((set, row) => {
        if (row && typeof row === 'object') {
          Object.keys(row).forEach((k) => set.add(k));
        }
        return set;
      }, new Set())
    );

  const lines = [
    keys.map(escapeCSV).join(','),
    ...safeRows.map((row) => keys.map((k) => escapeCSV(row?.[k])).join(',')),
  ];
  return lines.join('\r\n');
};

/**
 * Triggers a browser download for a CSV file.
 * Accepts either a pre-formatted CSV string or an array of row objects.
 */
export const downloadCSV = (
  rowsOrCsv = [],
  filename = 'export',
  columns = null
) => {
  const finalName = String(filename || 'export').toLowerCase().endsWith('.csv')
    ? filename
    : `${sanitizeFilename(filename)}.csv`;
  const csvBody =
    typeof rowsOrCsv === 'string'
      ? rowsOrCsv
      : convertToCSV(rowsOrCsv, columns);
  const blob = new Blob([`\uFEFF${csvBody}`], {
    type: 'text/csv;charset=utf-8;',
  });
  downloadBlob(blob, finalName);
};

/**
 * Helper to export complex dashboard metrics to CSV.
 * @param {Object} dashboardData - The dashboard state object.
 * @param {string} role - The user's role.
 */
export const exportDashboardToCSV = (dashboardData, role = 'user') => {
  const timestamp = new Date().toISOString().split('T')[0];
  const fileName = `Dashboard_Report_${role}_${timestamp}.csv`;

  const exportData = (dashboardData?.stats || []).map((stat) => ({
    Metric: stat.title,
    Value: stat.value,
    Trend: stat.change,
    Category: String(role || 'user').toUpperCase(),
  }));

  const csv = convertToCSV(exportData);
  downloadCSV(csv, fileName);
};

export const downloadExcel = (sheets = [], filename = 'export') => {
  const workbook = XLSX.utils.book_new();
  const usedNames = new Set();

  sheets.forEach((sheet, idx) => {
    const rawName = String(sheet?.name || `Sheet ${idx + 1}`)
      .replace(/[\\/?*[\]:]/g, ' ')
      .trim()
      .slice(0, 31) || `Sheet ${idx + 1}`;
    let sheetName = rawName;
    let suffix = 1;
    while (usedNames.has(sheetName)) {
      const tag = `_${suffix++}`;
      sheetName = `${rawName.slice(0, 31 - tag.length)}${tag}`;
    }
    usedNames.add(sheetName);

    const rows =
      Array.isArray(sheet?.rows) && sheet.rows.length > 0
        ? sheet.rows
        : [{ Info: 'No records available' }];
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, ws, sheetName);
  });

  XLSX.writeFile(workbook, `${sanitizeFilename(filename)}.xlsx`);
};

export const downloadJSON = (data, filename = 'export') => {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  downloadBlob(blob, `${sanitizeFilename(filename)}.json`);
};

export const downloadPrintableReport = ({
  title = 'Academic Report',
  subtitle = '',
  sections = [],
  filename = 'report',
}) => {
  const sectionsHtml = sections
    .map((sec) => {
      const rows = Array.isArray(sec.rows) ? sec.rows : [];
      if (rows.length === 0) {
        return `<section><h2>${escapeHTML(sec.name)}</h2><p class="muted">No records available.</p></section>`;
      }
      const headers = Object.keys(rows[0]);
      const thead = `<tr>${headers.map((h) => `<th>${escapeHTML(h)}</th>`).join('')}</tr>`;
      const tbody = rows
        .map(
          (row) =>
            `<tr>${headers.map((h) => `<td>${escapeHTML(row[h])}</td>`).join('')}</tr>`
        )
        .join('');
      return `<section><h2>${escapeHTML(sec.name)}</h2><table><thead>${thead}</thead><tbody>${tbody}</tbody></table></section>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHTML(title)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 28px; line-height: 1.45; }
    h1 { font-size: 20px; margin: 0 0 4px; }
    .sub { color: #64748b; font-size: 12px; margin: 0 0 20px; }
    h2 { font-size: 14px; margin: 22px 0 8px; padding-bottom: 4px; border-bottom: 1px solid #e2e8f0; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 12px; }
    th, td { border: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; }
    th { background: #f8fafc; font-weight: 700; }
    .muted { color: #64748b; font-size: 12px; }
    @media print { body { margin: 14px; } button { display: none; } }
  </style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
    <div>
      <h1>${escapeHTML(title)}</h1>
      <p class="sub">${escapeHTML(subtitle)} · Generated ${escapeHTML(new Date().toLocaleString())}</p>
    </div>
    <button onclick="window.print()" style="padding:8px 14px;border:1px solid #cbd5e1;border-radius:8px;background:#0f172a;color:#fff;font-size:12px;cursor:pointer;">Print / Save PDF</button>
  </div>
  ${sectionsHtml}
</body>
</html>`;

  const win = window.open('', '_blank', 'width=960,height=720');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => {
      try {
        win.print();
      } catch {
        // Ignore auto-print blocks; user can click Print button
      }
    }, 300);
    return 'print';
  }

  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  downloadBlob(blob, `${sanitizeFilename(filename)}.html`);
  return 'html';
};
