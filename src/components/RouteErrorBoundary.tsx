import { Component, type ErrorInfo, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button, Card } from "@/components/ui";
import { reloadOnceForNewDeploy } from "@/lib/newDeploy";

/**
 * A page that crashes, or whose file fails to load, stays inside the shell (Cosora-Admin review 2026-12-04, AR2-M1).
 * Without a boundary React removed the whole app: no sidebar, no message, and Back didn't bring it back. The buyer app
 * has had RouteErrorBoundary since 2026-10-18.
 *
 * `variant="page"` sits inside the shell around one section (Shell keys it on the route, so moving to another section
 * starts clean); `variant="app"` wraps everything, for a crash in the shell or the sign-in pages.
 */

/** A lazily loaded page file that the browser could not fetch: usually a deploy replaced it while the tab was open. */
export function isChunkLoadError(error: unknown): boolean {
  const text = `${(error as { name?: string })?.name ?? ""} ${(error as { message?: string })?.message ?? String(error)}`;
  return /ChunkLoadError|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i.test(
    text,
  );
}

interface Props {
  variant: "page" | "app";
  children: ReactNode;
}

interface State {
  error: unknown;
}

export class RouteErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    // A new deploy replaced the page's file: fetch the new files once (newDeploy.ts holds back a reload loop).
    if (isChunkLoadError(error) && reloadOnceForNewDeploy()) return;
    console.error("[Cosora-Admin] a page crashed", error, info.componentStack);
  }

  private retry = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    if (error === null) return this.props.children;

    const chunk = isChunkLoadError(error);
    const title = chunk ? "This section couldn't load" : "Something went wrong on this page";
    const body = chunk
      ? "Its file didn't arrive, usually because Cosora-Admin was updated while this tab was open or the connection dropped. Reload to get the latest version."
      : "Nothing you saved is lost. Try again, or reload the page. If it keeps happening, tell the team what you were doing.";
    const detail = (error as { message?: string })?.message ?? String(error);

    const card = (
      <div role="alert" className="max-w-lg">
      <Card>
        <h1 className="font-display text-base font-bold text-ink">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">{body}</p>
        {!chunk && detail && (
          <p className="mt-2 break-words rounded-md bg-surface-2 px-2 py-1 font-mono text-xs text-ink-muted">{detail.slice(0, 300)}</p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => window.location.reload()}>
            Reload
          </Button>
          {!chunk && <Button onClick={this.retry}>Try again</Button>}
          {this.props.variant === "page" && (
            <Link
              to="/"
              onClick={this.retry}
              className="inline-flex items-center rounded-lg px-3 text-sm text-ink-muted hover:bg-surface-2 hover:text-ink"
            >
              Go to your first section
            </Link>
          )}
        </div>
      </Card>
      </div>
    );

    if (this.props.variant === "page") return card;
    return <div className="flex min-h-[100dvh] items-center justify-center bg-canvas p-6">{card}</div>;
  }
}
