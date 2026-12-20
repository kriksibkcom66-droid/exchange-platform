// Всё, что связано с сессией (JWT + данные пользователя), в одном месте.

const TOKEN_KEY = 'access_token';
const USER_KEY = 'user';
const EXPIRED_FLAG_KEY = 'session_expired';

export const AUTH_CHANGED_EVENT = 'auth-changed';
export const SESSION_EXPIRED_EVENT = 'session-expired';

export interface StoredUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

// Время окончания токена в миллисекундах или null, если токен нельзя разобрать.
export function getTokenExpiry(token: string): number | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;

    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const json = decodeURIComponent(
      Array.from(atob(padded))
        .map((char) => '%' + char.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    );
    const exp = (JSON.parse(json) as { exp?: unknown }).exp;

    return typeof exp === 'number' ? exp * 1000 : null;
  } catch {
    return null;
  }
}

// Токен без читаемого срока считаем недействительным, а не вечным.
export function isTokenExpired(token: string): boolean {
  const expiry = getTokenExpiry(token);
  return expiry === null || expiry <= Date.now();
}

// Повреждённый JSON в localStorage не должен «ронять» страницу.
export function getStoredUser(): StoredUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;

    const user = JSON.parse(raw) as Partial<StoredUser> | null;

    if (user && typeof user === 'object' && typeof user.id === 'number') {
      return user as StoredUser;
    }
  } catch {
    // падаем в return null ниже
  }

  return null;
}

export function hasValidSession(): boolean {
  const token = getToken();
  return Boolean(token) && !isTokenExpired(token!) && getStoredUser() !== null;
}

export function saveSession(token: string, user: StoredUser): void {
  clearExpiredFlag();
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

// Сессия закончилась сама (токен истёк или сервер ответил 401).
// Событие срабатывает один раз: повторные вызовы без токена ничего не делают.
export function expireSession(): void {
  if (!getToken()) return;

  // Запоминаем причину до очистки: страница входа покажет «Сессия истекла».
  try {
    sessionStorage.setItem(EXPIRED_FLAG_KEY, '1');
  } catch {
    // без sessionStorage просто покажется общее сообщение
  }
  clearSession();
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}

export function wasSessionExpired(): boolean {
  try {
    return sessionStorage.getItem(EXPIRED_FLAG_KEY) === '1';
  } catch {
    return false;
  }
}

export function clearExpiredFlag(): void {
  try {
    sessionStorage.removeItem(EXPIRED_FLAG_KEY);
  } catch {
    // ничего не делаем
  }
}

// Страницы, доступные без входа.
export function isPublicPath(pathname: string): boolean {
  return (
    pathname === '/' ||
    pathname === '/login' ||
    pathname === '/register' ||
    /^\/items\/\d+\/?$/.test(pathname)
  );
}
