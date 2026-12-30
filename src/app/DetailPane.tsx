/** The right pane: the conflict resolver, or the diff with a commit's files above it. */
import { ConflictsPanel } from "@/features/conflicts/ConflictsPanel";
import { DiffPane } from "@/features/diff/DiffPane";
import { CommitFilesPanel } from "@/features/history/CommitFilesPanel";
import { SplitPane } from "@/shared/components/layout";
import { useAppState, useRepo } from "@/state/context";
import { isHistoryTab } from "./isHistoryTab";
import { cx } from "@/shared/lib/css";
import styles from "./DetailPane.module.css";

export function DetailPane() {
  const state = useAppState();
  const repo = useRepo();
  if (repo.centerTab === "Conflicts") return <ConflictsPanel />;

  const showFiles = isHistoryTab(repo.centerTab) && repo.selectedCommitId !== null && repo.commitFiles.length > 0;
  return (
    <div className={cx("col fill", styles.pane)}>
      {showFiles ? (
        <SplitPane
          vertical
          fraction={state.commitFilesFraction}
          onFraction={(f) => (state.commitFilesFraction = f)}
          first={<CommitFilesPanel />}
          second={<DiffPane />}
        />
      ) : (
        <DiffPane />
      )}
    </div>
  );
}
