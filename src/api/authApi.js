import axiosInstance from './axiosInstance';

export const login = (username, password) =>
  axiosInstance.post('/auth/login', { username, password }).then((res) => res.data);

// The server validates access and returns a NEW token scoped to the organization.
// organizationId is only a *request* - the backend re-checks the user may access it.
export const selectOrganization = (organizationId) =>
  axiosInstance.post('/auth/select-organization', { organizationId }).then((res) => res.data);
