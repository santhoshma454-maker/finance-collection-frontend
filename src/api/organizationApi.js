import axiosInstance from './axiosInstance';

// ----- Organization management (Super Admin) -----
export const getOrganizations = (search = '') =>
  axiosInstance.get('/organizations', { params: search ? { search } : {} }).then((r) => r.data);
export const createOrganization = (data) =>
  axiosInstance.post('/organizations', data).then((r) => r.data);
export const updateOrganization = (id, data) =>
  axiosInstance.put(`/organizations/${id}`, data).then((r) => r.data);
export const setOrganizationStatus = (id, status) =>
  axiosInstance.patch(`/organizations/${id}/status`, { status }).then((r) => r.data);
export const getGlobalStats = () =>
  axiosInstance.get('/organizations/stats/global').then((r) => r.data);

// ----- Settings of the currently selected organization -----
export const getOrgSettings = () =>
  axiosInstance.get('/organization-settings').then((r) => r.data);
export const updateOrgSettings = (data) =>
  axiosInstance.put('/organization-settings', data).then((r) => r.data);

// ----- Users -----
export const getUsers = (all = false) =>
  axiosInstance.get('/users', { params: all ? { all: true } : {} }).then((r) => r.data);
export const createUser = (data) => axiosInstance.post('/users', data).then((r) => r.data);
export const assignUserToOrganization = (data) =>
  axiosInstance.post('/users/assign-organization', data).then((r) => r.data);
export const removeUserFromOrganization = (userId, organizationId) =>
  axiosInstance.delete(`/users/${userId}/organizations/${organizationId}`);
export const setUserEnabled = (userId, enabled) =>
  axiosInstance.patch(`/users/${userId}/enabled`, { enabled }).then((r) => r.data);
