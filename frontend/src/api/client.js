import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 12000,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const code = error.response?.data?.code;
    const detail = error.response?.data?.detail || error.response?.data?.error || '';
    const isNetworkOrDbDown =
      status === 503 ||
      code === 'DB_UNAVAILABLE' ||
      !error.response ||
      String(detail).toLowerCase().includes('supabase') ||
      String(detail).toLowerCase().includes('database');

    if (isNetworkOrDbDown && typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('rs2012:db-offline', {
          detail: {
            message:
              error.response?.data?.error ||
              'Server database Supabase sedang tidur atau tidak dapat dihubungi.',
            technical: error.response?.data?.detail || error.message,
          },
        })
      );
    }

    return Promise.reject(error);
  }
);

export default api;
