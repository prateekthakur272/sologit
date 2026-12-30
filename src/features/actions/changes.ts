/** Discarding, ignoring and undoing working tree changes. */
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import { hasRepo, report } from "./report";

export function confirmDiscardAll(message = "Permanently discard all unstaged modifications and untracked files in this repository?") {
  if (!hasRepo()) return;
  useUiStore
    .getState()
    .confirm({ title: "Discard All Changes", confirm: "Discard All", message, onOk: () => void useRepoStore.getState().discardAll() });
}

export function confirmDiscardFile(path: string, isUntracked: boolean) {
  useUiStore.getState().confirm({
    title: "Discard Changes",
    confirm: "Discard",
    message: isUntracked ? `Delete untracked file "${path}"?` : `Discard all unstaged changes in "${path}"?`,
    onOk: () => void useRepoStore.getState().discardFile(path, isUntracked),
  });
}

export async function untrackAndIgnore(path: string) {
  report(await useRepoStore.getState().untrackAndIgnore(path), `Untracked & ignored "${path}"`, "Failed to ignore");
}

export async function undoLastCommit() {
  if (!hasRepo()) return;
  report(await useRepoStore.getState().undoLastCommit(), "Undid last commit (changes staged)", "Nothing to undo");
}

export function confirmUndoLastCommit() {
  useUiStore.getState().confirm({
    title: "Undo Last Commit",
    message: "Soft-reset HEAD~1? Your committed changes will remain staged.",
    confirm: "Undo",
    onOk: () =>
      void useRepoStore
        .getState()
        .undoLastCommit()
        .then((ok) => ok && useUiStore.getState().showToast("Undid last commit")),
  });
}
