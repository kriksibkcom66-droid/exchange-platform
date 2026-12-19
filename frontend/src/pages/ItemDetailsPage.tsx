
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';

interface Item {
  id: number;
  title: string;
  description: string | null;
  imagePath: string | null;
  status: string;
  category: {
    id: number;
    name: string;
  };
  owner: {
    id: number;
    name: string;
  };
}

function ItemDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadItem = async () => {
      try {
        const response = await api.get(`/items/${id}`);
        setItem(response.data);
      } catch {
        setError('Не удалось загрузить объявление');
      } finally {
        setLoading(false);
      }
    };

    loadItem();
  }, [id]);

  if (loading) return <p>Загрузка объявления...</p>;
  if (error || !item) return <p>{error || 'Объявление не найдено'}</p>;

  const isLoggedIn = Boolean(localStorage.getItem('access_token'));

  return (
    <main className="create-page">
      <div className="create-card">
        {item.imagePath && (
          <img
            src={`http://localhost:3000${item.imagePath}`}
            alt={item.title}
            style={{
              width: '100%',
              maxHeight: '350px',
              objectFit: 'cover',
              borderRadius: '12px',
            }}
          />
        )}

        <h1>{item.title}</h1>

        <p>{item.description || 'Описание отсутствует'}</p>

        <p>
          <strong>Категория:</strong> {item.category?.name}
        </p>

        <p>
          <strong>Владелец:</strong> {item.owner?.name}
        </p>

        <p>
          <strong>Статус:</strong>{' '}
          {item.status === 'available' ? 'Доступно для обмена' : 'Обмен завершён'}
        </p>

        {isLoggedIn && item.status === 'available' && (
          <button
            onClick={() =>
              navigate(`/exchange-offers/create?requestedItemId=${item.id}`)
            }
          >
            Предложить обмен
          </button>
        )}

        <button type="button" onClick={() => navigate(-1)}>
          Назад
        </button>
      </div>
    </main>
  );
}

export default ItemDetailsPage;
