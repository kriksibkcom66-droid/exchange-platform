
import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import './ModerationPage.css';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

interface Item {
  id: number;
  title: string;
  description: string | null;
  imagePath: string | null;
  status: string;
  owner: {
    id: number;
    name: string;
    email: string;
  };
  category: {
    id: number;
    name: string;
  };
}

type RoleFilter = 'all' | 'user' | 'moderator';

function getErrorMessage(error: unknown): string {
  const response = error as {
    response?: { data?: { message?: string | string[] } };
  };

  const message = response.response?.data?.message;

  if (Array.isArray(message)) {
    return message.join(', ');
  }

  return message || 'Произошла ошибка. Попробуйте ещё раз.';
}

export default function ModerationPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [items, setItems] = useState<Item[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');

  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  const loadData = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);

    setError('');

    try {
      const [usersResponse, itemsResponse] = await Promise.all([
        api.get<User[]>('/admin/users'),
        api.get<Item[]>('/admin/items'),
      ]);

      setUsers(usersResponse.data);
      setItems(itemsResponse.data);
    } catch (error) {
      console.error('Ошибка загрузки панели модератора:', error);
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(true);
  }, [loadData]);

  const moderatorsCount = users.filter(
    (user) => user.role === 'moderator',
  ).length;

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch =
        user.name.toLowerCase().includes(search.toLowerCase()) ||
        user.email.toLowerCase().includes(search.toLowerCase());

      const matchesRole =
        roleFilter === 'all' || user.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const handleDeleteUser = async (user: User) => {
    if (user.role === 'moderator') {
      alert('Нельзя удалить модератора.');
      return;
    }

    const confirmed = window.confirm(
      `Удалить пользователя ${user.name}?\n\nТакже будут удалены его объявления и связанные данные.`,
    );

    if (!confirmed) return;

    setDeletingKey(`user-${user.id}`);

    try {
      await api.delete(`/admin/users/${user.id}`);

      await loadData();

      alert('Пользователь успешно удалён.');
    } catch (error) {
      console.error('Ошибка удаления пользователя:', error);
      alert(getErrorMessage(error));
    } finally {
      setDeletingKey(null);
    }
  };

  const handleDeleteItem = async (item: Item) => {
    const confirmed = window.confirm(
      `Удалить объявление «${item.title}»?`,
    );

    if (!confirmed) return;

    setDeletingKey(`item-${item.id}`);

    try {
      await api.delete(`/admin/items/${item.id}`);

      await loadData();

      alert('Объявление успешно удалено.');
    } catch (error) {
      console.error('Ошибка удаления объявления:', error);
      alert(getErrorMessage(error));
    } finally {
      setDeletingKey(null);
    }
  };

  return (
    <main className="moderation-page">
      <div className="moderation-container">

        <div className="moderation-heading">
          <div>
            <span className="moderation-label">
              УПРАВЛЕНИЕ ПЛАТФОРМОЙ
            </span>
            <h1>Панель модератора</h1>
            <p>
              Контролируйте пользователей и следите за порядком на платформе.
            </p>
          </div>

          <div className="moderation-status">
            <span className="status-dot"></span>
            Панель управления
          </div>
        </div>

        <section className="moderation-stats">
          <div className="stat-card">
            <div className="stat-icon">👥</div>
            <div>
              <span>Всего пользователей</span>
              <strong>{loading ? '—' : users.length}</strong>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">🛡️</div>
            <div>
              <span>Модераторы</span>
              <strong>{loading ? '—' : moderatorsCount}</strong>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">👤</div>
            <div>
              <span>Обычные пользователи</span>
              <strong>
                {loading ? '—' : users.length - moderatorsCount}
              </strong>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">📦</div>
            <div>
              <span>Всего объявлений</span>
              <strong>{loading ? '—' : items.length}</strong>
            </div>
          </div>
        </section>

        {error && (
          <div className="moderation-message error">
            {error}
          </div>
        )}

        {/* Пользователи */}
        <section className="users-section">
          <div className="users-heading">
            <div>
              <h2>Пользователи</h2>
              <p>Список зарегистрированных пользователей платформы</p>
            </div>

            <span className="users-count">
              {users.length} пользователей
            </span>
          </div>

          <div className="users-toolbar">
            <input
              type="text"
              placeholder="Поиск по имени или email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={roleFilter}
              onChange={(e) =>
                setRoleFilter(e.target.value as RoleFilter)
              }
            >
              <option value="all">Все роли</option>
              <option value="user">Пользователи</option>
              <option value="moderator">Модераторы</option>
            </select>
          </div>

          {loading ? (
            <div className="moderation-message">
              Загрузка пользователей...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="moderation-message">
              Пользователи не найдены.
            </div>
          ) : (
            <div className="users-table-wrapper">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Пользователь</th>
                    <th>Email</th>
                    <th>Роль</th>
                    <th>Дата регистрации</th>
                    <th>Действие</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td className="user-id">#{user.id}</td>

                      <td className="user-name">{user.name}</td>

                      <td>{user.email}</td>

                      <td>
                        <span
                          className={`role-badge ${
                            user.role === 'moderator'
                              ? 'moderator'
                              : 'user'
                          }`}
                        >
                          {user.role === 'moderator'
                            ? 'Модератор'
                            : 'Пользователь'}
                        </span>
                      </td>

                      <td>
                        {user.createdAt
                          ? new Date(user.createdAt).toLocaleDateString('ru-RU')
                          : '—'}
                      </td>

                      <td>
                        {user.role === 'moderator' ? (
                          <span className="protected-label">
                            Защищён
                          </span>
                        ) : (
                          <button
                            className="delete-button"
                            disabled={deletingKey !== null}
                            onClick={() => handleDeleteUser(user)}
                          >
                            {deletingKey === `user-${user.id}`
                              ? 'Удаление...'
                              : 'Удалить'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Объявления */}
        <section className="users-section items-section">
          <div className="users-heading">
            <div>
              <h2>Объявления</h2>
              <p>Управление объявлениями пользователей</p>
            </div>

            <span className="users-count">
              {items.length} объявлений
            </span>
          </div>

          {loading ? (
            <div className="moderation-message">
              Загрузка объявлений...
            </div>
          ) : items.length === 0 ? (
            <div className="moderation-message">
              Объявлений пока нет.
            </div>
          ) : (
            <div className="users-table-wrapper">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Название</th>
                    <th>Категория</th>
                    <th>Автор</th>
                    <th>Статус</th>
                    <th>Действие</th>
                  </tr>
                </thead>

                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td className="user-id">#{item.id}</td>

                      <td className="user-name">{item.title}</td>

                      <td>{item.category?.name || '—'}</td>

                      <td>
                        <div>{item.owner?.name || '—'}</div>
                        <span className="item-owner-email">
                          {item.owner?.email || ''}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`item-status ${
                            item.status === 'exchanged'
                              ? 'exchanged'
                              : 'available'
                          }`}
                        >
                          {item.status === 'exchanged'
                            ? 'Обменено'
                            : 'Доступно'}
                        </span>
                      </td>

                      <td>
                        <button
                          className="delete-button"
                          disabled={
                            deletingKey !== null ||
                            item.status === 'exchanged'
                          }
                          title={
                            item.status === 'exchanged'
                              ? 'Нельзя удалить объявление с завершённым обменом'
                              : 'Удалить объявление'
                          }
                          onClick={() => handleDeleteItem(item)}
                        >
                          {deletingKey === `item-${item.id}`
                            ? 'Удаление...'
                            : 'Удалить'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
