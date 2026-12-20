import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  SESSION_EXPIRED_EVENT,
  expireSession,
  getToken,
  getTokenExpiry,
  isPublicPath,
} from '../services/auth';
import { useIsAuthenticated } from '../hooks/useAuth';

// setTimeout не умеет ждать дольше ~24 суток.
const MAX_TIMEOUT_MS = 2_000_000_000;

// Следит за сроком токена и отправляет на вход, когда сессия закончилась.
function AuthWatcher() {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useIsAuthenticated();

  // Сессия закончилась (таймер, ответ 401 или просроченный токен в запросе).
  useEffect(() => {
    const handleExpired = () => {
      // На открытых страницах (каталог, объявление) оставляем пользователя на месте.
      if (isPublicPath(location.pathname)) return;

      navigate('/login', {
        replace: true,
        state: {
          reason: 'expired',
          from: `${location.pathname}${location.search}`,
        },
      });
    };

    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    return () =>
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
  }, [location.pathname, location.search, navigate]);

  // Срок токена истекает сам, даже если пользователь ничего не нажимает.
  useEffect(() => {
    if (!isAuthenticated) return;

    const token = getToken();
    const expiry = token ? getTokenExpiry(token) : null;
    if (expiry === null) return;

    const timer = window.setTimeout(
      expireSession,
      Math.min(Math.max(expiry - Date.now(), 0), MAX_TIMEOUT_MS),
    );

    // После сна компьютера таймер мог сработать с опозданием.
    const checkOnReturn = () => {
      if (document.visibilityState === 'visible' && expiry <= Date.now()) {
        expireSession();
      }
    };
    document.addEventListener('visibilitychange', checkOnReturn);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', checkOnReturn);
    };
  }, [isAuthenticated]);

  return null;
}

export default AuthWatcher;
