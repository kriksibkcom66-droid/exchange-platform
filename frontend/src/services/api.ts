import axios from 'axios';
import { expireSession, getToken, isTokenExpired } from './auth';

export const API_ORIGIN = 'http://localhost:3000';

const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = getToken();

  if (token) {
    if (isTokenExpired(token)) {
      // Не отправляем заведомо просроченный токен: сессия завершается сразу.
      expireSession();
    } else {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const url = error.config?.url ?? '';
      const isAuthForm =
        url.includes('/auth/login') || url.includes('/auth/register');

      // 401 на форме входа означает неверный пароль, а не истёкшую сессию.
      if (!isAuthForm) {
        expireSession();
      }
    }

    return Promise.reject(error);
  },
);

export default api;
