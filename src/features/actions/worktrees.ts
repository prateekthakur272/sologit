import { Platform } from "@/shared/lib/platform";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import { hasRepo, reportError } from "./report";

export function promptAddWorktree({ pickerTitle = "Worktree Folder", announceFailure = true } = {}) {
  if (!hasRepo()) return;
  useUiStore.getState().prompt({
    title: "Add Worktree",
    label: "Existing branch name",
    confirm: "Choose Folder…",
    onOk: async (branch) => {
      const dir = await Platform.pickDirectory(pickerTitle);
      if (dir === null) return;
      if (await useRepoStore.getState().createWorktree(dir, branch)) useUiStore.getState().showToast(`Added worktree for ${branch}`);
      else if (announceFailure) reportError();
    },
  });
}

export function confirmRemoveWorktree(path: string) {
  useUiStore.getState().confirm({
    title: "Remove Worktree",
    message: `Remove linked worktree at "${path}"?`,
    confirm: "Remove",
    onOk: () =>
      void useRepoStore
        .getState()
        .removeWorktree(path)
        .then((ok) => ok && useUiStore.getState().showToast("Removed worktree")),
  });
}
