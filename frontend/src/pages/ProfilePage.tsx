
import { useNavigate } from 'react-router-dom';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

function ProfilePage() {
  const navigate = useNavigate();

  const savedUser = localStorage.getItem('user');
  const user: User | null = savedUser ? JSON.parse(savedUser) : null;

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  if (!user) {
    return <p>Информация о пользователе не найдена.</p>;
  }

  return (
    <main className="profile-container">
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
    </main>
  );
}

export default ProfilePage;
