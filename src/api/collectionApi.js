import axiosInstance from './axiosInstance';

export const collect = (payload) =>
  axiosInstance.post('/collections', payload).then((res) => res.data);

// Latest dues for a member, computed on the server from the current database state
export const getCollectionDues = (memberId) =>
  axiosInstance.get(`/collections/dues/${memberId}`).then((res) => res.data);

export const getPenalties = (memberId) =>
  axiosInstance.get('/penalties', { params: { memberId } }).then((res) => res.data);

export const openCollectionReceipt = async (receiptNumber) => {
  const res = await axiosInstance.get(`/receipts/collection/${receiptNumber}`, { responseType: 'blob' });
  const url = URL.createObjectURL(res.data);
  window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 30000);
};
