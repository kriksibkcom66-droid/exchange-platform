import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { getErrorMessage } from '../services/errors';
import { useIsAuthenticated } from '../hooks/useAuth';
import {
  EMAIL_MAX,
  NAME_MAX,
  PASSWORD_MAX,
  PASSWORD_MIN,
  collectErrors,
  validateEmail,
  validateName,
  validateNewPassword,
  validatePasswordConfirm,
  type FieldErrors,
} from '../services/validation';

type Field = 'name' | 'email' | 'password' | 'confirm';

interface Values {
  name: string;
  email: string;
  password: string;
  confirm: string;
}

function checkField(field: Field, values: Values): string | null {
  switch (field) {
    case 'name':
      return validateName(values.name);
    case 'email':
      return validateEmail(values.email);
    case 'password':
      return validateNewPassword(values.password);
    case 'confirm':
      return validatePasswordConfirm(values.password, values.confirm);
  }
}

function RegisterPage() {
  const navigate = useNavigate();
  const isAuthenticated = useIsAuthenticated();

  const [values, setValues] = useState<Values>({
    name: '',
    email: '',
    password: '',
    confirm: '',
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<Field>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/profile" replace />;
  }

  const validateOne = (field: Field, current: Values = values) => {
    const message = checkField(field, current);
    setFieldErrors((previous) => {
      const next = { ...previous };
      if (message) next[field] = message;
      else delete next[field];
      return next;
    });
  };

  const handleChange = (field: Field, value: string) => {
    const next = { ...values, [field]: value };
    setValues(next);

    // Ошибку у уже подсвеченного поля обновляем сразу, пока человек исправляет.
    if (fieldErrors[field]) validateOne(field, next);
    // Совпадение паролей зависит от обоих полей.
    if (field === 'password' && fieldErrors.confirm) validateOne('confirm', next);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    const errors = collectErrors<Field>({
      name: validateName(values.name),
      email: validateEmail(values.email),
      password: validateNewPassword(values.password),
      confirm: validatePasswordConfirm(values.password, values.confirm),
    });
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) return;

    setLoading(true);

    try {
      await api.post('/auth/register', {
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });

      navigate('/login', {
        state: { message: 'Регистрация прошла успешно! Теперь войдите.' },
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось зарегистрироваться'));
    } finally {
      setLoading(false);
    }
  };

  const fieldProps = (field: Field) => ({
    value: values[field],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      handleChange(field, e.target.value),
    onBlur: () => validateOne(field),
    'aria-invalid': Boolean(fieldErrors[field]),
    'aria-describedby': fieldErrors[field] ? `register-${field}-error` : undefined,
  });

  const errorText = (field: Field) =>
    fieldErrors[field] && (
      <span className="field-error" id={`register-${field}-error`}>
        {fieldErrors[field]}
      </span>
    );

  return (
    <main className="auth-container">
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <div className="auth-heading">
          <span className="eyebrow">ОБМЕН+</span>
          <h1>Создать аккаунт</h1>
          <p>Присоединяйся к сообществу разумного обмена.</p>
        </div>

        {error && <div className="form-error" role="alert">{error}</div>}

        <label>
          Имя
          <input
            type="text"
            placeholder="Как тебя зовут?"
            maxLength={NAME_MAX}
            autoComplete="name"
            {...fieldProps('name')}
          />
          {errorText('name')}
        </label>

        <label>
          Email
          <input
            type="email"
            placeholder="example@mail.com"
            maxLength={EMAIL_MAX}
            autoComplete="email"
            {...fieldProps('email')}
          />
          {errorText('email')}
        </label>

        <label>
          Пароль
          <input
            type="password"
            placeholder={`Минимум ${PASSWORD_MIN} символов`}
            maxLength={PASSWORD_MAX}
            autoComplete="new-password"
            {...fieldProps('password')}
          />
          {errorText('password')}
        </label>

        <label>
          Повторите пароль
          <input
            type="password"
            placeholder="Ещё раз тот же пароль"
            maxLength={PASSWORD_MAX}
            autoComplete="new-password"
            {...fieldProps('confirm')}
          />
          {errorText('confirm')}
        </label>

        <button className="auth-submit" type="submit" disabled={loading}>
          {loading ? 'Создаём аккаунт...' : 'Зарегистрироваться'}
        </button>

        <p className="auth-switch">
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </p>
      </form>
    </main>
  );
}

export default RegisterPage;
