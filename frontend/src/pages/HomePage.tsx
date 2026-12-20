
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import './HomePage.css';
import { getErrorMessage } from '../services/errors';

interface Category {
  id: number;
  name: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface CatalogResult {
  key: string;
  items: Item[];
  pagination: Pagination | null;
  failed: boolean;
  errorMessage?: string;
}

const PAGE_SIZE = 12;
const SEARCH_DELAY_MS = 350;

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

  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<CatalogResult | null>(null);

  // Ключ запроса: пока он не совпал с ключом полученного ответа, идёт загрузка.
  const queryKey = JSON.stringify({ debouncedSearch, categoryId, page });
  const loading = result?.key !== queryKey;
  const items = result?.items ?? [];
  const pagination = result?.pagination ?? null;
  const error = result?.failed && !loading
    ? (result.errorMessage ?? 'Не удалось загрузить объявления')
    : '';

  useEffect(() => {
    api
      .get<Category[]>('/categories')
      .then((response) => setCategories(response.data))
      .catch(() => {
        // Без списка категорий поиск по названию всё равно работает.
      });
  }, []);

  // Поиск отправляется на сервер не на каждую букву, а после паузы в вводе.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, SEARCH_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    const key = queryKey;

    const params: Record<string, string | number> = {
      page,
      limit: PAGE_SIZE,
    };
    if (debouncedSearch) params.search = debouncedSearch;
    if (categoryId) params.categoryId = categoryId;

    api
      .get('/items', { params })
      .then((response) => {
        if (cancelled) return;
        setResult({
          key,
          items: response.data.items ?? response.data,
          pagination: response.data.pagination ?? null,
          failed: false,
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setResult({
          key,
          items: [],
          pagination: null,
          failed: true,
          errorMessage: getErrorMessage(err, 'Не удалось загрузить объявления'),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [queryKey, page, debouncedSearch, categoryId]);

  const hasFilters = search !== '' || categoryId !== '';

  const resetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setCategoryId('');
    setPage(1);
  };

  const goToPage = (nextPage: number) => {
    setPage(nextPage);
    document.getElementById('items')?.scrollIntoView({ behavior: 'smooth' });
  };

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

          <div className="header-controls">
            <select
              aria-label="Категория"
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Все категории</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              placeholder="Поиск объявлений..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {pagination && !loading && (
          <p className="catalog-found">
            Найдено объявлений: {pagination.total}
            {hasFilters && (
              <button
                type="button"
                className="catalog-reset"
                onClick={resetFilters}
              >
                Сбросить фильтры
              </button>
            )}
          </p>
        )}

        {loading && <p className="message">Загрузка объявлений...</p>}
        {error && <p className="message error">{error}</p>}

        {!loading && !error && items.length === 0 && (
          <p className="message">
            {hasFilters
              ? 'По вашему запросу ничего не найдено.'
              : 'Объявлений пока нет.'}
          </p>
        )}

        <div className="items-grid">
          {items.map((item) => (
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

        {pagination && pagination.totalPages > 1 && (
          <nav className="pagination" aria-label="Страницы каталога">
            <button
              type="button"
              disabled={pagination.page <= 1 || loading}
              onClick={() => goToPage(pagination.page - 1)}
            >
              ← Назад
            </button>
            <span>
              Страница {pagination.page} из {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() => goToPage(pagination.page + 1)}
            >
              Вперёд →
            </button>
          </nav>
        )}
      </section>
    </main>
  );
}

export default HomePage;
