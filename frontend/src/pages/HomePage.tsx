
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import './HomePage.css';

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

function HomePage() {
  const navigate = useNavigate();

  const [items, setItems] = useState<Item[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const response = await api.get('/items');
        setItems(response.data.items ?? response.data);
      } catch {
        setError('Не удалось загрузить объявления');
      } finally {
        setLoading(false);
      }
    };

    fetchItems();
  }, []);

  const filteredItems = items.filter((item) =>
    item.title.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <main className="home">
      <section className="hero">
        <span className="hero-kicker">Обмен вещами без лишних затрат</span>
        <h1>Меняй ненужное на нужное</h1>
        <p>Находи интересные вещи и обменивайся ими с другими людьми.</p>
        <a href="#items" className="hero-button">
          Смотреть объявления
        </a>
      </section>

      <section className="items-section" id="items">
        <div className="section-header">
          <div>
            <span className="eyebrow">СООБЩЕСТВО ОБМЕНА</span>
            <h2>Последние объявления</h2>
            <p>Найди что-нибудь интересное</p>
          </div>

          <input
            type="text"
            placeholder="Поиск объявлений..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading && <p className="message">Загрузка объявлений...</p>}
        {error && <p className="message error">{error}</p>}

        {!loading && !error && filteredItems.length === 0 && (
          <p className="message">Объявлений пока нет.</p>
        )}

        <div className="items-grid">
          {filteredItems.map((item) => (
            <article
              className="item-card"
              key={item.id}
              onClick={() => navigate(`/items/${item.id}`)}
              style={{ cursor: 'pointer' }}
            >
              <div className="item-image-wrap">
                {item.imagePath ? (
                  <img
                    src={`http://localhost:3000${item.imagePath}`}
                    alt={item.title}
                    className="item-image"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="item-no-image">Нет фотографии</div>
                )}
              </div>

              <div className="item-content">
                <span className="item-category">
                  {item.category?.name ?? 'Без категории'}
                </span>

                <h3>{item.title}</h3>
                <p>{item.description || 'Описание отсутствует'}</p>

                <div className="item-footer">
                  <span>{item.owner?.name ?? 'Пользователь'}</span>
                  <span className="item-status">
                    {item.status === 'available' ? 'Доступно' : 'Обмен завершён'}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

export default HomePage;
