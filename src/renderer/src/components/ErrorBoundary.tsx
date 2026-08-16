import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

/** Catches renderer crashes and offers a one-click reload instead of a blank window. */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(err: Error): State {
    return { hasError: true, message: err?.message ?? String(err) };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[renderer] error boundary caught:', error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <div className="error-boundary__card">
            <h1>Something went wrong</h1>
            <p>An unexpected error occurred in the interface. The DSH service keeps running.</p>
            <pre className="error-boundary__detail">{this.state.message}</pre>
            <button className="btn btn--primary" onClick={() => window.location.reload()}>
              Reload interface
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
