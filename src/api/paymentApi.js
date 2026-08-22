import axiosInstance from './axiosInstance';

export const markPayment = (payload) =>
  axiosInstance.post('/payments', payload).then((res) => res.data);

export const getPaidMembers = (month) =>
  axiosInstance.get('/payments/paid', { params: { month } }).then((res) => res.data);

export const getPendingMembers = (month) =>
  axiosInstance.get('/payments/pending', { params: { month } }).then((res) => res.data);

export const getMonthlySummary = (month) =>
  axiosInstance.get('/payments/summary', { params: { month } }).then((res) => res.data);

export const getMemberLedger = (memberId) =>
  axiosInstance.get(`/payments/ledger/${memberId}`).then((res) => res.data);
