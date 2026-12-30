/** Operations on a commit picked from the history. */
import { shortId } from "@/shared/lib/format";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import { report } from "./report";

export async function cherryPick(id: string) {
  if (await useRepoStore.getState().cherryPickCommit(id)) useUiStore.getState().showToast("Cherry-picked commit");
}

export async function revertCommit(id: string) {
  if (await useRepoStore.getState().revertCommit(id)) useUiStore.getState().showToast("Reverted commit");
}

export function confirmTimeTravel(id: string, mode: string) {
  const short = shortId(id);
  useUiStore.getState().confirm({
    title: `Time Travel (${mode})`,
    confirm: "Time Travel",
    message:
      mode === "detach"
        ? `Detach HEAD at ${short} to inspect this snapshot without moving your branch?`
        : `Keep-reset HEAD to ${short} (aborts safely if local changes conflict)?`,
    onOk: () =>
      void useRepoStore
        .getState()
        .timeTravelTo(id, mode)
        .then((ok) => report(ok, `Moved HEAD to ${short} (${mode})`, "Time travel failed")),
  });
}

export function promptBranchFromCommit(id: string) {
  const short = shortId(id);
  useUiStore.getState().prompt({
    title: "Branch from Commit",
    label: `New branch name starting at ${short}`,
    confirm: "Create & Switch",
    onOk: async (value) => {
      const name = value.trim();
      if (!name) return;
      const ok = await useRepoStore.getState().createBranch(name, { startPoint: id, checkout: true });
      report(ok, `Switched to "${name}" at ${short}`, "Failed to create branch");
    },
  });
}

/** A hard reset discards work, so only that one asks first. */
export function resetToCommit(id: string, mode: string) {
  const short = shortId(id);
  const run = (success: string) =>
    void useRepoStore
      .getState()
      .resetToCommit(id, mode)
      .then((ok) => report(ok, success, "Reset failed"));
  if (mode !== "hard") return run(`Reset (${mode}) to ${short}`);
  useUiStore.getState().confirm({
    title: "Hard Reset",
    confirm: "Reset Hard",
    message: `Hard reset current branch to ${short}? All uncommitted and staged changes will be permanently discarded.`,
    onOk: () => run(`Hard reset to ${short}`),
  });
}
