import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application render error', error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.error) return this.props.children;
    return (
      <div className="container-page flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
        <p className="eyebrow">Something went wrong</p>
        <h1 className="mt-3 font-display text-3xl font-semibold text-ink sm:text-4xl">
          We couldn&apos;t load the events
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-muted">
          Reload the page to try again. If this persists on GitHub Pages, check that the deployment uses GitHub Actions
          and that the site base path matches your repository name.
        </p>
        <button
          type="button"
          className="btn-primary mt-6"
          onClick={() => window.location.reload()}
        >
          Reload page
        </button>
      </div>
    );
  }
}
