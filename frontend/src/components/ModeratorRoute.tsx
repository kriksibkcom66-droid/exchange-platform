import { Navigate, Outlet } from 'react-router-dom';
import { getStoredUser } from '../services/auth';

export default function ModeratorRoute() {
  const user = getStoredUser();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== 'moderator') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}