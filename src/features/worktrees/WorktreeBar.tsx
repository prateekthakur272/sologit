/** The worktree tabs bound to the open repository. */
import { confirmRemoveWorktree, promptAddWorktree } from "@/features/actions/worktrees";
import { useAppStore } from "@/state/appStore";
import { useRepoStore } from "@/state/repoStore";
import { WorktreeTabs } from "./WorktreeTabs";

export function WorktreeBar() {
  const addRepository = useAppStore((s) => s.addRepository);
  const worktrees = useRepoStore((s) => s.snapshot?.worktrees);
  const activePath = useRepoStore((s) => s.snapshot?.info.workdir);
  if (!worktrees || !activePath) return null;
  return (
    <WorktreeTabs
      worktrees={worktrees}
      activePath={activePath}
      onSelectWorktree={addRepository}
      onAddWorktree={() => promptAddWorktree({ pickerTitle: "Choose Worktree Folder", announceFailure: false })}
      onRemoveWorktree={(path) => confirmRemoveWorktree(path)}
    />
  );
}
