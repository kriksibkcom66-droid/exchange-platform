
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import './CreateItemPage.css';

interface Category {
  id: number;
  name: string;
}

function EditItemPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [itemResponse, categoriesResponse] = await Promise.all([
          api.get(`/items/${id}`),
          api.get('/categories'),
        ]);

        const item = itemResponse.data;

        setTitle(item.title);
        setDescription(item.description ?? '');
        setCategoryId(String(item.category.id));
        setCategories(categoriesResponse.data);
      } catch {
        setError('Не удалось загрузить объявление');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      setSaving(true);

      await api.patch(`/items/${id}`, {
        title,
        description,
        categoryId: Number(categoryId),
      });

      navigate('/profile');
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        'Не удалось сохранить изменения',
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p>Загрузка объявления...</p>;
  }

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

        <button type="submit" disabled={saving}>
          {saving ? 'Сохранение...' : 'Сохранить изменения'}
        </button>

        <button
          type="button"
          onClick={() => navigate('/profile')}
        >
          Отмена
        </button>
      </form>
    </main>
  );
}

export default EditItemPage;
