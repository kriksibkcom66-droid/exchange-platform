import axios from 'axios';

// Превращает любую ошибку запроса в понятное пользователю сообщение.
export function getErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
      return 'Сервер слишком долго не отвечает. Попробуйте ещё раз';
    }

    if (!err.response) {
      return 'Сервер недоступен. Проверьте подключение и попробуйте ещё раз';
    }

    const { status } = err.response;

    if (status === 413) {
      return 'Файл слишком большой (максимум 5 МБ)';
    }

    if (status >= 500) {
      return 'Ошибка на сервере. Попробуйте позже';
    }

    const message = (
      err.response.data as { message?: string | string[] } | undefined
    )?.message;

    if (Array.isArray(message) && message.length > 0) {
      return message.join(', ');
    }

    if (typeof message === 'string' && message) {
      return message;
    }

    if (status === 401) {
      return 'Сессия истекла. Войдите снова';
    }

    if (status === 403) {
      return 'Недостаточно прав для этого действия';
    }

    if (status === 404) {
      return 'Ничего не найдено';
    }
  }

  return fallback;
}
