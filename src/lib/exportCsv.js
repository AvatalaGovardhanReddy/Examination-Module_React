// Port of core.js's CSV export helpers (slugifyName/defaultReportName/
// tableToCSV/downloadBlob/downloadReport). Kept as plain DOM queries against
// the page's #pageContent wrapper (see AppShell) rather than refs, so any
// page with a <table> gets CSV export "for free" exactly like the old app —
// no per-page wiring needed.
export function slugifyName(s) {
  return (
    (s || 'report')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'report'
  );
}

export function defaultReportName() {
  const h1 = document.querySelector('.topbar-left h1');
  return slugifyName(h1 ? h1.textContent : 'report');
}

export function tableToCSV(table) {
  return Array.from(table.rows)
    .map((row) =>
      Array.from(row.cells)
        .map((cell) => {
          let t = (cell.innerText || cell.textContent || '').replace(/\s+/g, ' ').trim();
          if (/[",\n]/.test(t)) t = '"' + t.replace(/"/g, '""') + '"';
          return t;
        })
        .join(','),
    )
    .join('\r\n');
}

export function downloadBlob(filename, content, mime) {
  const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// showSuccessToast is passed in (from useToast()) rather than imported, so
// this module stays a plain non-hook utility callable from event handlers.
export function downloadReport(name, showSuccessToast) {
  const base = name || defaultReportName();
  const container = document.getElementById('pageContent');
  const table = container ? container.querySelector('table') : null;
  // Leading UTF-8 BOM so Excel (which ignores the charset in the mime type
  // and guesses from the bytes) reads non-ASCII characters like em dashes
  // correctly instead of mangling them into garbled mojibake.
  const BOM = String.fromCharCode(0xfeff);
  if (table) {
    downloadBlob(base + '.csv', BOM + tableToCSV(table), 'text/csv;charset=utf-8');
    showSuccessToast?.('Downloaded ' + base + '.csv');
  } else {
    downloadBlob(base + '.txt', base.replace(/-/g, ' ') + ' - generated ' + new Date().toLocaleString(), 'text/plain');
    showSuccessToast?.('Downloaded ' + base + '.txt');
  }
}
