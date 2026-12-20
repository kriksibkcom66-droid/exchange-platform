import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useIsAuthenticated } from '../hooks/useAuth';
import { getToken, wasSessionExpired } from '../services/auth';

function ProtectedRoute() {
  const location = useLocation();
  // Подписка нужна, чтобы выход или истечение токена сразу закрывали страницу.
  const isAuthenticated = useIsAuthenticated();

  if (isAuthenticated) {
    return <Outlet />;
  }

  return (
    <Navigate
      to="/login"
      replace
      state={{
        from: `${location.pathname}${location.search}`,
        // Токен лежит в хранилище, но уже недействителен: сессия истекла.
        reason: getToken() || wasSessionExpired() ? 'expired' : 'required',
      }}
    />
  );
}

export default ProtectedRoute;
