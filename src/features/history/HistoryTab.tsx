import { promptRebase } from "@/features/actions/branches";
import { cherryPick, confirmTimeTravel, promptBranchFromCommit, resetToCommit, revertCommit } from "@/features/actions/history";
import { promptCreateTag } from "@/features/actions/tags";
import { Bar } from "@/shared/components/surfaces";
import { SectionLabel } from "@/shared/components/text";
import { useAppStore } from "@/state/appStore";
import { useDiffStore } from "@/state/diffStore";
import { useRepoStore } from "@/state/repoStore";
import { CommitGraphView } from "./graph/CommitGraphView";
import { GraphToggle } from "./GraphToggle";
import styles from "./HistoryTab.module.css";

export function HistoryTab() {
  const showGraph = useAppStore((s) => s.settings.showCommitGraph);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const graph = useRepoStore((s) => s.graph);
  const selectCommit = useRepoStore((s) => s.selectCommit);
  const loadMoreCommits = useRepoStore((s) => s.loadMoreCommits);
  const selectedCommitId = useDiffStore((s) => s.selectedCommitId);
  return (
    <>
      <Bar className={styles.header}>
        <SectionLabel text={`COMMITS (${graph?.rows.length ?? 0})`} />
        <div className="grow" />
        <GraphToggle checked={showGraph} onChange={(showCommitGraph) => updateSettings({ showCommitGraph })} />
      </Bar>
      <div className="col grow">
        <CommitGraphView
          page={graph}
          selectedCommitId={selectedCommitId}
          showGraph={showGraph}
          onSelectCommit={(id) => void selectCommit(id)}
          onLoadMore={() => void loadMoreCommits()}
          onCherryPick={(id) => void cherryPick(id)}
          onRevert={(id) => void revertCommit(id)}
          onCreateTag={(id) => promptCreateTag(id)}
          onRebaseOnto={(id) => promptRebase(id)}
          onTimeTravel={(id, mode) => confirmTimeTravel(id, mode)}
          onBranchFromCommit={(id) => promptBranchFromCommit(id)}
          onResetToCommit={(id, mode) => resetToCommit(id, mode)}
        />
      </div>
    </>
  );
}
