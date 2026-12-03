import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Ocurrió un error inesperado.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--ink-primary)] p-6">
          <div className="max-w-md w-full bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-2xl p-8 text-center">
            <h1 className="font-display text-2xl font-bold mb-2">
              Algo salió mal al cargar la página
            </h1>
            <p className="text-sm text-[var(--ink-secondary)] mb-6 leading-relaxed">
              Intenta recargar la vista para restablecer la conexión con la barra de menú.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 min-h-[42px] bg-[var(--accent-cobalt)] hover:bg-[var(--accent-cobalt-hover)] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Recargar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
