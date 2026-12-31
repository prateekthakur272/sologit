import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";

export const hasRepo = () => useRepoStore.getState().activePath !== null;

/** Toasts the outcome of an operation, preferring Git's own message on failure. */
export function report(ok: boolean, success: string, failure: string) {
  useUiStore.getState().showToast(ok ? success : (useRepoStore.getState().error ?? failure), {
    tone: ok ? "success" : "error",
  });
}

/** Toasts the last Git error, when there is one. */
export function reportError() {
  const err = useRepoStore.getState().error;
  if (err !== null) useUiStore.getState().showToast(err, { tone: "error" });
}
