import axiosInstance from './axiosInstance';

export const getDashboardStats = () =>
  axiosInstance.get('/dashboard/stats').then((res) => res.data);

export const getLoanDistribution = () =>
  axiosInstance.get('/dashboard/loan-distribution').then((res) => res.data);

export const getEmiTrend = (months = 6) =>
  axiosInstance.get('/dashboard/emi-trend', { params: { months } }).then((res) => res.data);

export const getCashFlow = (months = 6) =>
  axiosInstance.get('/dashboard/cashflow', { params: { months } }).then((res) => res.data);

export const getLoanRecoveryTrend = (months = 6) =>
  axiosInstance.get('/dashboard/loan-recovery-trend', { params: { months } }).then((res) => res.data);

export const getPenaltyTrend = (months = 6) =>
  axiosInstance.get('/dashboard/penalty-trend', { params: { months } }).then((res) => res.data);

export const getContributionTrend = (months = 6) =>
  axiosInstance.get('/dashboard/contribution-trend', { params: { months } }).then((res) => res.data);

export const getOutstandingByMember = (limit = 10) =>
  axiosInstance.get('/dashboard/outstanding-by-member', { params: { limit } }).then((res) => res.data);
