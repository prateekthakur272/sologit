import type { CommitGraphPageDto } from "@/ipc/git";

export interface CommitGraphViewProps {
  page: CommitGraphPageDto | null;
  selectedCommitId: string | null;
  onSelectCommit: (commitId: string) => void;
  onLoadMore?: (() => void) | null;
  onCherryPick?: ((commitId: string) => void) | null;
  onRevert?: ((commitId: string) => void) | null;
  onCreateTag?: ((commitId: string) => void) | null;
  onRebaseOnto?: ((commitId: string) => void) | null;
  onTimeTravel?: ((commitId: string, mode: string) => void) | null;
  onBranchFromCommit?: ((commitId: string) => void) | null;
  onResetToCommit?: ((commitId: string, mode: string) => void) | null;
  showGraph?: boolean;
}
