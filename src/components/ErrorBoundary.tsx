import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.toLowerCase().includes('permission')) {
          readable =
            'This action requires authorized account permissions. Please sign in with an authorized account or contact AtlasBotany.';
        } else {
          readable = parsed.error;
        }
      }
    } catch {
      if (error.message) {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('AtlasBotany ErrorBoundary caught error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#E5ECE0] text-[#1D241B] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#EDF3E9] border border-[#BAC6B0] p-8 space-y-4">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#55614E]">AtlasBotany</p>
            <h1 className="font-serif text-2xl font-normal text-[#1D241B]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#3F4A39] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="px-5 py-2.5 bg-[#1D241B] text-[#E5ECE0] text-xs uppercase tracking-[0.18em] hover:bg-[#313B2E] transition-colors cursor-pointer"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
