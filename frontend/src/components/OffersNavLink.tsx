import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../services/api';
import { getStoredUser } from '../services/auth';

interface Offer {
  status: string;
  initiatorConfirmed: boolean;
  receiverConfirmed: boolean;
  initiator: { id: number };
  receiver: { id: number };
}

// Сколько предложений ждут действия пользователя:
// входящие без ответа + принятые, которые он ещё не подтвердил.
function countActionable(offers: Offer[], userId: number) {
  return offers.filter((offer) => {
    if (offer.status === 'pending') {
      return offer.receiver.id === userId;
    }

    if (offer.status === 'accepted') {
      if (offer.initiator.id === userId) return !offer.initiatorConfirmed;
      if (offer.receiver.id === userId) return !offer.receiverConfirmed;
    }

    return false;
  }).length;
}

const POLL_INTERVAL_MS = 20000;

function OffersNavLink() {
  const location = useLocation();
  const [count, setCount] = useState(0);

  useEffect(() => {
    const user = getStoredUser();

    if (!user) return;

    let cancelled = false;

    const refresh = () => {
      api
        .get<Offer[]>('/exchange-offers/my')
        .then((response) => {
          if (!cancelled) setCount(countActionable(response.data, user.id));
        })
        .catch(() => {
          // Ошибка сети не должна ломать шапку: оставляем прошлое значение.
        });
    };

    refresh();

    const timer = window.setInterval(refresh, POLL_INTERVAL_MS);
    window.addEventListener('offers-changed', refresh);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('offers-changed', refresh);
    };
    // Переход между страницами тоже обновляет счётчик.
  }, [location.pathname]);

  return (
    <Link to="/exchange-offers" className="nav-offers">
      Обмены
      {count > 0 && (
        <span
          className="nav-badge"
          title="Предложения, которые ждут вашего действия"
          aria-label={`Требуют действия: ${count}`}
        >
          {count > 9 ? '9+' : count}
        </span>
      )}
    </Link>
  );
}

export default OffersNavLink;
