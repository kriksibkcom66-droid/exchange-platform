import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { getStoredUser } from '../services/auth';
import { getErrorMessage } from '../services/errors';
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
    id?: number;
    name: string;
  };
}

// Возвращает текст ошибки или null, если выбор допустим.
function validateOffer(
  offeredItemId: string,
  requestedItemId: number | null,
  myItems: Item[],
): string | null {
  if (!offeredItemId) return 'Выбери свою вещь для обмена';

  const offered = myItems.find((item) => String(item.id) === offeredItemId);

  if (!offered) return 'Выбрана вещь, которой нет в твоём списке';
  if (offered.status !== 'available') return 'Эта вещь уже недоступна для обмена';
  if (offered.id === requestedItemId) {
    return 'Нельзя предложить обмен вещи на саму себя';
  }

  return null;
}

function CreateExchangePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const currentUser = getStoredUser();

  const rawRequestedId = searchParams.get('requestedItemId');
  const requestedItemId = /^[1-9]\d*$/.test(rawRequestedId ?? '')
    ? Number(rawRequestedId)
    : null;

  const [myItems, setMyItems] = useState<Item[]>([]);
  const [requestedItem, setRequestedItem] = useState<Item | null>(null);
  const [offeredItemId, setOfferedItemId] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [loading, setLoading] = useState(requestedItemId !== null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(
    requestedItemId === null ? 'Не указано объявление для обмена' : '',
  );

  useEffect(() => {
    if (requestedItemId === null) return;

    let cancelled = false;

    Promise.all([
      api.get<Item[]>('/items/my'),
      api.get<Item>(`/items/${requestedItemId}`),
    ])
      .then(([myItemsResponse, requestedResponse]) => {
        if (cancelled) return;

        setMyItems(
          myItemsResponse.data.filter((item) => item.status === 'available'),
        );
        setRequestedItem(requestedResponse.data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Не удалось загрузить данные для обмена'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [requestedItemId]);

  // Причина, по которой отправить предложение нельзя вообще.
  const blockedReason = !requestedItem
    ? ''
    : requestedItem.owner?.id !== undefined &&
        requestedItem.owner.id === currentUser?.id
      ? 'Это твоё объявление: предложить обмен самому себе нельзя.'
      : requestedItem.status !== 'available'
        ? 'Эта вещь уже обменена, предложить обмен нельзя.'
        : '';

  const handleSelect = (value: string) => {
    setOfferedItemId(value);
    if (fieldError) setFieldError(validateOffer(value, requestedItemId, myItems) ?? '');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const problem = validateOffer(offeredItemId, requestedItemId, myItems);
    setFieldError(problem ?? '');

    if (problem || requestedItemId === null) return;

    try {
      setSaving(true);

      await api.post('/exchange-offers', {
        offeredItemId: Number(offeredItemId),
        requestedItemId,
      });

      window.dispatchEvent(new Event('offers-changed'));
      navigate('/exchange-offers');
    } catch (err) {
      setError(getErrorMessage(err, 'Не удалось отправить предложение'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p>Загрузка...</p>;
  }

  if (!requestedItem) {
    return (
      <main className="create-page">
        <div className="create-card">
          <h1>Предложение обмена</h1>
          <div className="create-error" role="alert">
            {error || 'Объявление не найдено'}
          </div>
          <Link className="create-link" to="/">
            ← К каталогу
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="create-page">
      <form className="create-card" onSubmit={handleSubmit} noValidate>
        <h1>Предложение обмена</h1>
        <p>Выбери вещь, которую готов обменять.</p>

        {error && <div className="create-error" role="alert">{error}</div>}
        {blockedReason && <div className="create-notice">{blockedReason}</div>}

        <div>
          <h3>Ты хочешь получить:</h3>
          <p><strong>{requestedItem.title}</strong></p>
          <p>{requestedItem.owner?.name ?? 'Владелец объявления'}</p>
        </div>

        <label htmlFor="offered-item">Твоя вещь для обмена</label>

        {myItems.length > 0 ? (
          <>
            <select
              id="offered-item"
              value={offeredItemId}
              onChange={(e) => handleSelect(e.target.value)}
              aria-invalid={Boolean(fieldError)}
              aria-describedby={fieldError ? 'offered-item-error' : undefined}
              disabled={Boolean(blockedReason)}
            >
              <option value="">Выбери объявление</option>
              {myItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
            {fieldError && (
              <span className="field-error" id="offered-item-error">
                {fieldError}
              </span>
            )}
          </>
        ) : (
          <div className="create-notice">
            У тебя пока нет доступных вещей для обмена.{' '}
            <Link to="/create-item">Разместить вещь</Link>
          </div>
        )}

        <button
          type="submit"
          disabled={saving || myItems.length === 0 || Boolean(blockedReason)}
        >
          {saving ? 'Отправка...' : 'Отправить предложение'}
        </button>

        <button type="button" onClick={() => navigate(-1)}>
          Отмена
        </button>
      </form>
    </main>
  );
}

export default CreateExchangePage;
