import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  failed: boolean;
}

// Последняя линия защиты: неожиданная ошибка отрисовки не оставляет белый экран.
class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Ошибка интерфейса:', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <main className="auth-container">
        <div className="auth-card">
          <div className="auth-heading">
            <span className="eyebrow">ЧТО-ТО ПОШЛО НЕ ТАК</span>
            <h1>Страница не открылась</h1>
            <p>Произошла непредвиденная ошибка. Обновите страницу.</p>
          </div>
          <button
            className="auth-submit"
            type="button"
            onClick={() => window.location.assign('/')}
          >
            На главную
          </button>
        </div>
      </main>
    );
  }
}

export default ErrorBoundary;
