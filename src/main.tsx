/** Entry point: load the saved data, then render. */
// Global styles first: CSS Modules come later and win ties.
import "@/app/styles.css";
import { createRoot } from "react-dom/client";
import { ErrorBoundary } from "@/app/ErrorBoundary";
import { Root } from "@/app/Root";
import { AppMetadata } from "@/shared/lib/config";
import { Log } from "@/shared/lib/log";
import { AppStore } from "@/shared/lib/storage";
import { useAppStore } from "@/state/appStore";
import { useGitHubStore } from "@/state/githubStore";

async function main() {
  await AppMetadata.load();
  await AppStore.load();
  useAppStore.getState().reloadFromStorage();
  useGitHubStore.getState().reloadFromStorage();
  createRoot(document.getElementById("root")!).render(
    <ErrorBoundary>
      <Root />
    </ErrorBoundary>,
  );
}

window.addEventListener("unhandledrejection", (e) => Log.error("app", "Unhandled error", e.reason));
void main();
