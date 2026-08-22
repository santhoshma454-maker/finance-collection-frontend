import axiosInstance from './axiosInstance';

export const getNotifications = () =>
  axiosInstance.get('/notifications').then((res) => res.data);
