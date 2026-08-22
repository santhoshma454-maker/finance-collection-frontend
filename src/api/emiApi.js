import axiosInstance from './axiosInstance';

export const payEmi = (emiId, payload) =>
  axiosInstance.post(`/emis/${emiId}/pay`, payload).then((res) => res.data);

export const getDueToday = () =>
  axiosInstance.get('/emis/due-today').then((res) => res.data);

export const getOverdueEmis = () =>
  axiosInstance.get('/emis/overdue').then((res) => res.data);

export const getEmiReceipt = (emiId) =>
  axiosInstance.get(`/emis/${emiId}/receipt`).then((res) => res.data);
