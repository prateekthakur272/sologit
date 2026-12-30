/** The Changes tab: the working tree list with the commit composer below it. */
import { confirmDiscardAll, confirmDiscardFile, confirmUndoLastCommit, untrackAndIgnore } from "@/features/actions/changes";
import { promptPurgePath } from "@/features/actions/maintenance";
import { useAppState, useRepo } from "@/state/context";
import { CommitPanel } from "./CommitPanel";
import { WorkingTreeView } from "./WorkingTree";

export function ChangesTab() {
  const state = useAppState();
  const repo = useRepo();
  const canUndo = !(repo.snapshot?.info.isEmpty ?? true);

  return (
    <>
      <div className="col grow">
        <WorkingTreeView
          entries={repo.status}
          selectedPath={repo.selectedFilePath}
          selectedStaged={repo.selectedFileStaged}
          mutating={repo.mutating}
          repoWorkdir={repo.snapshot?.info.workdir}
          treeMode={state.settings.changesTreeMode}
          onToggleTreeMode={(changesTreeMode) => state.updateSettings({ changesTreeMode })}
          onSelectFile={(path, staged) => void repo.selectFile(path, staged)}
          onStageFile={(path) => void repo.stageFile(path)}
          onUnstageFile={(path) => void repo.unstageFile(path)}
          onStageFolder={(paths) => void repo.stageFolder(paths)}
          onUnstageFolder={(paths) => void repo.unstageFolder(paths)}
          onStageAll={() => void repo.stageAll()}
          onUnstageAll={() => void repo.unstageAll()}
          onDiscardAll={() => confirmDiscardAll(state, repo, "Discard all unstaged tracked changes and delete untracked files?")}
          onDiscardFile={(path, isUntracked) => confirmDiscardFile(state, repo, path, isUntracked)}
          onUntrackAndIgnore={(path) => void untrackAndIgnore(state, repo, path)}
          onPurgeFromHistory={(path) => promptPurgePath(state, repo, path)}
        />
      </div>
      <CommitPanel
        stagedCount={repo.status.filter((e) => e.isStaged).length}
        mutating={repo.mutating}
        error={repo.commitError}
        onCommit={(commit) => repo.commit(commit)}
        onUndoLastCommit={canUndo ? () => confirmUndoLastCommit(state, repo) : null}
      />
    </>
  );
}
