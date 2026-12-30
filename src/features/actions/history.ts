/** Operations on a commit picked from the history. */
import { shortId } from "@/shared/lib/format";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import { report } from "./report";

export async function cherryPick(state: AppState, repo: RepoController, id: string) {
  if (await repo.cherryPickCommit(id)) state.showToast("Cherry-picked commit");
}

export async function revertCommit(state: AppState, repo: RepoController, id: string) {
  if (await repo.revertCommit(id)) state.showToast("Reverted commit");
}

export function confirmTimeTravel(state: AppState, repo: RepoController, id: string, mode: string) {
  const short = shortId(id);
  state.confirm({
    title: `Time Travel (${mode})`,
    confirm: "Time Travel",
    message:
      mode === "detach"
        ? `Detach HEAD at ${short} to inspect this snapshot without moving your branch?`
        : `Keep-reset HEAD to ${short} (aborts safely if local changes conflict)?`,
    onOk: () =>
      void repo.timeTravelTo(id, mode).then((ok) => report(state, repo, ok, `Moved HEAD to ${short} (${mode})`, "Time travel failed")),
  });
}

export function promptBranchFromCommit(state: AppState, repo: RepoController, id: string) {
  const short = shortId(id);
  state.prompt({
    title: "Branch from Commit",
    label: `New branch name starting at ${short}`,
    confirm: "Create & Switch",
    onOk: async (value) => {
      const name = value.trim();
      if (!name) return;
      const ok = await repo.createBranch(name, { startPoint: id, checkout: true });
      report(state, repo, ok, `Switched to "${name}" at ${short}`, "Failed to create branch");
    },
  });
}

/** A hard reset discards work, so only that one asks first. */
export function resetToCommit(state: AppState, repo: RepoController, id: string, mode: string) {
  const short = shortId(id);
  const run = (success: string) => void repo.resetToCommit(id, mode).then((ok) => report(state, repo, ok, success, "Reset failed"));
  if (mode !== "hard") return run(`Reset (${mode}) to ${short}`);
  state.confirm({
    title: "Hard Reset",
    confirm: "Reset Hard",
    message: `Hard reset current branch to ${short}? All uncommitted and staged changes will be permanently discarded.`,
    onOk: () => run(`Hard reset to ${short}`),
  });
}
