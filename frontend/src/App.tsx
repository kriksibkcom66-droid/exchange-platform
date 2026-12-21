import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import AuthWatcher from './components/AuthWatcher';
import ErrorBoundary from './components/ErrorBoundary';
import { useIsAuthenticated } from './hooks/useAuth';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProfilePage from './pages/ProfilePage';
import ProtectedRoute from './components/ProtectedRoute';
import OffersNavLink from './components/OffersNavLink';
import CreateItemPage from './pages/CreateItemPage';
import EditItemPage from './pages/EditItemPage';
import CreateExchangePage from './pages/CreateExchangePage';
import ItemDetailsPage from './pages/ItemDetailsPage';
import ExchangeOffersPage from './pages/ExchangeOffersPage';
import ExchangeHistoryPage from './pages/ExchangeHistoryPage';
import ModerationPage from './pages/ModerationPage';
import ModeratorRoute from './components/ModeratorRoute';
import { getStoredUser } from './services/auth';
import './App.css';
function Header() {
  // Подписка на сессию: шапка меняется сразу после входа, выхода или истечения токена.
  const token = useIsAuthenticated();
  return <header className="site-header"><div className="header-inner">
    <Link className="logo" to="/">обмен<span>+</span></Link>
    <nav className="main-nav" aria-label="Основная навигация">
      <Link to="/">Каталог</Link>
      {token ? <><Link to="/create-item">Разместить вещь</Link><OffersNavLink /><Link className="nav-cta" to="/profile">Личный кабинет</Link></> : <><Link to="/login">Войти</Link><Link className="nav-cta" to="/register">Присоединиться</Link></>}
      {getStoredUser()?.role === 'moderator' && <Link to="/moderation">Модерация</Link>}
    </nav>
  </div></header>;
}
function App() { return <BrowserRouter><AuthWatcher /><Header /><ErrorBoundary><Routes>
  <Route path="/" element={<HomePage />} /><Route path="/login" element={<LoginPage />} /><Route path="/register" element={<RegisterPage />} />
  {/* Страница объявления открыта и гостям: для них показывается приглашение войти */}
  <Route path="/items/:id" element={<ItemDetailsPage />} />
  <Route element={<ProtectedRoute />}>
    <Route path="/profile" element={<ProfilePage />} />
    <Route path="/create-item" element={<CreateItemPage />} />
    <Route path="/items/:id/edit" element={<EditItemPage />} />
    <Route path="/exchange-offers" element={<ExchangeOffersPage />} />
    <Route path="/exchange-history" element={<ExchangeHistoryPage />} />
    <Route
      path="/exchange-offers/create"
      element={<CreateExchangePage />}
    />
  </Route>
    <Route element={<ModeratorRoute />}>
      <Route path="/moderation" element={<ModerationPage />} />
    </Route>
  <Route path="*" element={<Navigate to="/" replace />} />
</Routes></ErrorBoundary></BrowserRouter>; }
export default App;
