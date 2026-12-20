import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import './ExchangeOffersPage.css';
import { getStoredUser } from '../services/auth';
import { getErrorMessage } from '../services/errors';

interface OfferItem {
  id: number;
  title: string;
  imagePath: string | null;
}

interface OfferUser {
  id: number;
  name: string;
}

interface Offer {
  id: number;
  status: string;
  createdAt: string;
  initiatorConfirmed: boolean;
  receiverConfirmed: boolean;
  initiator: OfferUser;
  receiver: OfferUser;
  offeredItem: OfferItem;
  requestedItem: OfferItem;
}

type Tab = 'incoming' | 'outgoing';

const STATUS_LABELS: Record<string, string> = {
  pending: 'Ожидает ответа',
  accepted: 'Принято',
  rejected: 'Отклонено',
  confirmed: 'Обмен завершён',
};

function ItemPreview({ item, caption }: { item: OfferItem; caption: string }) {
  return (
    <Link className="offer-item" to={`/items/${item.id}`}>
      {item.imagePath ? (
        <img src={`http://localhost:3000${item.imagePath}`} alt={item.title} />
      ) : (
        <div className="offer-item-placeholder">Нет фото</div>
      )}
      <span className="offer-item-caption">{caption}</span>
      <strong>{item.title}</strong>
    </Link>
  );
}

function ConfirmBlock({
  offer,
  userId,
  busy,
  onConfirm,
}: {
  offer: Offer;
  userId: number;
  busy: boolean;
  onConfirm: () => void;
}) {
  const isInitiator = offer.initiator.id === userId;
  const myConfirmed = isInitiator
    ? offer.initiatorConfirmed
    : offer.receiverConfirmed;
  const otherConfirmed = isInitiator
    ? offer.receiverConfirmed
    : offer.initiatorConfirmed;
  const otherName = isInitiator ? offer.receiver.name : offer.initiator.name;

  return (
    <div className="offer-confirm">
      <ul className="offer-confirm-list">
        <li className={myConfirmed ? 'done' : ''}>
          Вы: {myConfirmed ? 'подтвердили' : 'ещё не подтвердили'}
        </li>
        <li className={otherConfirmed ? 'done' : ''}>
          {otherName}: {otherConfirmed ? 'подтвердил(а)' : 'ещё не подтвердил(а)'}
        </li>
      </ul>

      {myConfirmed ? (
        <p className="offer-note">Ждём подтверждения от второй стороны.</p>
      ) : (
        <button
          type="button"
          className="offer-accept"
          disabled={busy}
          onClick={onConfirm}
        >
          Подтвердить обмен
        </button>
      )}
    </div>
  );
}

function ExchangeOffersPage() {
  const user = getStoredUser();

  const [offers, setOffers] = useState<Offer[]>([]);
  const [tab, setTab] = useState<Tab>('incoming');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchOffers = useCallback(async () => {
    const response = await api.get<Offer[]>('/exchange-offers/my');
    setOffers(response.data);
  }, []);

  useEffect(() => {
    let cancelled = false;

    api
      .get<Offer[]>('/exchange-offers/my')
      .then((response) => {
        if (!cancelled) setOffers(response.data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Не удалось загрузить предложения обмена'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleAction = async (offerId: number, action: 'accept' | 'reject' | 'confirm') => {
    if (action === 'reject' && !window.confirm('Отклонить это предложение?')) {
      return;
    }

    setError('');
    setSuccess('');
    setBusyId(offerId);

    try {
      await api.patch(`/exchange-offers/${offerId}/${action}`);
      const messages = {
        accept: 'Предложение принято',
        reject: 'Предложение отклонено',
        confirm: 'Ваше подтверждение сохранено',
      };
      setSuccess(messages[action]);
      window.dispatchEvent(new Event('offers-changed'));
      await fetchOffers();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Не удалось выполнить действие'));
    } finally {
      setBusyId(null);
    }
  };

  if (!user) {
    return <p>Информация о пользователе не найдена.</p>;
  }

  const incoming = offers.filter((offer) => offer.receiver.id === user.id);
  const outgoing = offers.filter((offer) => offer.initiator.id === user.id);
  const visible = tab === 'incoming' ? incoming : outgoing;
  const pendingIncoming = incoming.filter(
    (offer) => offer.status === 'pending',
  ).length;

  return (
    <main className="offers-container">
      <section className="offers-page">
        <span className="eyebrow">ОБМЕНЫ</span>
        <h1>Предложения обмена</h1>
        <p className="offers-history-link">
          <Link to="/exchange-history">История обменов →</Link>
        </p>

        <div className="offers-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'incoming'}
            className={tab === 'incoming' ? 'active' : ''}
            onClick={() => setTab('incoming')}
          >
            Входящие ({incoming.length})
            {pendingIncoming > 0 && (
              <span className="offers-badge">{pendingIncoming}</span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'outgoing'}
            className={tab === 'outgoing' ? 'active' : ''}
            onClick={() => setTab('outgoing')}
          >
            Исходящие ({outgoing.length})
          </button>
        </div>

        {error && <p className="form-error">{error}</p>}
        {success && <p className="form-success">{success}</p>}
        {loading && <p>Загрузка предложений...</p>}

        {!loading && visible.length === 0 && (
          <p className="offers-empty">
            {tab === 'incoming'
              ? 'Входящих предложений пока нет.'
              : 'Вы пока не отправляли предложений.'}
          </p>
        )}

        {visible.map((offer) => {
          const isIncoming = tab === 'incoming';
          const counterpart = isIncoming ? offer.initiator : offer.receiver;

          return (
            <article className="offer-card" key={offer.id}>
              <header className="offer-header">
                <div>
                  <strong>Обмен №{offer.id}</strong>
                  <span className="offer-meta">
                    {isIncoming ? 'От' : 'Кому'}: {counterpart.name} ·{' '}
                    {new Date(offer.createdAt).toLocaleDateString('ru-RU')}
                  </span>
                </div>
                <span className={`offer-status offer-status-${offer.status}`}>
                  {STATUS_LABELS[offer.status] ?? offer.status}
                </span>
              </header>

              <div className="offer-items">
                <ItemPreview
                  item={offer.offeredItem}
                  caption={isIncoming ? 'Вам предлагают' : 'Вы отдаёте'}
                />
                <span className="offer-arrow" aria-hidden="true">
                  ⇄
                </span>
                <ItemPreview
                  item={offer.requestedItem}
                  caption={isIncoming ? 'Вы отдаёте' : 'Вы хотите получить'}
                />
              </div>

              {offer.status === 'accepted' && (
                <ConfirmBlock
                  offer={offer}
                  userId={user.id}
                  busy={busyId === offer.id}
                  onConfirm={() => handleAction(offer.id, 'confirm')}
                />
              )}

              {offer.status === 'confirmed' && (
                <p className="offer-note offer-note-done">
                  Обмен завершён: вещи сменили владельцев. Отзыв можно оставить
                  в <Link to="/profile">личном кабинете</Link>.
                </p>
              )}

              {isIncoming && offer.status === 'pending' && (
                <div className="offer-actions">
                  <button
                    type="button"
                    className="offer-accept"
                    disabled={busyId === offer.id}
                    onClick={() => handleAction(offer.id, 'accept')}
                  >
                    Принять
                  </button>
                  <button
                    type="button"
                    className="offer-reject"
                    disabled={busyId === offer.id}
                    onClick={() => handleAction(offer.id, 'reject')}
                  >
                    Отклонить
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </section>
    </main>
  );
}

export default ExchangeOffersPage;
