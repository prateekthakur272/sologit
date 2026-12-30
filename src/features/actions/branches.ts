/** Creating, renaming, merging, rebasing and deleting branches. */
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import { hasRepo, report, reportError } from "./report";

export function promptNewBranch(state: AppState, repo: RepoController) {
  if (!hasRepo(repo)) return;
  state.prompt({
    title: "New Branch",
    label: "Branch name",
    confirm: "Create & Switch",
    onOk: async (name) =>
      report(state, repo, await repo.createBranch(name, { checkout: true }), `Switched to ${name}`, "Failed to create branch"),
  });
}

export function promptRenameBranch(state: AppState, repo: RepoController, branch?: string) {
  if (!hasRepo(repo)) return;
  const oldName = branch ?? repo.snapshot?.info.headName ?? "";
  if (!oldName || oldName === "HEAD") return;
  state.prompt({
    title: "Rename Branch",
    label: `New name for "${oldName}"`,
    initial: oldName,
    confirm: "Rename",
    onOk: async (value) => {
      const name = value.trim();
      if (!name || name === oldName) return;
      report(state, repo, await repo.renameBranch(oldName, name), `Renamed "${oldName}" → "${name}"`, "Rename failed");
    },
  });
}

async function rebase(state: AppState, repo: RepoController, current: string, value: string) {
  const target = value.trim();
  if (!target) return;
  if ((await repo.startRebase(target)) !== null) state.showToast(`Rebased "${current}" onto "${target}"`);
  else if (repo.conflictedFiles.length) {
    state.showToast(`Rebase paused with ${repo.conflictedFiles.length} conflict(s)`, {
      actions: [{ label: "Resolve Conflicts", onTap: () => repo.setCenterTab("Conflicts") }],
    });
  } else reportError(state, repo);
}

/** Asks before rebasing the current branch onto `target`, shown to the user as `shownAs`. */
export function confirmRebaseOnto(
  state: AppState,
  repo: RepoController,
  target: string,
  { current = repo.snapshot?.info.headName ?? "HEAD", shownAs = target } = {},
) {
  state.confirm({
    title: "Rebase Branch",
    confirm: "Rebase",
    message: `Rebase "${current}" onto "${shownAs}"? This rewrites commits on "${current}".`,
    onOk: () => void rebase(state, repo, current, target),
  });
}

/** Rebases onto `target` after confirming, or asks which target when none is given. */
export function promptRebase(state: AppState, repo: RepoController, target?: string) {
  if (!hasRepo(repo)) return;
  if (target !== undefined) {
    confirmRebaseOnto(state, repo, target, { shownAs: target.length > 10 ? target.slice(0, 7) : target });
    return;
  }
  const current = repo.snapshot?.info.headName ?? "HEAD";
  state.prompt({
    title: "Rebase Branch",
    label: `Target branch or commit to rebase "${current}" onto`,
    confirm: "Rebase",
    onOk: (value) => void rebase(state, repo, current, value),
  });
}

export function confirmMergeBranch(state: AppState, repo: RepoController, name: string, into: string) {
  state.confirm({
    title: "Merge Branch",
    message: `Merge "${name}" into "${into}"?`,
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
  });
}

export async function squashMerge(state: AppState, repo: RepoController, name: string) {
  if ((await repo.mergeSquash(name)) !== null) state.showToast(`Squash-merged "${name}" into staging`);
  else reportError(state, repo);
}

/** Deletes a branch, offering a forced delete when Git refuses. */
export function confirmDeleteBranch(state: AppState, repo: RepoController, name: string) {
  const forceDelete = () =>
    state.confirm({
      title: "Force Delete Branch",
      message: `Branch "${name}" may not be fully merged. Force delete it?`,
      confirm: "Force Delete",
      onOk: () =>
        void repo.deleteBranch(name, true).then((ok) => {
          if (ok) state.showToast(`Force-deleted ${name}`);
        }),
    });
  state.confirm({
    title: "Delete Branch",
    message: `Delete local branch "${name}"?`,
    confirm: "Delete",
    onOk: () =>
      void repo.deleteBranch(name).then((ok) => {
        if (ok) state.showToast(`Deleted branch ${name}`);
        else if (repo.error !== null) forceDelete();
      }),
  });
}
