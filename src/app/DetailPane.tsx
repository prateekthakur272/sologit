/** The right pane: the conflict resolver, or the diff with a commit's files above it. */
import { ConflictsPanel } from "@/features/conflicts/ConflictsPanel";
import { DiffPane } from "@/features/diff/DiffPane";
import { PullRequestDetail } from "@/features/github/PullRequestDetail";
import { WorkflowDetail } from "@/features/github/WorkflowDetail";
import { CommitFilesPanel } from "@/features/history/CommitFilesPanel";
import { SplitPane } from "@/shared/components/layout";
import { cx } from "@/shared/lib/css";
import { useAppStore } from "@/state/appStore";
import { useDiffStore } from "@/state/diffStore";
import { useRepoStore } from "@/state/repoStore";
import { isHistoryTab } from "./isHistoryTab";
import styles from "./DetailPane.module.css";

export function DetailPane() {
  const commitFilesFraction = useAppStore((s) => s.commitFilesFraction);
  const setCommitFilesFraction = useAppStore((s) => s.setCommitFilesFraction);
  const centerTab = useRepoStore((s) => s.centerTab);
  const hasCommitFiles = useDiffStore((s) => s.selectedCommitId !== null && s.commitFiles.length > 0);
  if (centerTab === "Conflicts") return <ConflictsPanel />;
  if (centerTab === "PRs") return <PullRequestDetail />;
  if (centerTab === "Workflows") return <WorkflowDetail />;

  const showFiles = isHistoryTab(centerTab) && hasCommitFiles;
  return (
    <div className={cx("col fill", styles.pane)}>
      {showFiles ? (
        <SplitPane
          vertical
          fraction={commitFilesFraction}
          onFraction={setCommitFilesFraction}
          first={<CommitFilesPanel />}
          second={<DiffPane />}
        />
      ) : (
        <DiffPane />
      )}
    </div>
  );
}
