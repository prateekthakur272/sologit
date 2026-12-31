import { useEffect, useRef } from "react";
import { useAppStore } from "@/state/appStore";
import { useGitHubStore } from "@/state/githubStore";
import { useRepoStore } from "@/state/repoStore";

/** Opens whichever repository is selected and refreshes its GitHub remote & checks. */
export function useRepositorySync() {
  const synced = useRef<string | null>(null);
  const target = useAppStore((s) => s.activeRepoPath);
  const profileId = useAppStore((s) => (target ? (s.repoProfiles[target] ?? null) : null));
  const headCommit = useRepoStore((s) => s.snapshot?.info.headCommit ?? null);

  useEffect(() => {
    if (synced.current === target) return;
    synced.current = target;
    const repo = useRepoStore.getState();
    if (target !== null) void repo.openRepository(target);
    else repo.clearRepository();
  }, [target]);

  useEffect(() => {
    void useGitHubStore.getState().refreshRemote(target, profileId, headCommit);
  }, [target, profileId, headCommit]);
}
