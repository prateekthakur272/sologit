import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import { confirmForcePush } from "./remote";
import { hasRepo, reportError } from "./report";

function confirmPurge(raw: string) {
  const path = raw.trim();
  if (!path) return;
  useUiStore.getState().confirm({
    title: "Purge from History",
    confirm: "Purge History",
    message: `Permanently remove "${path}" from every commit on HEAD and add it to .gitignore? This rewrites commit history and requires a force push to update remotes.`,
    onOk: () =>
      void useRepoStore
        .getState()
        .purgePathFromHistory(path, true)
        .then((msg) => {
          if (msg === null) return reportError();
          useUiStore.getState().showToast(msg, {
            tone: "warning",
            actions: [{ label: "Force Push (with lease)", onTap: () => confirmForcePush() }],
          });
        }),
  });
}

/** Purges `initialPath` after confirming, or asks for a path when none is given. */
export function promptPurgePath(initialPath = "") {
  if (!hasRepo()) return;
  if (initialPath.trim()) return confirmPurge(initialPath);
  useUiStore.getState().prompt({
    title: "Purge Path from History",
    label: "Relative file or folder path (e.g. target/ or dist/app.bin)",
    confirm: "Continue…",
    onOk: (value) => confirmPurge(value),
  });
}

export async function confirmCleanUntracked() {
  if (!hasRepo()) return;
  const preview = await useRepoStore.getState().cleanUntrackedDryRun();
  if (!preview.length) return useUiStore.getState().showToast("No untracked files to clean", { tone: "info" });
  const more = preview.length > 8 ? `\n…and ${preview.length - 8} more` : "";
  useUiStore.getState().confirm({
    title: `Clean Untracked Files (${preview.length})`,
    confirm: "Delete All",
    message: `Permanently delete these untracked items?\n\n${preview.slice(0, 8).join("\n")}${more}`,
    onOk: () =>
      void useRepoStore
        .getState()
        .cleanUntracked()
        .then((msg) =>
          useUiStore.getState().showToast(msg ?? useRepoStore.getState().error ?? "Clean failed", {
            tone: msg !== null ? "success" : "error",
          }),
        ),
  });
}

export async function optimizeRepository() {
  if (!hasRepo()) return;
  const result = await useRepoStore.getState().optimizeRepo();
  if (result) useUiStore.getState().showToast(`Optimized: ${result.beforeSummary} → ${result.afterSummary}`);
  else reportError();
}
