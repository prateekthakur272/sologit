import { useEffect, useRef } from "react";
import { useAppStore } from "@/state/appStore";
import { useRepoStore } from "@/state/repoStore";

/** Opens whichever repository is selected. */
export function useRepositorySync() {
  const synced = useRef<string | null>(null);
  const target = useAppStore((s) => s.activeRepoPath);
  useEffect(() => {
    if (synced.current === target) return;
    synced.current = target;
    const repo = useRepoStore.getState();
    if (target !== null) void repo.openRepository(target);
    else repo.clearRepository();
  }, [target]);
}
