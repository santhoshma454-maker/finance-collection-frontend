import axiosInstance from './axiosInstance';

const downloadBlob = async (url, params, fallbackName) => {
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
