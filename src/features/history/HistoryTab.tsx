import { promptRebase } from "@/features/actions/branches";
import { cherryPick, confirmTimeTravel, promptBranchFromCommit, resetToCommit, revertCommit } from "@/features/actions/history";
import { promptCreateTag } from "@/features/actions/tags";
import { Bar } from "@/shared/components/surfaces";
import { SectionLabel } from "@/shared/components/text";
import { useAppState, useRepo } from "@/state/context";
import { CommitGraphView } from "./graph/CommitGraphView";
import { GraphToggle } from "./GraphToggle";
import styles from "./HistoryTab.module.css";

export function HistoryTab() {
  const state = useAppState();
  const repo = useRepo();
  const showGraph = state.settings.showCommitGraph;
  return (
    <>
      <Bar className={styles.header}>
        <SectionLabel text={`COMMITS (${repo.graph?.rows.length ?? 0})`} />
        <div className="grow" />
        <GraphToggle checked={showGraph} onChange={(showCommitGraph) => state.updateSettings({ showCommitGraph })} />
      </Bar>
      <div className="col grow">
        <CommitGraphView
          page={repo.graph}
          selectedCommitId={repo.selectedCommitId}
          showGraph={showGraph}
          onSelectCommit={(id) => void repo.selectCommit(id)}
          onLoadMore={() => void repo.loadMoreCommits()}
          onCherryPick={(id) => void cherryPick(state, repo, id)}
          onRevert={(id) => void revertCommit(state, repo, id)}
          onCreateTag={(id) => promptCreateTag(state, repo, id)}
          onRebaseOnto={(id) => promptRebase(state, repo, id)}
          onTimeTravel={(id, mode) => confirmTimeTravel(state, repo, id, mode)}
          onBranchFromCommit={(id) => promptBranchFromCommit(state, repo, id)}
          onResetToCommit={(id, mode) => resetToCommit(state, repo, id, mode)}
        />
      </div>
    </>
  );
}
