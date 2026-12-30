/** The worktree tabs bound to the open repository. */
import { confirmRemoveWorktree, promptAddWorktree } from "@/features/actions/worktrees";
import { useAppState, useRepo } from "@/state/context";
import { WorktreeTabs } from "./WorktreeTabs";

export function WorktreeBar() {
  const state = useAppState();
  const repo = useRepo();
  const snapshot = repo.snapshot;
  if (!snapshot) return null;
  return (
    <WorktreeTabs
      worktrees={snapshot.worktrees}
      activePath={snapshot.info.workdir}
      onSelectWorktree={(path) => state.addRepository(path)}
      onAddWorktree={() => promptAddWorktree(state, repo, { pickerTitle: "Choose Worktree Folder", announceFailure: false })}
      onRemoveWorktree={(path) => confirmRemoveWorktree(state, repo, path)}
    />
  );
}
