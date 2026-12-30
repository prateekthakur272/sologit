/** Discarding, ignoring and undoing working tree changes. */
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import { hasRepo, report } from "./report";

export function confirmDiscardAll(
  state: AppState,
  repo: RepoController,
  message = "Permanently discard all unstaged modifications and untracked files in this repository?",
) {
  if (!hasRepo(repo)) return;
  state.confirm({ title: "Discard All Changes", confirm: "Discard All", message, onOk: () => void repo.discardAll() });
}

export function confirmDiscardFile(state: AppState, repo: RepoController, path: string, isUntracked: boolean) {
  state.confirm({
    title: "Discard Changes",
    confirm: "Discard",
    message: isUntracked ? `Delete untracked file "${path}"?` : `Discard all unstaged changes in "${path}"?`,
    onOk: () => void repo.discardFile(path, isUntracked),
  });
}

export async function untrackAndIgnore(state: AppState, repo: RepoController, path: string) {
  report(state, repo, await repo.untrackAndIgnore(path), `Untracked & ignored "${path}"`, "Failed to ignore");
}

export async function undoLastCommit(state: AppState, repo: RepoController) {
  if (!hasRepo(repo)) return;
  report(state, repo, await repo.undoLastCommit(), "Undid last commit (changes staged)", "Nothing to undo");
}

export function confirmUndoLastCommit(state: AppState, repo: RepoController) {
  state.confirm({
    title: "Undo Last Commit",
    message: "Soft-reset HEAD~1? Your committed changes will remain staged.",
    confirm: "Undo",
    onOk: () => void repo.undoLastCommit().then((ok) => ok && state.showToast("Undid last commit")),
  });
}
