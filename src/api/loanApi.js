import axiosInstance from './axiosInstance';
import { getStoredLanguage } from '../i18n/LanguageContext';

const isTeluguMode = () => getStoredLanguage() === 'te';

export const getLoans = (memberId) =>
  axiosInstance.get('/loans', { params: memberId ? { memberId } : {} }).then((res) => res.data);

export const getLoan = (id) =>
  axiosInstance.get(`/loans/${id}`).then((res) => res.data);

export const createLoan = (payload) =>
  axiosInstance.post('/loans', payload).then((res) => res.data);

export const createExistingLoan = (payload) =>
  axiosInstance.post('/loans/existing', payload).then((res) => res.data);

export const getEmiSchedule = (loanId) =>
  axiosInstance.get(`/loans/${loanId}/emis`).then((res) => res.data);

export const updatePendingAmount = (loanId, pendingAmount, reason) =>
  axiosInstance.put(`/loans/${loanId}/pending-amount`, { pendingAmount, reason }).then((res) => res.data);

export const closeLoan = (loanId, reason) =>
  axiosInstance.post(`/loans/${loanId}/close`, { reason }).then((res) => res.data);

export const downloadLoanStatement = async (loanId) => {
  if (isTeluguMode()) return (await import('../utils/printLoanStatement')).printLoanStatement(loanId);
  const res = await axiosInstance.get(`/loans/${loanId}/statement`, { responseType: 'blob' });
  const url = URL.createObjectURL(res.data);
  window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 30000);
};

// Saves the loan statement PDF to disk (Download icon in Loan Details)
export const saveLoanStatementPdf = async (loanId, filename) => {
  // Telugu: the server PDF cannot draw Telugu, so the browser renders it (print dialog -> Save as PDF)
  if (isTeluguMode()) return (await import('../utils/printLoanStatement')).printLoanStatement(loanId);
  const res = await axiosInstance.get(`/loans/${loanId}/statement`, { responseType: 'blob' });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `loan-statement-${loanId}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};

// Everything needed to print the loan statement (organization, member, loan, surety, full schedule)
export const getLoanPrintData = (loanId) =>
  axiosInstance.get(`/loans/${loanId}/print-data`).then((res) => res.data);

// Members that can be chosen as surety. borrowerId = loan being created, loanId = loan being edited.
export const getSuretyOptions = (params) =>
  axiosInstance.get('/loans/surety-options', { params }).then((res) => res.data);

export const updateSurety = (loanId, suretyMemberId) =>
  axiosInstance.put(`/loans/${loanId}/surety`, { suretyMemberId }).then((res) => res.data);

// Permanent history of "Update Pending Amount" actions for a loan (newest first)
export const getLoanAdjustments = (loanId) =>
  axiosInstance.get(`/loans/${loanId}/adjustments`).then((res) => res.data);
