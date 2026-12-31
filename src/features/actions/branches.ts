/** Creating, renaming, merging, rebasing and deleting branches. */
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import { hasRepo, report, reportError } from "./report";

export function promptNewBranch() {
  if (!hasRepo()) return;
  useUiStore.getState().prompt({
    title: "New Branch",
    label: "Branch name",
    confirm: "Create & Switch",
    onOk: async (name) =>
      report(await useRepoStore.getState().createBranch(name, { checkout: true }), `Switched to ${name}`, "Failed to create branch"),
  });
}

export function promptRenameBranch(branch?: string) {
  if (!hasRepo()) return;
  const oldName = branch ?? useRepoStore.getState().snapshot?.info.headName ?? "";
  if (!oldName || oldName === "HEAD") return;
  useUiStore.getState().prompt({
    title: "Rename Branch",
    label: `New name for "${oldName}"`,
    initial: oldName,
    confirm: "Rename",
    onOk: async (value) => {
      const name = value.trim();
      if (!name || name === oldName) return;
      report(await useRepoStore.getState().renameBranch(oldName, name), `Renamed "${oldName}" → "${name}"`, "Rename failed");
    },
  });
}

async function rebase(current: string, value: string) {
  const target = value.trim();
  if (!target) return;
  const repo = useRepoStore.getState();
  const ui = useUiStore.getState();
  if ((await repo.startRebase(target)) !== null) ui.showToast(`Rebased "${current}" onto "${target}"`);
  else if (useRepoStore.getState().conflictedFiles.length) {
    ui.showToast(`Rebase paused with ${useRepoStore.getState().conflictedFiles.length} conflict(s)`, {
      tone: "warning",
      actions: [{ label: "Resolve Conflicts", onTap: () => useRepoStore.getState().setCenterTab("Conflicts") }],
    });
  } else reportError();
}

/** Asks before rebasing the current branch onto `target`, shown to the user as `shownAs`. */
export function confirmRebaseOnto(
  target: string,
  { current = useRepoStore.getState().snapshot?.info.headName ?? "HEAD", shownAs = target } = {},
) {
  useUiStore.getState().confirm({
    title: "Rebase Branch",
    confirm: "Rebase",
    message: `Rebase "${current}" onto "${shownAs}"? This rewrites commits on "${current}".`,
    onOk: () => void rebase(current, target),
  });
}

/** Rebases onto `target` after confirming, or asks which target when none is given. */
export function promptRebase(target?: string) {
  if (!hasRepo()) return;
  if (target !== undefined) {
    confirmRebaseOnto(target, { shownAs: target.length > 10 ? target.slice(0, 7) : target });
    return;
  }
  const current = useRepoStore.getState().snapshot?.info.headName ?? "HEAD";
  useUiStore.getState().prompt({
    title: "Rebase Branch",
    label: `Target branch or commit to rebase "${current}" onto`,
    confirm: "Rebase",
    onOk: (value) => void rebase(current, value),
  });
}

export function confirmMergeBranch(name: string, into: string) {
  useUiStore.getState().confirm({
    title: "Merge Branch",
    message: `Merge "${name}" into "${into}"?`,
    confirm: "Merge",
    onOk: () =>
      void useRepoStore
        .getState()
        .mergeBranch(name)
        .then((msg) => {
          const ui = useUiStore.getState();
          const conflicts = useRepoStore.getState().conflictedFiles.length;
          if (msg !== null) ui.showToast(msg, { tone: "success" });
          else if (conflicts) {
            ui.showToast(`Merge conflicts in ${conflicts} file(s)`, {
              tone: "warning",
              actions: [{ label: "Resolve Conflicts", primary: true, onTap: () => useRepoStore.getState().setCenterTab("Conflicts") }],
            });
          } else reportError();
        }),
  });
}

export async function squashMerge(name: string) {
  if ((await useRepoStore.getState().mergeSquash(name)) !== null) useUiStore.getState().showToast(`Squash-merged "${name}" into staging`);
  else reportError();
}

/** Deletes a branch, offering a forced delete when Git refuses. */
export function confirmDeleteBranch(name: string) {
  const forceDelete = () =>
    useUiStore.getState().confirm({
      title: "Force Delete Branch",
      message: `Branch "${name}" may not be fully merged. Force delete it?`,
      confirm: "Force Delete",
      onOk: () =>
        void useRepoStore
          .getState()
          .deleteBranch(name, true)
          .then((ok) => {
            if (ok) useUiStore.getState().showToast(`Force-deleted ${name}`);
          }),
    });
  useUiStore.getState().confirm({
    title: "Delete Branch",
    message: `Delete local branch "${name}"?`,
    confirm: "Delete",
    onOk: () =>
      void useRepoStore
        .getState()
        .deleteBranch(name)
        .then((ok) => {
          if (ok) useUiStore.getState().showToast(`Deleted branch ${name}`);
          else if (useRepoStore.getState().error !== null) forceDelete();
        }),
  });
}
