import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let message = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        message = parsed.error;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F6F5F2] dark:bg-[#0C0F14] text-[#14171D] dark:text-[#F2F1ED]">
          <div className="max-w-md w-full p-8 rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#141820] text-center space-y-5">
            <div className="w-12 h-12 mx-auto rounded-full bg-amber-500/15 text-amber-500 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-semibold">Something interrupted playback</h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 break-words">
                {this.state.message}
              </p>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-amber-500 text-[#0C0F14] hover:bg-amber-400 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload FrameStage
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
