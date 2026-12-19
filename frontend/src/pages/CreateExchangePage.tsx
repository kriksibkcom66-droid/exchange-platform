
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import './CreateItemPage.css';

interface Item {
  id: number;
  title: string;
  description: string | null;
  status: string;
  category?: {
    name: string;
  };
  owner?: {
    name: string;
  };
}

function CreateExchangePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const requestedItemId = searchParams.get('requestedItemId');

  const [myItems, setMyItems] = useState<Item[]>([]);
  const [requestedItem, setRequestedItem] = useState<Item | null>(null);
  const [offeredItemId, setOfferedItemId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        if (!requestedItemId) {
          setError('Не указано объявление для обмена');
          return;
        }

        const [myItemsResponse, requestedResponse] = await Promise.all([
          api.get('/items/my'),
          api.get(`/items/${requestedItemId}`),
        ]);

        const availableItems = myItemsResponse.data.filter(
          (item: Item) => item.status === 'available',
        );

        setMyItems(availableItems);
        setRequestedItem(requestedResponse.data);
      } catch {
        setError('Не удалось загрузить данные для обмена');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [requestedItemId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!offeredItemId) {
      setError('Выбери свою вещь для обмена');
      return;
    }

    try {
      setSaving(true);

      await api.post('/exchange-offers', {
        offeredItemId: Number(offeredItemId),
        requestedItemId: Number(requestedItemId),
      });

      navigate('/exchange-offers');
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        'Не удалось отправить предложение',
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p>Загрузка...</p>;
  }

  if (error && !requestedItem) {
    return <p>{error}</p>;
  }

  return (
    <main className="create-page">
      <form className="create-card" onSubmit={handleSubmit}>
        <h1>Предложение обмена</h1>
        <p>Выбери вещь, которую готов обменять.</p>

        {error && <div className="create-error">{error}</div>}

        {requestedItem && (
          <div>
            <h3>Ты хочешь получить:</h3>
            <p><strong>{requestedItem.title}</strong></p>
            <p>{requestedItem.owner?.name ?? 'Владелец объявления'}</p>
          </div>
        )}

        <label>Твоя вещь для обмена</label>

        {myItems.length > 0 ? (
          <select
            value={offeredItemId}
            onChange={(e) => setOfferedItemId(e.target.value)}
            required
          >
            <option value="">Выбери объявление</option>
            {myItems.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        ) : (
          <p>У тебя пока нет доступных вещей для обмена.</p>
        )}

        <button
          type="submit"
          disabled={saving || myItems.length === 0}
        >
          {saving ? 'Отправка...' : 'Отправить предложение'}
        </button>

        <button
          type="button"
          onClick={() => navigate(-1)}
        >
          Отмена
        </button>
      </form>
    </main>
  );
}

export default CreateExchangePage;
