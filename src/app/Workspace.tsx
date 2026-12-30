import type { ReactNode } from "react";
import { CommitPanel } from "@/features/changes/CommitPanel";
import { WorkingTreeView } from "@/features/changes/WorkingTree";
import { ConflictResolverView } from "@/features/conflicts/ConflictResolver";
import { Diff } from "@/features/diff/DiffPane";
import { CommitFilesPanel } from "@/features/history/CommitFilesPanel";
import { HistoryTab } from "@/features/history/HistoryTab";
import { AppMenus } from "@/features/menu/menus";
import { StashesTab } from "@/features/stashes/StashesTab";
import { Btn } from "@/shared/components/buttons";
import { SplitPane, Tabs } from "@/shared/components/layout";
import { SectionLabel } from "@/shared/components/text";
import { Ic } from "@/shared/theme/icons";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

export function Workspace({ state, repo }: { state: AppState; repo: RepoController }) {
  const staged = repo.status.filter((e) => e.isStaged).length;
  const unstaged = repo.status.filter((e) => e.isUnstaged).length;
  const isHistory = repo.centerTab === "History" || repo.centerTab === "Graph" || repo.centerTab === "Reflog";
  const isStashes = repo.centerTab === "Stashes";

  const center = (
    <div className="col fill" style={{ background: "var(--bg)" }}>
      <div className="shrink0" style={{ background: "var(--panel)" }}>
        <Tabs
          items={["Changes", "History", "Stashes"]}
          selected={isHistory ? "History" : isStashes ? "Stashes" : "Changes"}
          badge={(t) => String(t === "Changes" ? staged + unstaged : t === "Stashes" ? repo.stashes.length : (repo.graph?.rows.length ?? 0))}
          onSelect={(t) => repo.setCenterTab(t)}
        />
      </div>
      <div className="col grow">
        {isStashes ? (
          <StashesTab state={state} repo={repo} />
        ) : isHistory ? (
          <HistoryTab state={state} repo={repo} />
        ) : (
          <>
            <div className="col grow">
              <WorkingTreeView
                entries={repo.status}
                selectedPath={repo.selectedFilePath}
                selectedStaged={repo.selectedFileStaged}
                mutating={repo.mutating}
                repoWorkdir={repo.snapshot?.info.workdir}
                treeMode={state.settings.changesTreeMode}
                onUntrackAndIgnore={(path: string) =>
                  void repo.untrackAndIgnore(path).then((ok) => state.showToast(ok ? `Untracked & ignored "${path}"` : (repo.error ?? "Failed to ignore")))
                }
                onPurgeFromHistory={(path: string) => AppMenus.purgePathFromHistory(state, repo, { initialPath: path })}
                onToggleTreeMode={(v: boolean) => state.updateSettings({ changesTreeMode: v })}
                onSelectFile={(path: string, s: boolean) => void repo.selectFile(path, s)}
                onStageFile={(path: string) => void repo.stageFile(path)}
                onUnstageFile={(path: string) => void repo.unstageFile(path)}
                onStageFolder={(paths: string[]) => void repo.stageFolder(paths)}
                onUnstageFolder={(paths: string[]) => void repo.unstageFolder(paths)}
                onDiscardAll={() => {
                  state.modal = {
                    kind: "confirm", title: "Discard All Changes", message: "Discard all unstaged tracked changes and delete untracked files?", confirm: "Discard All",
                    onOk: () => void repo.discardAll(),
                  };
                }}
                onDiscardFile={(path: string, isUntracked: boolean) => {
                  state.modal = {
                    kind: "confirm", title: "Discard Changes", confirm: "Discard",
                    message: isUntracked ? `Delete untracked file "${path}"?` : `Discard all unstaged changes in "${path}"?`,
                    onOk: () => void repo.discardFile(path, isUntracked),
                  };
                }}
                onStageAll={() => void repo.stageAll()}
                onUnstageAll={() => void repo.unstageAll()}
              />
            </div>
            <CommitPanel
              stagedCount={staged}
              mutating={repo.mutating}
              error={repo.commitError}
              onCommit={(c: { subject: string; body: string; amend: boolean }) => repo.commit(c)}
              onUndoLastCommit={
                (repo.snapshot?.info.isEmpty ?? true)
                  ? null
                  : () => {
                      state.modal = {
                        kind: "confirm", title: "Undo Last Commit", message: "Soft-reset HEAD~1? Your committed changes will remain staged.", confirm: "Undo",
                        onOk: () => void repo.undoLastCommit().then((ok) => ok && state.showToast("Undid last commit")),
                      };
                    }
              }
            />
          </>
        )}
      </div>
    </div>
  );

  const diff = <Diff state={state} repo={repo} />;
  let right: ReactNode;
  if (repo.centerTab === "Conflicts") {
    right = (
      <div className="col fill" style={{ background: "var(--bg)" }}>
        <div className="row shrink0" style={{ height: 36, padding: "0 12px", gap: 8, background: "var(--panel)", borderBottom: "1px solid var(--border)" }}>
          <SectionLabel text={`CONFLICTS (${repo.conflictedFiles.length})`} />
          <div className="grow" />
          <Btn label="Back to Diff" icon={Ic.close} onClick={() => repo.setCenterTab("Changes")} />
        </div>
        <div className="col grow">
          <ConflictResolverView
            conflictedFiles={repo.conflictedFiles}
            selectedFile={repo.selectedConflictFile}
            mutating={repo.mutating}
            onSelectFile={(path: string) => void repo.selectConflictFile(path)}
            onAutoResolveAll={(strategy: string) =>
              void repo.autoResolveAll(strategy).then((r) => {
                if (r) state.showToast(`Resolved ${r.blocksResolved} conflict(s); ${r.remainingFiles.length} file(s) remaining`);
              })
            }
            onResolveBlock={(path: string, i: number, choice: string) => void repo.resolveConflictBlock(path, i, choice)}
            onAbortMerge={() => void repo.abortMerge()}
            onContinueRebase={() => void repo.continueRebase()}
            onAbortRebase={() => void repo.abortRebase()}
          />
        </div>
      </div>
    );
  } else {
    const showFiles = isHistory && repo.selectedCommitId !== null && repo.commitFiles.length > 0;
    right = (
      <div className="col fill" style={{ background: "var(--bg)" }}>
        {showFiles ? (
          <SplitPane vertical fraction={state.commitFilesFraction} onFraction={(f) => (state.commitFilesFraction = f)} first={<CommitFilesPanel state={state} repo={repo} />} second={diff} />
        ) : (
          diff
        )}
      </div>
    );
  }

  if (!state.sidebarVisible) return right;
  return <SplitPane vertical={false} fraction={state.splitFraction} onFraction={(f) => (state.splitFraction = f)} first={center} second={right} />;
}
