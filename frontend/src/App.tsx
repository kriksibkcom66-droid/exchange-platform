import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProfilePage from './pages/ProfilePage';
import ProtectedRoute from './components/ProtectedRoute';
import CreateItemPage from './pages/CreateItemPage';
import EditItemPage from './pages/EditItemPage';
import CreateExchangePage from './pages/CreateExchangePage';
import ItemDetailsPage from './pages/ItemDetailsPage';
import './App.css';
function Header() {
  const token = localStorage.getItem('access_token');
  return <header className="site-header"><div className="header-inner">
    <Link className="logo" to="/">обмен<span>+</span></Link>
    <nav className="main-nav" aria-label="Основная навигация">
      <Link to="/">Каталог</Link>
      {token ? <><Link to="/create-item">Разместить вещь</Link><Link className="nav-cta" to="/profile">Личный кабинет</Link></> : <><Link to="/login">Войти</Link><Link className="nav-cta" to="/register">Присоединиться</Link></>}
    </nav>
  </div></header>;
}
function App() { return <BrowserRouter><Header /><Routes>
  <Route path="/" element={<HomePage />} /><Route path="/login" element={<LoginPage />} /><Route path="/register" element={<RegisterPage />} />
  <Route element={<ProtectedRoute />}>
    <Route path="/profile" element={<ProfilePage />} />
    <Route path="/create-item" element={<CreateItemPage />} />
    <Route path="/items/:id/edit" element={<EditItemPage />} />
    <Route path="/items/:id" element={<ItemDetailsPage />} />
    <Route
      path="/exchange-offers/create"
      element={<CreateExchangePage />}
    />
  </Route>
  <Route path="*" element={<Navigate to="/" replace />} />
</Routes></BrowserRouter>; }
export default App;
