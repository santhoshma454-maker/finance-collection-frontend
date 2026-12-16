import latin400 from '@fontsource/noto-sans-telugu/files/noto-sans-telugu-latin-400-normal.woff2?url';
import latin700 from '@fontsource/noto-sans-telugu/files/noto-sans-telugu-latin-700-normal.woff2?url';
import telugu400 from '@fontsource/noto-sans-telugu/files/noto-sans-telugu-telugu-400-normal.woff2?url';
import telugu700 from '@fontsource/noto-sans-telugu/files/noto-sans-telugu-telugu-700-normal.woff2?url';
import { toTelugu, toTeluguReportText } from '../i18n/translator';
import { getStoredLanguage } from '../i18n/LanguageContext';

export const isTeluguMode = () => getStoredLanguage() === 'te';

const abs = (u) => new URL(u, window.location.href).href;
const TELUGU_RANGE = 'U+0951-0952,U+0964-0965,U+0C00-0C7F,U+1CDA,U+1CF2,U+200C-200D,U+25CC';
const LATIN_RANGE = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212,U+FEFF,U+FFFD';

/** @font-face rules for the bundled Noto Sans Telugu, usable inside a separate print document. */
export const teluguFontFaceCss = () => `
@font-face{font-family:'Noto Sans Telugu';font-weight:400;src:url(${abs(telugu400)}) format('woff2');unicode-range:${TELUGU_RANGE};}
@font-face{font-family:'Noto Sans Telugu';font-weight:700;src:url(${abs(telugu700)}) format('woff2');unicode-range:${TELUGU_RANGE};}
@font-face{font-family:'Noto Sans Telugu';font-weight:400;src:url(${abs(latin400)}) format('woff2');unicode-range:${LATIN_RANGE};}
@font-face{font-family:'Noto Sans Telugu';font-weight:700;src:url(${abs(latin700)}) format('woff2');unicode-range:${LATIN_RANGE};}
`;

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Prints a complete HTML document through a hidden iframe (browser print dialog -> printer or Save as PDF). */
export function printHtmlDocument(html) {
  return new Promise((resolve, reject) => {
    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    iframe.onload = async () => {
      try {
        const doc = iframe.contentDocument;
        if (doc.fonts?.ready) await Promise.race([doc.fonts.ready, new Promise((r) => setTimeout(r, 2500))]);
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
        resolve();
      } catch (e) {
        reject(e);
      }
      setTimeout(() => iframe.remove(), 60000);
    };
    iframe.srcdoc = html;
    document.body.appendChild(iframe);
  });
}

const tr = (v) => (typeof v === 'string' ? toTeluguReportText(v) : v);

/** Report (title / subtitle / headers / rows from the server) -> A4 printable HTML, text translated to Telugu. */
export function reportToHtml(report) {
  const head = report.headers.map((h) => `<th>${esc(tr(h))}</th>`).join('');
  const body = report.rows.map((r) => `<tr>${r.map((c) => {
    const isNum = typeof c === 'number';
    return `<td class="${isNum ? 'r' : ''}">${esc(isNum ? Number(c).toLocaleString('en-IN') : tr(c))}</td>`;
  }).join('')}</tr>`).join('');
  return `<!DOCTYPE html><html lang="te"><head><meta charset="utf-8"><title>${esc(tr(report.title))}</title>
<style>${teluguFontFaceCss()}
  @page { size: A4 landscape; margin: 12mm; }
  body { font-family:'Noto Sans Telugu','Segoe UI',Arial,sans-serif; color:#111; font-size:11px; line-height:1.55; margin:0; }
  h1 { font-size:16px; margin:0 0 4px; } p { margin:0 0 8px; color:#444; }
  table { width:100%; border-collapse:collapse; } th,td { border:1px solid #555; padding:4px 6px; text-align:left; vertical-align:top; }
  th { background:#eee; } thead { display:table-header-group; } tr { page-break-inside:avoid; } .r { text-align:right; }
  .foot { margin-top:8px; font-size:9px; color:#666; }
</style></head><body>
  <h1>${esc(tr(report.title))}</h1>
  ${report.subtitle ? `<p>${esc(tr(report.subtitle))}</p>` : ''}
  <table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>
  <div class="foot">${esc(toTelugu('Generated on'))}: ${esc(report.generatedAt || '')}</div>
</body></html>`;
}

export const printReport = (report) => printHtmlDocument(reportToHtml(report));

/** Report -> real .xlsx file (Unicode Telugu text), built in the browser from the same server data. */
export async function saveReportAsExcel(report, filename) {
  const XLSX = await import('xlsx');
  const aoa = [
    [tr(report.title)],
    ...(report.subtitle ? [[tr(report.subtitle)]] : []),
    [],
    report.headers.map(tr),
    ...report.rows.map((r) => r.map(tr)),
    [],
    [`${toTelugu('Generated on')}: ${report.generatedAt || ''}`],
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const widths = report.headers.map((h, c) => ({
    wch: Math.min(40, Math.max(String(tr(h)).length, ...report.rows.map((r) => String(r[c] ?? '').length)) + 2),
  }));
  ws['!cols'] = widths;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Report');
  XLSX.writeFile(wb, filename);
}
