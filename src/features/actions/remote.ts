import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import { hasRepo, report } from "./report";

/** Pushes, offering to publish a branch that has no upstream yet. */
export async function pushWithPublishPrompt() {
  if (!hasRepo()) return;
  if ((await useRepoStore.getState().push()) !== null) return useUiStore.getState().showToast("Pushed to remote");
  const err = useRepoStore.getState().error ?? "";
  if (err.includes("no upstream")) {
    const branch = useRepoStore.getState().snapshot?.info.headName ?? "HEAD";
    useUiStore.getState().confirm({
      title: "Publish Branch",
      confirm: "Publish",
      message: `Branch "${branch}" has no upstream tracking branch. Publish it to origin?`,
      onOk: async () => report((await useRepoStore.getState().push(true)) !== null, `Published ${branch}`, "Push failed"),
    });
  } else if (err) useUiStore.getState().showToast(err, { tone: "error" });
}

export function confirmForcePush() {
  if (!hasRepo()) return;
  const current = useRepoStore.getState().snapshot?.info.headName ?? "current branch";
  useUiStore.getState().confirm({
    title: "Force Push (with lease)",
    confirm: "Force Push",
    message: `Force-push "${current}" to origin using --force-with-lease? Safer than --force, but still rewrites remote history.`,
    onOk: () =>
      void useRepoStore
        .getState()
        .pushForceWithLease(current === "HEAD" ? null : current)
        .then((msg) =>
          useUiStore.getState().showToast(msg ?? useRepoStore.getState().error ?? "Force push failed", {
            tone: msg !== null ? "success" : "error",
          }),
        ),
  });
}

export async function pruneRemoteBranches() {
  if (!hasRepo()) return;
  const msg = await useRepoStore.getState().pruneRemoteBranches();
  useUiStore.getState().showToast(msg ?? useRepoStore.getState().error ?? "Prune failed", {
    tone: msg !== null ? "success" : "error",
  });
}
