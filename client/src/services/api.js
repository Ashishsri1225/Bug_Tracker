import axios from 'axios';

const fallbackBase = import.meta.env.PROD ? '/api' : 'http://localhost:5000/api';
const rawApiUrl = (import.meta.env.VITE_API_URL || fallbackBase)
  .trim()
  .replace(/\/+$/, '');
const API_BASE_URL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;
export const SERVER_ORIGIN = API_BASE_URL === '/api' ? '' : API_BASE_URL.replace(/\/api\/?$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bugtrace_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const isAuthEndpoint =
        error.config?.url?.includes('/auth/login') ||
        error.config?.url?.includes('/auth/register');
      if (!isAuthEndpoint) {
        localStorage.removeItem('bugtrace_token');
        window.dispatchEvent(new Event('bugtrace:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
