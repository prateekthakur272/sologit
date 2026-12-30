import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import { confirmForcePush } from "./remote";
import { hasRepo, reportError } from "./report";

function confirmPurge(state: AppState, repo: RepoController, raw: string) {
  const path = raw.trim();
  if (!path) return;
  state.confirm({
    title: "Purge from History",
    confirm: "Purge History",
    message: `Permanently remove "${path}" from every commit on HEAD and add it to .gitignore? This rewrites commit history and requires a force push to update remotes.`,
    onOk: () =>
      void repo.purgePathFromHistory(path, true).then((msg) => {
        if (msg === null) return reportError(state, repo);
        state.showToast(msg, { actions: [{ label: "Force Push (with lease)", onTap: () => confirmForcePush(state, repo) }] });
      }),
  });
}

/** Purges `initialPath` after confirming, or asks for a path when none is given. */
export function promptPurgePath(state: AppState, repo: RepoController, initialPath = "") {
  if (!hasRepo(repo)) return;
  if (initialPath.trim()) return confirmPurge(state, repo, initialPath);
  state.prompt({
    title: "Purge Path from History",
    label: "Relative file or folder path (e.g. target/ or dist/app.bin)",
    confirm: "Continue…",
    onOk: (value) => confirmPurge(state, repo, value),
  });
}

export async function confirmCleanUntracked(state: AppState, repo: RepoController) {
  if (!hasRepo(repo)) return;
  const preview = await repo.cleanUntrackedDryRun();
  if (!preview.length) return state.showToast("No untracked files to clean");
  const more = preview.length > 8 ? `\n…and ${preview.length - 8} more` : "";
  state.confirm({
    title: `Clean Untracked Files (${preview.length})`,
    confirm: "Delete All",
    message: `Permanently delete these untracked items?\n\n${preview.slice(0, 8).join("\n")}${more}`,
    onOk: () => void repo.cleanUntracked().then((msg) => state.showToast(msg ?? repo.error ?? "Clean failed")),
  });
}

export async function optimizeRepository(state: AppState, repo: RepoController) {
  if (!hasRepo(repo)) return;
  const result = await repo.optimizeRepo();
  if (result) state.showToast(`Optimized: ${result.beforeSummary} → ${result.afterSummary}`);
  else reportError(state, repo);
}
