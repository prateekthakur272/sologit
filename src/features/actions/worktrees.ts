import { Platform } from "@/shared/lib/platform";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import { hasRepo, reportError } from "./report";

export function promptAddWorktree(state: AppState, repo: RepoController, { pickerTitle = "Worktree Folder", announceFailure = true } = {}) {
  if (!hasRepo(repo)) return;
  state.prompt({
    title: "Add Worktree",
    label: "Existing branch name",
    confirm: "Choose Folder…",
    onOk: async (branch) => {
      const dir = await Platform.pickDirectory(pickerTitle);
      if (dir === null) return;
      if (await repo.createWorktree(dir, branch)) state.showToast(`Added worktree for ${branch}`);
      else if (announceFailure) reportError(state, repo);
    },
  });
}

export function confirmRemoveWorktree(state: AppState, repo: RepoController, path: string) {
  state.confirm({
    title: "Remove Worktree",
    message: `Remove linked worktree at "${path}"?`,
    confirm: "Remove",
    onOk: () => void repo.removeWorktree(path).then((ok) => ok && state.showToast("Removed worktree")),
  });
}
