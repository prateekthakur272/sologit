import { getCurrentWindow } from "@tauri-apps/api/window";
import { Component, type ErrorInfo, type ReactNode } from "react";
import { Log } from "@/shared/lib/log";
import { cx } from "@/shared/lib/css";
import styles from "./ErrorBoundary.module.css";

/** Shows what went wrong instead of a blank window when rendering fails. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    Log.error("app", "Render failed", `${error.stack ?? error.message}\n${info.componentStack ?? ""}`);
    // The window starts hidden and is normally shown by the app that just failed.
    void getCurrentWindow()
      .show()
      .catch(() => {});
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div role="alert" className={cx("selectable", styles.crash)}>
        <p>Something went wrong. Restart the app to continue.</p>
        <pre className={styles.crashMessage}>{error.message}</pre>
      </div>
    );
  }
}
