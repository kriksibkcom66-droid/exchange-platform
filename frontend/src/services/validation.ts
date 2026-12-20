// Проверки полей форм. Правила совпадают с DTO на backend (или строже них).

export const NAME_MAX = 100;
export const EMAIL_MAX = 255;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export function validateName(value: string): string | null {
  const name = value.trim();

  if (!name) return 'Введите имя';
  if (name.length > NAME_MAX) return `Имя не длиннее ${NAME_MAX} символов`;

  return null;
}

export function validateEmail(value: string): string | null {
  const email = value.trim();

  if (!email) return 'Введите email';
  if (email.length > EMAIL_MAX) return `Email не длиннее ${EMAIL_MAX} символов`;
  if (!EMAIL_PATTERN.test(email)) {
    return 'Введите корректный email, например name@example.com';
  }

  return null;
}

export function validateNewPassword(value: string): string | null {
  if (!value) return 'Введите пароль';
  if (value.length < PASSWORD_MIN) {
    return `Пароль не короче ${PASSWORD_MIN} символов`;
  }
  if (value.length > PASSWORD_MAX) {
    return `Пароль не длиннее ${PASSWORD_MAX} символов`;
  }

  return null;
}

// При входе длину не проверяем: у старых аккаунтов пароль мог быть короче.
export function validateLoginPassword(value: string): string | null {
  return value ? null : 'Введите пароль';
}

export function validatePasswordConfirm(
  password: string,
  confirm: string,
): string | null {
  if (!confirm) return 'Повторите пароль';
  if (password !== confirm) return 'Пароли не совпадают';

  return null;
}

// Собирает только непустые ошибки.
export function collectErrors<K extends string>(
  checks: Record<K, string | null>,
): FieldErrors<K> {
  const errors: FieldErrors<K> = {};

  for (const key of Object.keys(checks) as K[]) {
    const message = checks[key];
    if (message) errors[key] = message;
  }

  return errors;
}
