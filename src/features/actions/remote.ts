import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import { hasRepo, report } from "./report";

/** Pushes, offering to publish a branch that has no upstream yet. */
export async function pushWithPublishPrompt(state: AppState, repo: RepoController) {
  if (!hasRepo(repo)) return;
  if ((await repo.push()) !== null) return state.showToast("Pushed to remote");
  const err = repo.error ?? "";
  if (err.includes("no upstream")) {
    const branch = repo.snapshot?.info.headName ?? "HEAD";
    state.confirm({
      title: "Publish Branch",
      confirm: "Publish",
      message: `Branch "${branch}" has no upstream tracking branch. Publish it to origin?`,
      onOk: async () => report(state, repo, (await repo.push(true)) !== null, `Published ${branch}`, "Push failed"),
    });
  } else if (err) state.showToast(err);
}

export function confirmForcePush(state: AppState, repo: RepoController) {
  if (!hasRepo(repo)) return;
  const current = repo.snapshot?.info.headName ?? "current branch";
  state.confirm({
    title: "Force Push (with lease)",
    confirm: "Force Push",
    message: `Force-push "${current}" to origin using --force-with-lease? Safer than --force, but still rewrites remote history.`,
    onOk: () =>
      void repo
        .pushForceWithLease(current === "HEAD" ? null : current)
        .then((msg) => state.showToast(msg ?? repo.error ?? "Force push failed")),
  });
}

export async function pruneRemoteBranches(state: AppState, repo: RepoController) {
  if (!hasRepo(repo)) return;
  const msg = await repo.pruneRemoteBranches();
  state.showToast(msg ?? repo.error ?? "Prune failed");
}
