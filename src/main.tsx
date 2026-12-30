/** Entry point: load the saved data, then render. */
import { createRoot } from "react-dom/client";
import { Root } from "@/app/Root";
import { AppMetadata } from "@/shared/lib/config";
import { Log } from "@/shared/lib/log";
import { AppStore } from "@/shared/lib/storage";
import { AppState } from "@/state/appState";
import { RepoController } from "@/state/repoController";

async function main() {
  await AppMetadata.load();
  await AppStore.load();
  createRoot(document.getElementById("root")!).render(<Root state={new AppState()} repo={new RepoController()} />);
}

window.addEventListener("unhandledrejection", (e) => Log.error("app", "Unhandled error", e.reason));
void main();
