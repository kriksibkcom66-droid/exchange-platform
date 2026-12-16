
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  useLocation,
} from 'react-router-dom';

import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProfilePage from './pages/ProfilePage';
import ProtectedRoute from './components/ProtectedRoute';
import CreateItemPage from './pages/CreateItemPage';
import './App.css';

function Header() {
  const location = useLocation();
  const token = localStorage.getItem('access_token');

  return (
    <header className="header">
      <Link className="logo" to="/">
        Обмен<span>+</span>
      </Link>

      <nav>
        <Link to="/">Главная</Link>

        {token ? (
          <Link to="/profile">Личный кабинет</Link>
        ) : (
          <>
            <Link to="/login">Войти</Link>
            <Link className="nav-register" to="/register">
              Регистрация
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Header />

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/create-item" element={<CreateItemPage />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
