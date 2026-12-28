import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    const readable =
      error.message && error.message.length < 180
        ? error.message
        : 'Something went wrong. Please reload the app and try again.';
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7F9FC] dark:bg-[#0D1117] px-6 py-12">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#161B22] border border-[#E5E9F0] dark:border-[#21262D] p-8 text-center">
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-300">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-semibold text-[#111827] dark:text-[#F1F5F9]">
              Unable to complete request
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#4B5563] dark:text-[#94A3B8]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1A56DB] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E40AF] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
