import { useSyncExternalStore } from 'react';
import { AUTH_CHANGED_EVENT, hasValidSession } from '../services/auth';

function subscribe(callback: () => void): () => void {
  window.addEventListener(AUTH_CHANGED_EVENT, callback);
  // «storage» срабатывает, когда выходят или входят в другой вкладке.
  window.addEventListener('storage', callback);

  return () => {
    window.removeEventListener(AUTH_CHANGED_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

// true, если есть неистёкший токен и данные пользователя.
export function useIsAuthenticated(): boolean {
  return useSyncExternalStore(subscribe, hasValidSession, () => false);
}
