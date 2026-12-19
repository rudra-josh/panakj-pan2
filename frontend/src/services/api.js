import axios from 'axios';

const PRODUCTION_API_URL = 'https://panakj-pan2-1.onrender.com/api';
const LOCAL_API_URL = 'http://localhost:5000/api';

/**
 * Resolves and normalizes the backend API base URL so that:
 * - Production builds use VITE_API_URL if set, or same-origin /api when served together.
 * - Trailing slashes or missing/duplicate /api suffixes are handled cleanly.
 */
export function resolveApiBaseUrl() {
  const configured = (import.meta.env.VITE_API_URL || '').trim();
  const raw = configured || (import.meta.env.PROD ? PRODUCTION_API_URL : LOCAL_API_URL);
  const withoutTrailingSlash = raw.replace(/\/+$/, '');
  if (withoutTrailingSlash === '/api' || withoutTrailingSlash.endsWith('/api')) {
    return withoutTrailingSlash;
  }
  return `${withoutTrailingSlash}/api`;
}

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 30000
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      error.userMessage =
        error.code === 'ECONNABORTED'
          ? 'Server is waking up or timed out. Please try again in a moment.'
          : 'Network error. Please check your internet connection and try again.';
    } else {
      if (error.response.status === 401) {
        const requestUrl = error.config?.url || '';
        if (!requestUrl.includes('/auth/login') && !requestUrl.includes('/auth/register')) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.dispatchEvent(new Event('auth_expired'));
        }
      }
      error.userMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        `Request failed (${error.response.status}).`;
    }
    return Promise.reject(error);
  }
);

export default api;
