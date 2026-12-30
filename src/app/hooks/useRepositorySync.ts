import { useEffect, useRef } from "react";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

/** Opens whichever repository is selected. */
export function useRepositorySync(state: AppState, repo: RepoController) {
  const synced = useRef<string | null>(null);
  const target = state.activeRepoPath;
  useEffect(() => {
    if (synced.current === target) return;
    synced.current = target;
    if (target !== null) void repo.openRepository(target);
    else repo.clearRepository();
  }, [target, repo]);
}
