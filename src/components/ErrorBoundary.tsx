import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Intentionally silent in UI; server/monitoring hooks can attach here.
  }

  override render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-[#FAF9F7] text-[#181816] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E4E0D8] p-8 text-center space-y-4">
            <h1 className="font-display text-3xl font-medium">Something went wrong</h1>
            <p className="text-sm text-[#5C584F] leading-relaxed">
              The storefront encountered an unexpected error. Your saved items and bag remain safely stored in your browser.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-[#181816] text-[#FAF9F7] hover:bg-[#2F2F2B] text-xs uppercase tracking-[0.14em] cursor-pointer"
            >
              Reload page
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
