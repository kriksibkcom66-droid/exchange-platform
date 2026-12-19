
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import './ProfilePage.css';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface Review {
  id: number;
  rating: number;
  comment: string | null;
  createdAt: string;
  author?: {
    id: number;
    name: string;
  };
}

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
}

interface Offer {
  id: number;
  status: string;
  initiator: { id: number; name: string };
  receiver: { id: number; name: string };
  offeredItem: { id: number; title: string };
  requestedItem: { id: number; title: string };
}

interface Rating {
  averageRating: number | null;
  reviewsCount: number;
}

function ProfilePage() {
  const navigate = useNavigate();

  const [myItems, setMyItems] = useState<Item[]>([]);
const [itemsLoading, setItemsLoading] = useState(true);
  const savedUser = localStorage.getItem('user');
  const user: User | null = savedUser ? JSON.parse(savedUser) : null;

  const [reviews, setReviews] = useState<Review[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [myReviews, setMyReviews] = useState<number[]>([]);
  const [rating, setRating] = useState<Rating>({
    averageRating: null,
    reviewsCount: 0,
  });

  const [ratings, setRatings] = useState<Record<number, number>>({});
  const [comments, setComments] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const loadProfileData = async () => {
      try {
        const [
          reviewsResponse,
          ratingResponse,
          offersResponse,
          myReviewsResponse,
          itemsResponse,
        ] = await Promise.all([
          api.get(`/reviews/user/${user.id}`),
          api.get(`/reviews/user/${user.id}/rating`),
          api.get('/exchange-offers/my'),
          api.get('/reviews/my'),
          api.get('/items/my'),
        ]);

        setReviews(reviewsResponse.data);
        setRating(ratingResponse.data);
        setOffers(offersResponse.data);
        setMyItems(itemsResponse.data);

        setMyReviews(
          myReviewsResponse.data.map(
            (review: { offer: { id: number } }) => review.offer.id,
          ),
        );
      } catch {
        setError('Не удалось загрузить данные профиля и отзывы');
      } finally {
        setLoading(false);
      }
    };

    loadProfileData();
  }, [user?.id]);

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const submitReview = async (offerId: number) => {
    setError('');
    setSuccess('');

    try {
      await api.post('/reviews', {
        offerId,
        rating: ratings[offerId] ?? 5,
        comment: comments[offerId] ?? '',
      });

      setMyReviews((previous) => [...previous, offerId]);
      setSuccess('Отзыв успешно опубликован!');

      const [reviewsResponse, ratingResponse] = await Promise.all([
        api.get(`/reviews/user/${user!.id}`),
        api.get(`/reviews/user/${user!.id}/rating`),
      ]);

      setReviews(reviewsResponse.data);
      setRating(ratingResponse.data);
    } catch (err: any) {
      setError(
        err.response?.data?.message || 'Не удалось отправить отзыв',
      );
    }
  };

  if (!user) {
    return <p>Информация о пользователе не найдена.</p>;
  }

  const completedOffers = offers.filter(
    (offer) =>
      offer.status === 'confirmed' &&
      (offer.initiator.id === user.id || offer.receiver.id === user.id),
  );
    const deleteItem = async (itemId: number) => {
    const confirmed = window.confirm(
      'Вы действительно хотите удалить это объявление?',
    );

    if (!confirmed) return;

    try {
      await api.delete(`/items/${itemId}`);

      setMyItems((previous) =>
        previous.filter((item) => item.id !== itemId),
      );
    } catch (error: any) {
      setError(
        error.response?.data?.message ||
        'Не удалось удалить объявление',
      );
    }
  };

  return (
    <main className="profile-container">
      <div className="profile-layout">
        <section className="profile-card">
          <div className="profile-avatar">
            {user.name.charAt(0).toUpperCase()}
          </div>

          <span className="eyebrow">ЛИЧНЫЙ КАБИНЕТ</span>
          <h1>{user.name}</h1>

          <div className="profile-info">
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>ID пользователя:</strong> {user.id}</p>
            <p><strong>Роль:</strong> {user.role}</p>
          </div>

          <div className="profile-rating">
            <span className="rating-star">★</span>
            <strong>
              {rating.averageRating !== null
                ? rating.averageRating.toFixed(2)
                : '—'}
            </strong>
            <span>
              ({rating.reviewsCount}{' '}
              {rating.reviewsCount === 1 ? 'отзыв' : 'отзывов'})
            </span>
          </div>

          <button
            className="auth-submit"
            onClick={() => navigate('/create-item')}
          >
            Добавить объявление
          </button>

          <button className="auth-submit" onClick={logout}>
            Выйти из аккаунта
          </button>
        </section>

        <div className="profile-content">
          <section className="profile-section">
            <span className="eyebrow">ОТЗЫВЫ</span>
            <h2>Что говорят обо мне</h2>

            {loading && <p>Загрузка отзывов...</p>}
            {error && <p className="form-error">{error}</p>}
            {success && <p className="form-success">{success}</p>}

            {!loading && reviews.length === 0 && (
              <p className="empty-reviews">Пока отзывов нет.</p>
            )}

            {reviews.map((review) => (
              <article className="review-card" key={review.id}>
                <div className="review-header">
                  <strong>{review.author?.name ?? 'Пользователь'}</strong>
                  <span className="review-stars">
                    {'★'.repeat(review.rating)}
                    {'☆'.repeat(5 - review.rating)}
                  </span>
                </div>

                <p>{review.comment || 'Без комментария'}</p>

                <time>
                  {new Date(review.createdAt).toLocaleDateString('ru-RU')}
                </time>
              </article>
            ))}
          </section>

          <section className="profile-section">
            <span className="eyebrow">ЗАВЕРШЁННЫЕ ОБМЕНЫ</span>
            <h2>Оставить отзыв</h2>

            {completedOffers.length === 0 && (
              <p className="empty-reviews">
                Завершённых обменов пока нет.
              </p>
            )}

            {completedOffers.map((offer) => {
              const alreadyReviewed = myReviews.includes(offer.id);

              return (
                <article className="review-card" key={offer.id}>
                  <strong>Обмен №{offer.id}</strong>

                  <p>
                    {offer.offeredItem.title} ↔ {offer.requestedItem.title}
                  </p>

                  {alreadyReviewed ? (
                    <p className="review-done">Вы уже оставили отзыв.</p>
                  ) : (
                    <div className="review-form">
                      <label>
                        Оценка
                        <select
                          value={ratings[offer.id] ?? 5}
                          onChange={(e) =>
                            setRatings((previous) => ({
                              ...previous,
                              [offer.id]: Number(e.target.value),
                            }))
                          }
                        >
                          {[5, 4, 3, 2, 1].map((value) => (
                            <option key={value} value={value}>
                              {value} из 5
                            </option>
                          ))}
                        </select>
                      </label>

                      <label>
                        Комментарий
                        <textarea
                          maxLength={1000}
                          placeholder="Расскажите, как прошёл обмен..."
                          value={comments[offer.id] ?? ''}
                          onChange={(e) =>
                            setComments((previous) => ({
                              ...previous,
                              [offer.id]: e.target.value,
                            }))
                          }
                        />
                      </label>

                      <button
                        className="auth-submit"
                        onClick={() => submitReview(offer.id)}
                      >
                        Отправить отзыв
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        </div>
      </div>
            <section className="profile-section">
        <span className="eyebrow">МОИ ПУБЛИКАЦИИ</span>
        <h2>Мои объявления</h2>

        {itemsLoading && <p>Загрузка объявлений...</p>}

        {!itemsLoading && myItems.length === 0 && (
          <p>У вас пока нет объявлений.</p>
        )}

        <div className="my-items-grid">
          {myItems.map((item) => (
            <article className="my-item-card" key={item.id}>
              {item.imagePath ? (
                <img
                  src={`http://localhost:3000${item.imagePath}`}
                  alt={item.title}
                />
              ) : (
                <div className="my-item-placeholder">
                  Нет фотографии
                </div>
              )}

              <div className="my-item-info">
                <h3>{item.title}</h3>

                <p>{item.category?.name}</p>

                <span>
                  {item.status === 'available'
                    ? 'Доступно для обмена'
                    : 'Обменено'}
                </span>
                <button
                  className="auth-submit"
                  onClick={() => navigate(`/items/${item.id}/edit`)}
                >
                  Редактировать
                </button>
                <button
                  className="auth-submit"
                  onClick={() => deleteItem(item.id)}
                >
                  Удалить объявление
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

export default ProfilePage;
