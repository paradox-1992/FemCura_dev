import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('FemCura UI ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--fc-bg)] flex items-center justify-center p-6">
          <div className="max-w-md w-full fc-card rounded-[24px] p-6 space-y-4">
            <h2 className="font-display text-xl font-medium text-[var(--fc-text)]">
              Something interrupted your view
            </h2>
            <p className="text-sm text-[var(--fc-text-secondary)] leading-relaxed">
              Your logged cycle and nutrition data remain safe. Reload to resume your session.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="fc-btn-primary px-5 py-2.5 text-sm font-semibold cursor-pointer"
            >
              Reload FemCura
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
