import { Component, type ErrorInfo, type ReactNode } from "react";

import { FoxMascot } from "@/components/FoxMascot";

type Props = { children: ReactNode };
type State = { error: unknown };

export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error };
  }

  override componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  override render() {
    if (this.state.error === null) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md text-center">
          <FoxMascot className="mb-4" />
          <h1 className="text-xl font-semibold tracking-tight text-foreground">頁面載入失敗</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            系統出了一點問題，請重新整理或回到首頁。
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button
              onClick={() => this.setState({ error: null })}
              className="inline-flex items-center justify-center rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              再試一次
            </button>
            <a
              href="/"
              className="inline-flex items-center justify-center rounded-full border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            >
              回首頁
            </a>
          </div>
        </div>
      </div>
    );
  }
}
