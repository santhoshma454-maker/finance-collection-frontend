import { getLoanPrintData } from '../api/loanApi';
import { toTelugu } from '../i18n/translator';
import { printHtmlDocument, teluguFontFaceCss, isTeluguMode } from './teluguDocs';

// Labels are translated only in Telugu mode; names, codes, numbers, dates and amounts are never touched.
let T = (x) => x;

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtDate = (d) => {
  if (!d) return '-';
  const dt = new Date(`${d}T00:00:00`);
  return Number.isNaN(dt.getTime()) ? d : dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

function buildHtml(s) {
  const te = isTeluguMode();
  T = te ? toTelugu : (x) => x;
  const rows = s.schedule.map((r) => `
    <tr>
      <td class="c">${r.installmentNumber}</td>
      <td>${fmtDate(r.dueDate)}</td>
      <td class="r">${money(r.amount)}</td>
      <td class="c"><span class="${r.status === 'PAID' ? 'paid' : 'pending'}">${esc(T(r.status))}</span></td>
      <td>${r.status === 'PAID' ? fmtDate(r.paidDate) : '-'}</td>
      <td class="mono">${esc(r.receiptNumber || '-')}</td>
    </tr>`).join('');
  const field = (label, value) => `<div class="f"><span class="l">${esc(T(label))}</span><span class="v">${value}</span></div>`;
  const surety = s.suretyName
    ? `${esc(s.suretyName)} (${esc(s.suretyMemberCode)})${s.suretyMobile ? ` &middot; ${esc(s.suretyMobile)}` : ''}`
    : esc(T('No surety'));
  const contact = [s.organizationAddress, s.organizationPhone, s.organizationEmail].filter(Boolean).map(esc).join('  |  ');

  return `<!DOCTYPE html><html lang="${te ? 'te' : 'en'}"><head><meta charset="utf-8"><title>${esc(T('Loan Statement'))} ${esc(s.loanReference)}</title>
<style>
  ${te ? teluguFontFaceCss() : ''}
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { line-height:${te ? 1.55 : 1.3}; font-family: 'Noto Sans Telugu','Noto Sans','Segoe UI',Arial,sans-serif; color:#111; font-size:12px; margin:0; }
  .head { text-align:center; border-bottom:2px solid #333; padding-bottom:8px; margin-bottom:10px; }
  .head h1 { margin:0; font-size:20px; }
  .head p { margin:2px 0 0; font-size:11px; color:#444; }
  h2 { font-size:14px; text-align:center; letter-spacing:1px; margin:10px 0; }
  .grid { display:grid; grid-template-columns:1fr 1fr; gap:4px 24px; margin-bottom:12px; }
  .f { display:flex; justify-content:space-between; border-bottom:1px dotted #bbb; padding:3px 0; }
  .l { color:#555; } .v { font-weight:600; text-align:right; }
  table { width:100%; border-collapse:collapse; margin-top:6px; }
  th, td { border:1px solid #444; padding:5px 7px; }
  th { background:#eee; font-size:11px; text-align:left; }
  thead { display:table-header-group; } tr { page-break-inside:avoid; }
  .c { text-align:center; } .r { text-align:right; }
  .mono { font-family:monospace; font-size:10px; }
  .paid { color:#166534; font-weight:700; } .pending { color:#b45309; font-weight:700; }
  .foot { margin-top:14px; font-size:10px; color:#555; display:flex; justify-content:space-between; }
</style></head><body>
  <div class="head">
    <h1>${esc(s.organizationName)}</h1>
    ${contact ? `<p>${contact}</p>` : ''}
    ${s.organizationRegistrationNumber ? `<p>${esc(T('Reg. No'))}: ${esc(s.organizationRegistrationNumber)}</p>` : ''}
  </div>
  <h2>${esc(te ? T('Loan Statement') : 'LOAN STATEMENT')}</h2>
  <div class="grid">
    ${field('Member Name', esc(s.memberName))}
    ${field('Member ID', esc(s.memberCode))}
    ${field('Mobile Number', esc(s.mobileNumber || '-'))}
    ${field('Loan Reference', esc(s.loanReference))}
    ${field('Loan Amount', money(s.loanAmount))}
    ${field('Loan Date', fmtDate(s.loanDate))}
    ${field('Interest Rate', esc(T(`${s.interestRate} per ₹100 / month`)))}
    ${field('Total Payable', money(s.totalPayable))}
    ${field('EMI Amount', money(s.emiAmount))}
    ${field('Total Installments', s.totalInstallments)}
    ${field('Paid Installments', s.paidInstallments)}
    ${field('Remaining Installments', s.remainingInstallments)}
    ${field('Remaining Loan Balance', money(s.remainingBalance))}
    ${field('Loan Status', esc(T(s.status)))}
    ${field('Surety Person', surety)}
  </div>
  <table>
    <thead><tr><th class="c">#</th><th>${esc(T('Due Date'))}</th><th class="r">${esc(T('EMI Amount'))}</th><th class="c">${esc(T('Status'))}</th><th>${esc(T('Paid Date'))}</th><th>${esc(T('Receipt No'))}</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="foot"><span>${esc(T('Generated on'))} ${esc(s.generatedAt)}</span><span>${esc(T('Computer generated statement'))}</span></div>
</body></html>`;
}

/** Loads the statement from the database and opens the browser print dialog (printer or Save as PDF). */
export async function printLoanStatement(loanId) {
  const data = await getLoanPrintData(loanId);
  await printHtmlDocument(buildHtml(data));
}
