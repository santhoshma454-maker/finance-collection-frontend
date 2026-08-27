import axiosInstance from './axiosInstance';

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
  const res = await axiosInstance.get(`/loans/${loanId}/statement`, { responseType: 'blob' });
  const url = URL.createObjectURL(res.data);
  window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 30000);
};
