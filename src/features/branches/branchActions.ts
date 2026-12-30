import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

export function confirmMerge(state: AppState, repo: RepoController, name: string, currentBranch: string) {
  state.modal = {
    kind: "confirm",
    title: "Merge Branch",
    message: `Merge "${name}" into "${currentBranch}"?`,
    confirm: "Merge",
    onOk: () =>
      void repo.mergeBranch(name).then((msg) => {
        if (msg !== null) state.showToast(msg);
        else if (repo.conflictedFiles.length) {
          state.showToast(`Merge conflicts in ${repo.conflictedFiles.length} file(s)`, {
            actions: [{ label: "Resolve Conflicts", primary: true, onTap: () => repo.setCenterTab("Conflicts") }],
          });
        }
      }),
  };
}

export function confirmDelete(state: AppState, repo: RepoController, name: string) {
  state.modal = {
    kind: "confirm",
    title: "Delete Branch",
    message: `Delete local branch "${name}"?`,
    confirm: "Delete",
    onOk: () =>
      void repo.deleteBranch(name).then((ok) => {
        if (ok) state.showToast(`Deleted branch ${name}`);
        else if (repo.error !== null) {
          state.modal = {
            kind: "confirm",
            title: "Force Delete Branch",
            message: `Branch "${name}" may not be fully merged. Force delete it?`,
            confirm: "Force Delete",
            onOk: () =>
              void repo.deleteBranch(name, true).then((ok2) => {
                if (ok2) state.showToast(`Force-deleted ${name}`);
              }),
          };
        }
      }),
  };
}
