import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import {
  clearExpiredFlag,
  clearSession,
  getToken,
  saveSession,
} from '../services/auth';
import type { StoredUser } from '../services/auth';
import { getErrorMessage } from '../services/errors';
import { useIsAuthenticated } from '../hooks/useAuth';
import {
  collectErrors,
  validateEmail,
  validateLoginPassword,
  type FieldErrors,
} from '../services/validation';

type Field = 'email' | 'password';

interface LocationState {
  message?: string;
  reason?: 'expired' | 'required';
  from?: string;
}

function checkField(field: Field, email: string, password: string) {
  return field === 'email'
    ? validateEmail(email)
    : validateLoginPassword(password);
}

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useIsAuthenticated();
  const state = (location.state ?? {}) as LocationState;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<Field>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Возвращаем пользователя туда, куда он шёл; чужие адреса не принимаем.
  const target =
    state.from && state.from.startsWith('/') && !state.from.startsWith('//')
      ? state.from
      : '/profile';

  // Просроченный токен не должен оставаться в хранилище после перехода сюда.
  useEffect(() => {
    if (getToken() && !isAuthenticated) clearSession();
  }, [isAuthenticated]);

  // Причина выхода уже показана в сообщении: флаг больше не нужен.
  useEffect(() => {
    clearExpiredFlag();
  }, []);

  if (isAuthenticated) {
    return <Navigate to={target} replace />;
  }

  const validateOne = (field: Field, nextEmail = email, nextPassword = password) => {
    const message = checkField(field, nextEmail, nextPassword);
    setFieldErrors((previous) => {
      const next = { ...previous };
      if (message) next[field] = message;
      else delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    const errors = collectErrors<Field>({
      email: validateEmail(email),
      password: validateLoginPassword(password),
    });
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) return;

    setLoading(true);

    try {
      const response = await api.post('/auth/login', {
        email: email.trim(),
        password,
      });

      saveSession(response.data.access_token, response.data.user as StoredUser);
      navigate(target, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось войти'));
    } finally {
      setLoading(false);
    }
  };

  const notice =
    state.reason === 'expired'
      ? 'Сессия истекла. Войдите снова, чтобы продолжить.'
      : state.reason === 'required'
        ? 'Эта страница доступна только после входа.'
        : '';

  return (
    <main className="auth-container">
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <div className="auth-heading">
          <span className="eyebrow">СНОВА РАДЫ ТЕБЯ ВИДЕТЬ</span>
          <h1>Вход в аккаунт</h1>
          <p>Войди, чтобы продолжить обмениваться вещами.</p>
        </div>

        {state.message && <div className="form-success">{state.message}</div>}
        {notice && <div className="form-warning" role="status">{notice}</div>}
        {error && <div className="form-error" role="alert">{error}</div>}

        <label>
          Email
          <input
            type="email"
            placeholder="example@mail.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) validateOne('email', e.target.value);
            }}
            onBlur={() => validateOne('email')}
            autoComplete="email"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
          />
          {fieldErrors.email && (
            <span className="field-error" id="login-email-error">
              {fieldErrors.email}
            </span>
          )}
        </label>

        <label>
          Пароль
          <input
            type="password"
            placeholder="Твой пароль"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) {
                validateOne('password', email, e.target.value);
              }
            }}
            onBlur={() => validateOne('password')}
            autoComplete="current-password"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password ? 'login-password-error' : undefined
            }
          />
          {fieldErrors.password && (
            <span className="field-error" id="login-password-error">
              {fieldErrors.password}
            </span>
          )}
        </label>

        <button className="auth-submit" type="submit" disabled={loading}>
          {loading ? 'Входим...' : 'Войти'}
        </button>

        <p className="auth-switch">
          Ещё нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
        </p>
      </form>
    </main>
  );
}

export default LoginPage;
