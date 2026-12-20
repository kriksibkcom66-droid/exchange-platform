import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { getErrorMessage } from '../services/errors';
import { validateImage } from '../services/files';
import './CreateItemPage.css';
import { getStoredUser } from '../services/auth';

interface Category {
  id: number;
  name: string;
}

interface LoadedItem {
  title: string;
  description: string | null;
  imagePath: string | null;
  status: string;
  category: Category;
  owner: { id: number };
}

function EditItemPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const currentUserId = getStoredUser()?.id ?? null;

  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [currentImagePath, setCurrentImagePath] = useState<string | null>(null);
  const [newImage, setNewImage] = useState<File | null>(null);
  const [blockedReason, setBlockedReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Превью выбранного файла; адрес освобождается при смене файла и выходе.
  const previewUrl = useMemo(
    () => (newImage ? URL.createObjectURL(newImage) : null),
    [newImage],
  );

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [itemResponse, categoriesResponse] = await Promise.all([
          api.get<LoadedItem>(`/items/${id}`),
          api.get<Category[]>('/categories'),
        ]);

        const item = itemResponse.data;

        if (item.owner.id !== currentUserId) {
          setBlockedReason('Вы можете редактировать только свои объявления.');
        } else if (item.status === 'exchanged') {
          setBlockedReason('Вещь уже обменена, редактировать её нельзя.');
        }

        setTitle(item.title);
        setDescription(item.description ?? '');
        setCategoryId(String(item.category.id));
        setCurrentImagePath(item.imagePath);
        setCategories(categoriesResponse.data);
      } catch (err) {
        setError(getErrorMessage(err, 'Не удалось загрузить объявление'));
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id, currentUserId]);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;

    if (file) {
      const problem = validateImage(file);

      if (problem) {
        setError(problem);
        setNewImage(null);
        e.target.value = '';
        return;
      }
    }

    setError('');
    setNewImage(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      setSaving(true);

      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('categoryId', categoryId);

      if (newImage) {
        formData.append('image', newImage);
      }

      await api.patch(`/items/${id}`, formData);

      navigate('/profile');
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось сохранить изменения'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p>Загрузка объявления...</p>;
  }

  if (blockedReason || (error && categories.length === 0)) {
    return (
      <main className="create-page">
        <div className="create-card">
          <h1>Редактирование недоступно</h1>
          <div className="create-notice">{blockedReason || error}</div>
          <Link className="create-link" to="/profile">
            ← Вернуться в личный кабинет
          </Link>
        </div>
      </main>
    );
  }

  const shownImage =
    previewUrl ??
    (currentImagePath ? `http://localhost:3000${currentImagePath}` : null);

  return (
    <main className="create-page">
      <form className="create-card" onSubmit={handleSubmit}>
        <h1>Редактирование объявления</h1>
        <p>Измени информацию о своей вещи</p>

        {error && <div className="create-error">{error}</div>}

        <label>Название объявления</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={150}
          required
        />

        <label>Описание</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={5}
        />

        <label>Категория</label>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          required
        >
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        <label>Фотография</label>
        {shownImage ? (
          <img className="create-photo" src={shownImage} alt="Фото вещи" />
        ) : (
          <div className="create-photo-empty">Фотографии пока нет</div>
        )}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleImageChange}
        />
        <small className="create-hint">
          {newImage
            ? 'Новое фото заменит текущее после сохранения'
            : 'Выберите файл, чтобы заменить фото. JPEG, PNG или WebP, до 5 МБ'}
        </small>

        <button type="submit" disabled={saving}>
          {saving ? 'Сохранение...' : 'Сохранить изменения'}
        </button>

        <button type="button" onClick={() => navigate('/profile')}>
          Отмена
        </button>
      </form>
    </main>
  );
}

export default EditItemPage;
