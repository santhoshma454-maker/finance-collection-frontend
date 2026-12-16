import axios from 'axios';

const axiosInstance = axios.create({
 // baseURL: '/api',
 baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to every outgoing request
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto logout on 401 (expired/invalid token)
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      ['token', 'user', 'organization', 'organizations'].forEach((k) => localStorage.removeItem(k));
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    // Token has no organization (e.g. stale session) -> send user to the selection screen
    if (
      error.response?.status === 400 &&
      String(error.response.data?.message || '').startsWith('No organization selected') &&
      window.location.pathname !== '/select-organization'
    ) {
      localStorage.removeItem('organization');
      window.location.href = '/select-organization';
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
