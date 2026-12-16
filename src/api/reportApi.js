import axiosInstance from './axiosInstance';

import { getStoredLanguage } from '../i18n/LanguageContext';

// Telugu mode: fetch the report as JSON and build the file in the browser, so Telugu text renders properly
// (Excel: real .xlsx with Unicode text; PDF: browser print dialog -> Save as PDF, rendered with Noto Sans Telugu).
const downloadTeluguReport = async (url, params, fallbackName) => {
  const { data: report } = await axiosInstance.get(url, { params: { ...params, format: 'json' } });
  const docs = await import('../utils/teluguDocs');
  if (params?.format === 'pdf') return docs.printReport(report);
  return docs.saveReportAsExcel(report, fallbackName.replace(/\.[^.]+$/, '') + '.xlsx');
};

const downloadBlob = async (url, params, fallbackName) => {
  if (getStoredLanguage() === 'te') return downloadTeluguReport(url, params, fallbackName);
  const res = await axiosInstance.get(url, { params, responseType: 'blob' });

  // Prefer the filename the backend sent, fall back to a generated one
  const disposition = res.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/);
  const filename = match ? match[1] : fallbackName;

  const blobUrl = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(blobUrl);
};

export const downloadMonthlyCollectionReport = (month, format) =>
  downloadBlob('/reports/monthly-collection', { month, format }, `monthly-collection-${month}.${format === 'pdf' ? 'pdf' : 'xlsx'}`);

export const downloadPendingPaymentsReport = (month, format) =>
  downloadBlob('/reports/pending-payments', { month, format }, `pending-payments-${month}.${format === 'pdf' ? 'pdf' : 'xlsx'}`);

export const downloadLoanReport = (status, format) =>
  downloadBlob('/reports/loans', { status, format }, `loan-report.${format === 'pdf' ? 'pdf' : 'xlsx'}`);

export const downloadEmiCollectionReport = (month, format) =>
  downloadBlob('/reports/emi-collection', { month, format }, `emi-collection-${month}.${format === 'pdf' ? 'pdf' : 'xlsx'}`);

export const downloadInterestReport = (month, format) =>
  downloadBlob('/reports/interest', { month, format }, `interest-report-${month}.${format === 'pdf' ? 'pdf' : 'xlsx'}`);

export const downloadMemberLedgerReport = (memberId, format) =>
  downloadBlob('/reports/member-ledger', { memberId, format }, `member-ledger-${memberId}.${format === 'pdf' ? 'pdf' : 'xlsx'}`);

export const downloadCashBookReport = (month, format) =>
  downloadBlob('/reports/cashbook', { month, format }, `cash-book-${month}.${format === 'pdf' ? 'pdf' : 'xlsx'}`);

// Minimal member list for report filters (works for Staff, who have no Members access)
export const getReportMemberOptions = () =>
  axiosInstance.get('/reports/member-options').then((res) => res.data);

// ---- Surety Person Report ----
export const getAvailableSureties = () =>
  axiosInstance.get('/reports/surety/available').then((res) => res.data);

export const searchSuretyDetails = (q) =>
  axiosInstance.get('/reports/surety/search', { params: { q } }).then((res) => res.data);

export const getSuretyHistory = () =>
  axiosInstance.get('/reports/surety/history').then((res) => res.data);

export const downloadAvailableSuretyReport = (format) =>
  downloadBlob('/reports/surety/available/export', { format }, `available-surety-persons.${format === 'pdf' ? 'pdf' : 'xlsx'}`);

export const downloadSuretyHistoryReport = (format) =>
  downloadBlob('/reports/surety/history/export', { format }, `surety-assignment-history.${format === 'pdf' ? 'pdf' : 'xlsx'}`);

// ---- Special Loan reports (separate from regular loan reports) ----
const slParams = (params, format) => ({ ...params, format });
const slFile = (name, format) => `${name}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;

export const downloadSpecialLoanDisbursementReport = (month, format) =>
  downloadBlob('/reports/special-loans/disbursement', slParams(month ? { month } : {}, format), slFile('special-loan-disbursement', format));

export const downloadSpecialLoanCollectionReport = (month, format) =>
  downloadBlob('/reports/special-loans/collection', slParams(month ? { month } : {}, format), slFile('special-loan-collection', format));

export const downloadSpecialLoanPendingEmiReport = (month, format) =>
  downloadBlob('/reports/special-loans/pending-emi', slParams(month ? { month } : {}, format), slFile('special-loan-pending-emi', format));

export const downloadSpecialLoanMemberWiseReport = (memberId, format) =>
  downloadBlob('/reports/special-loans/member-wise', slParams(memberId ? { memberId } : {}, format), slFile('special-loan-member-wise', format));

export const downloadSpecialLoanOutstandingReport = (format) =>
  downloadBlob('/reports/special-loans/outstanding', slParams({}, format), slFile('special-loan-outstanding', format));
