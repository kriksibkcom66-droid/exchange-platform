import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { API_ORIGIN } from '../services/api';
import { getErrorMessage } from '../services/errors';
import { getStoredUser } from '../services/auth';
import { useIsAuthenticated } from '../hooks/useAuth';
import './CreateItemPage.css';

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
  const [imageFailed, setImageFailed] = useState(false);
  const isLoggedIn = useIsAuthenticated();
  const [deleteError, setDeleteError] = useState('');
  useEffect(() => {
    const loadItem = async () => {
      try {
        const response = await api.get(`/items/${id}`);
        setItem(response.data);
      } catch (err) {
        setError(getErrorMessage(err, 'Не удалось загрузить объявление'));
      } finally {
        setLoading(false);
      }
    };

    loadItem();
  }, [id]);

  if (loading) return <p>Загрузка объявления...</p>;

  if (error || !item) {
    return (
      <main className="create-page">
        <div className="create-card">
          <h1>Объявление недоступно</h1>
          <div className="create-notice">{error || 'Объявление не найдено'}</div>
          <Link className="create-link" to="/">
            ← К каталогу
          </Link>
        </div>
      </main>
    );
  }

  const currentUserId = getStoredUser()?.id ?? null;

  const isOwner = isLoggedIn && item.owner?.id === currentUserId;
  const isAvailable = item.status === 'available';
  const isModerator = isLoggedIn && getStoredUser()?.role === 'moderator';
  const goBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };
  const deleteAsModerator = async () => {
  if (!window.confirm('Удалить это объявление? Действие нельзя отменить.')) {
    return;
  }

  setDeleteError('');

  try {
      await api.delete(`/items/${item.id}`);
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(getErrorMessage(err, 'Не удалось удалить объявление'));
    }
  };
  return (
    <main className="create-page">
      <div className="create-card">
        {item.imagePath && !imageFailed ? (
          <img
            className="create-photo"
            src={`${API_ORIGIN}${item.imagePath}`}
            alt={item.title}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="create-photo-empty">Нет фотографии</div>
        )}

        <h1>{item.title}</h1>

        <p style={{ whiteSpace: 'pre-wrap' }}>
          {item.description || 'Описание отсутствует'}
        </p>

        <p>
          <strong>Категория:</strong> {item.category?.name ?? 'Без категории'}
        </p>

        <p>
          <strong>Владелец:</strong> {item.owner?.name ?? 'Пользователь'}
        </p>

        <p>
          <strong>Статус:</strong>{' '}
          {isAvailable ? 'Доступно для обмена' : 'Обмен завершён'}
        </p>

        {!isAvailable && (
          <div className="create-notice">
            Эта вещь уже обменена, предложить обмен нельзя.
          </div>
        )}

        {isAvailable && !isLoggedIn && (
          <div className="create-notice">
            Чтобы предложить обмен, <Link to="/login">войдите</Link> или{' '}
            <Link to="/register">зарегистрируйтесь</Link>.
          </div>
        )}

        {isAvailable && isLoggedIn && isOwner && (
          <>
            <div className="create-notice">Это ваше объявление.</div>
            <button
              type="button"
              onClick={() => navigate(`/items/${item.id}/edit`)}
            >
              Редактировать
            </button>
          </>
        )}

        {isAvailable && isLoggedIn && !isOwner && (
          <button
            type="button"
            onClick={() =>
              navigate(`/exchange-offers/create?requestedItemId=${item.id}`)
            }
          >
            Предложить обмен
          </button>
        )}
        {isModerator && isAvailable && (
          <>
            {deleteError && <div className="create-error">{deleteError}</div>}
            <button
              type="button"
              style={{ background: '#d94a3d' }}
              onClick={deleteAsModerator}
            >
              Удалить как модератор
            </button>
          </>
        )}
        <button type="button" onClick={goBack}>
          Назад
        </button>
      </div>
    </main>
  );
}

export default ItemDetailsPage;
