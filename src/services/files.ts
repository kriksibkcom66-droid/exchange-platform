export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Возвращает текст ошибки или null, если файл подходит.
export function validateImage(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Допустимы только изображения JPEG, PNG или WebP';
  }

  if (file.size > MAX_IMAGE_SIZE) {
    return 'Файл слишком большой (максимум 5 МБ)';
  }

  return null;
}
