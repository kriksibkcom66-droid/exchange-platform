
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { getErrorMessage } from '../services/errors';
import { validateImage } from '../services/files';
import './CreateItemPage.css';

interface Category {
  id: number;
  name: string;
}

function CreateItemPage() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/categories')
      .then((response) => setCategories(response.data))
      .catch(() => setError('Не удалось загрузить категории'));
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!categoryId) {
      setError('Выберите категорию');
      return;
    }

    try {
      setLoading(true);

        const formData = new FormData();

        formData.append('title', title);
        formData.append('description', description);
        formData.append('categoryId', categoryId);

        if (image) {
        formData.append('image', image);
        }

        await api.post('/items', formData);

      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось создать объявление'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="create-page">
      <form className="create-card" onSubmit={handleSubmit}>
        <h1>Новое объявление</h1>
        <p>Расскажи другим, чем готов поделиться</p>

        {error && <div className="create-error">{error}</div>}

        <label>Название объявления</label>
        <input
          type="text"
          placeholder="Например, iPhone 13"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={150}
          required
        />

        <label>Описание</label>
        <textarea
          placeholder="Расскажи подробнее о своей вещи..."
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
          <option value="">Выбери категорию</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        <label>Фотография</label>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0] ?? null;

            if (file) {
              const problem = validateImage(file);

              if (problem) {
                setError(problem);
                setImage(null);
                e.target.value = '';
                return;
              }
            }

            setError('');
            setImage(file);
          }}
        />
        <small className="create-hint">JPEG, PNG или WebP, до 5 МБ</small>

        <button type="submit" disabled={loading}>
          {loading ? 'Публикация...' : 'Опубликовать объявление'}
        </button>
      </form>
    </main>
  );
}

export default CreateItemPage;
