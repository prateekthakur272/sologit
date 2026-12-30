import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

export const hasRepo = (repo: RepoController) => repo.activePath !== null;

/** Toasts the outcome of an operation, preferring Git's own message on failure. */
export function report(state: AppState, repo: RepoController, ok: boolean, success: string, failure: string) {
  state.showToast(ok ? success : (repo.error ?? failure));
}

/** Toasts the last Git error, when there is one. */
export function reportError(state: AppState, repo: RepoController) {
  if (repo.error !== null) state.showToast(repo.error);
}
