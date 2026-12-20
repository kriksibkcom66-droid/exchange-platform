import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import './ExchangeOffersPage.css';
import './ExchangeHistoryPage.css';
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
  initiator: OfferUser;
  receiver: OfferUser;
  offeredItem: OfferItem;
  requestedItem: OfferItem;
}

type Filter = 'all' | 'confirmed' | 'rejected';

const STATUS_LABELS: Record<string, string> = {
  confirmed: 'Обмен завершён',
  rejected: 'Отклонено',
};

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'confirmed', label: 'Завершённые' },
  { value: 'rejected', label: 'Отклонённые' },
];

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

function ExchangeHistoryPage() {
  const user = getStoredUser();

  const [offers, setOffers] = useState<Offer[]>([]);
  const [reviewedOfferIds, setReviewedOfferIds] = useState<number[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      api.get<Offer[]>('/exchange-offers/my'),
      api.get<{ offer: { id: number } }[]>('/reviews/my'),
    ])
      .then(([offersResult, reviewsResult]) => {
        if (cancelled) return;

        if (offersResult.status === 'fulfilled') {
          setOffers(offersResult.value.data);
        } else {
          setError(
            getErrorMessage(
              offersResult.reason,
              'Не удалось загрузить историю обменов',
            ),
          );
        }

        if (reviewsResult.status === 'fulfilled') {
          setReviewedOfferIds(
            reviewsResult.value.data.map((review) => review.offer.id),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!user) {
    return <p>Информация о пользователе не найдена.</p>;
  }

  const history = offers.filter(
    (offer) => offer.status === 'confirmed' || offer.status === 'rejected',
  );
  const visible =
    filter === 'all'
      ? history
      : history.filter((offer) => offer.status === filter);

  return (
    <main className="offers-container">
      <section className="offers-page">
        <span className="eyebrow">ИСТОРИЯ</span>
        <h1>История обменов</h1>

        <div className="offers-tabs" role="tablist">
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              className={filter === value ? 'active' : ''}
              onClick={() => setFilter(value)}
            >
              {label} (
              {value === 'all'
                ? history.length
                : history.filter((offer) => offer.status === value).length}
              )
            </button>
          ))}
        </div>

        {error && <p className="form-error">{error}</p>}
        {loading && <p>Загрузка истории...</p>}

        {!loading && !error && visible.length === 0 && (
          <p className="offers-empty">
            {history.length === 0
              ? 'Завершённых и отклонённых обменов пока нет.'
              : 'В этой категории обменов нет.'}
          </p>
        )}

        {visible.map((offer) => {
          const isInitiator = offer.initiator.id === user.id;
          const counterpart = isInitiator ? offer.receiver : offer.initiator;
          const gave = isInitiator ? offer.offeredItem : offer.requestedItem;
          const got = isInitiator ? offer.requestedItem : offer.offeredItem;
          const confirmed = offer.status === 'confirmed';
          const reviewed = reviewedOfferIds.includes(offer.id);

          return (
            <article className="offer-card" key={offer.id}>
              <header className="offer-header">
                <div>
                  <strong>Обмен №{offer.id}</strong>
                  <span className="offer-meta">
                    {isInitiator ? 'Вы предложили' : 'Вам предложил(а)'}:{' '}
                    {counterpart.name} ·{' '}
                    {new Date(offer.createdAt).toLocaleDateString('ru-RU')}
                  </span>
                </div>
                <span className={`offer-status offer-status-${offer.status}`}>
                  {STATUS_LABELS[offer.status]}
                </span>
              </header>

              <div className="offer-items">
                <ItemPreview
                  item={gave}
                  caption={confirmed ? 'Вы отдали' : 'Вы отдавали'}
                />
                <span className="offer-arrow" aria-hidden="true">
                  ⇄
                </span>
                <ItemPreview
                  item={got}
                  caption={confirmed ? 'Вы получили' : 'Вы могли получить'}
                />
              </div>

              {confirmed && (
                <p className="offer-note history-review">
                  {reviewed ? (
                    'Вы оставили отзыв об этом обмене.'
                  ) : (
                    <>
                      Отзыв ещё не оставлен —{' '}
                      <Link to="/profile">написать в личном кабинете</Link>.
                    </>
                  )}
                </p>
              )}
            </article>
          );
        })}

        <p className="history-back">
          <Link to="/exchange-offers">← К текущим предложениям</Link>
        </p>
      </section>
    </main>
  );
}

export default ExchangeHistoryPage;
