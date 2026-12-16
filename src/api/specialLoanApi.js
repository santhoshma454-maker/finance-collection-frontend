import axiosInstance from './axiosInstance';
import { getStoredLanguage } from '../i18n/LanguageContext';

const isTelugu = () => getStoredLanguage() === 'te';

export const getSpecialLoans = (params = {}) =>
  axiosInstance.get('/special-loans', { params }).then((r) => r.data);

export const createSpecialLoan = (payload) =>
  axiosInstance.post('/special-loans', payload).then((r) => r.data);

export const getSpecialLoanSuretyOptions = (params) =>
  axiosInstance.get('/special-loans/surety-options', { params }).then((r) => r.data);

export const getSpecialLoanSchedule = (id) =>
  axiosInstance.get(`/special-loans/${id}/emis`).then((r) => r.data);

export const getSpecialLoanTransactions = (id) =>
  axiosInstance.get(`/special-loans/${id}/transactions`).then((r) => r.data);

export const paySpecialLoanInstallment = (loanId, emiId, payload) =>
  axiosInstance.post(`/special-loans/${loanId}/emis/${emiId}/pay`, payload).then((r) => r.data);

const receiptBlob = (loanId, emiId) =>
  axiosInstance.get(`/special-loans/${loanId}/emis/${emiId}/receipt`, { params: { format: 'pdf' }, responseType: 'blob' }).then((r) => r.data);

// Telugu: the server PDF cannot draw Telugu, so the browser renders the receipt (print dialog -> Save as PDF)
const printTeluguReceipt = async (loanId, emiId) => {
  const { data } = await axiosInstance.get(`/special-loans/${loanId}/emis/${emiId}/receipt`, { params: { format: 'json' } });
  const docs = await import('../utils/teluguDocs');
  return docs.printReport(data);
};

const errorText = async (e, fallback) => {
  const data = e?.response?.data;
  if (data instanceof Blob) {
    try { return JSON.parse(await data.text()).message || fallback; } catch { return fallback; }
  }
  return data?.message || fallback;
};

export async function printSpecialLoanReceipt(loanId, emiId) {
  try {
    if (isTelugu()) return await printTeluguReceipt(loanId, emiId);
    const url = URL.createObjectURL(await receiptBlob(loanId, emiId));
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    return undefined;
  } catch (e) {
    throw new Error(await errorText(e, 'Could not generate the receipt.'));
  }
}

export async function downloadSpecialLoanReceipt(loanId, emiId, receiptNumber) {
  try {
    if (isTelugu()) return await printTeluguReceipt(loanId, emiId);
    const url = URL.createObjectURL(await receiptBlob(loanId, emiId));
    const a = document.createElement('a');
    a.href = url;
    a.download = `special-loan-receipt-${receiptNumber || emiId}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return undefined;
  } catch (e) {
    throw new Error(await errorText(e, 'Could not generate the receipt.'));
  }
}
