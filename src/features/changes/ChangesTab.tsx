/** The Changes tab: the working tree list with the commit composer below it. */
import { confirmDiscardAll, confirmDiscardFile, confirmUndoLastCommit, untrackAndIgnore } from "@/features/actions/changes";
import { promptPurgePath } from "@/features/actions/maintenance";
import { useAppStore } from "@/state/appStore";
import { useDiffStore } from "@/state/diffStore";
import { useRepoStore } from "@/state/repoStore";
import { CommitPanel } from "./CommitPanel";
import { WorkingTreeView } from "./WorkingTree";

export function ChangesTab() {
  const treeMode = useAppStore((s) => s.settings.changesTreeMode);
  const updateSettings = useAppStore((s) => s.updateSettings);

  const entries = useRepoStore((s) => s.status);
  const mutating = useRepoStore((s) => s.mutating);
  const commitError = useRepoStore((s) => s.commitError);
  const repoWorkdir = useRepoStore((s) => s.snapshot?.info.workdir);
  const canUndo = useRepoStore((s) => !(s.snapshot?.info.isEmpty ?? true));
  const selectFile = useRepoStore((s) => s.selectFile);
  const stageFile = useRepoStore((s) => s.stageFile);
  const unstageFile = useRepoStore((s) => s.unstageFile);
  const stageFolder = useRepoStore((s) => s.stageFolder);
  const unstageFolder = useRepoStore((s) => s.unstageFolder);
  const stageAll = useRepoStore((s) => s.stageAll);
  const unstageAll = useRepoStore((s) => s.unstageAll);
  const commit = useRepoStore((s) => s.commit);

  const selectedPath = useDiffStore((s) => s.selectedFilePath);
  const selectedStaged = useDiffStore((s) => s.selectedFileStaged);

  return (
    <>
      <div className="col grow">
        <WorkingTreeView
          entries={entries}
          selectedPath={selectedPath}
          selectedStaged={selectedStaged}
          mutating={mutating}
          repoWorkdir={repoWorkdir}
          treeMode={treeMode}
          onToggleTreeMode={(changesTreeMode) => updateSettings({ changesTreeMode })}
          onSelectFile={(path, staged) => void selectFile(path, staged)}
          onStageFile={(path) => void stageFile(path)}
          onUnstageFile={(path) => void unstageFile(path)}
          onStageFolder={(paths) => void stageFolder(paths)}
          onUnstageFolder={(paths) => void unstageFolder(paths)}
          onStageAll={() => void stageAll()}
          onUnstageAll={() => void unstageAll()}
          onDiscardAll={() => confirmDiscardAll("Discard all unstaged tracked changes and delete untracked files?")}
          onDiscardFile={(path, isUntracked) => confirmDiscardFile(path, isUntracked)}
          onUntrackAndIgnore={(path) => void untrackAndIgnore(path)}
          onPurgeFromHistory={(path) => promptPurgePath(path)}
        />
      </div>
      <CommitPanel
        stagedCount={entries.filter((e) => e.isStaged).length}
        mutating={mutating}
        error={commitError}
        onCommit={(c) => commit(c)}
        onUndoLastCommit={canUndo ? () => confirmUndoLastCommit() : null}
      />
    </>
  );
}
