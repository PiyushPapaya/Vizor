import React, { Component, ErrorInfo, ReactNode } from 'react';
import i18n from '@/lib/i18n';
import { Button } from '@/components/ui/button';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Error Boundary component to catch and handle React errors gracefully
 * Prevents entire app crashes by showing fallback UI
 */
export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
    };
  }

  static getDerivedStateFromError(): Partial<ErrorBoundaryState> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div role="alert" className="flex h-full min-h-48 flex-col items-center justify-center gap-4 p-6 text-center">
          <h2 className="text-lg font-semibold">{i18n.t('errors.title')}</h2>
          <p className="max-w-[52ch] text-sm text-muted-foreground">{i18n.t('errors.explain')}</p>
          <div className="flex gap-2">
            <Button onClick={this.handleReset}>{i18n.t('errors.retry')}</Button>
            <Button variant="outline" onClick={() => window.location.reload()}>{i18n.t('errors.reload')}</Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
