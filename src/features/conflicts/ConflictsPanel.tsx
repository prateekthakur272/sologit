/** The conflict resolver bound to the open repository, shown in place of the diff. */
import { Btn } from "@/shared/components/buttons";
import { Bar } from "@/shared/components/surfaces";
import { SectionLabel } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import { Ic } from "@/shared/theme/icons";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import { ConflictResolverView } from "./ConflictResolver";
import styles from "./ConflictsPanel.module.css";

export function ConflictsPanel() {
  const conflictedFiles = useRepoStore((s) => s.conflictedFiles);
  const selectedFile = useRepoStore((s) => s.selectedConflictFile);
  const mutating = useRepoStore((s) => s.mutating);
  const setCenterTab = useRepoStore((s) => s.setCenterTab);
  const selectConflictFile = useRepoStore((s) => s.selectConflictFile);
  const resolveConflictBlock = useRepoStore((s) => s.resolveConflictBlock);
  const abortMerge = useRepoStore((s) => s.abortMerge);
  const continueRebase = useRepoStore((s) => s.continueRebase);
  const abortRebase = useRepoStore((s) => s.abortRebase);

  const autoResolveAll = async (strategy: string) => {
    const result = await useRepoStore.getState().autoResolveAll(strategy);
    if (result)
      useUiStore.getState().showToast(`Resolved ${result.blocksResolved} conflict(s); ${result.remainingFiles.length} file(s) remaining`, {
        tone: result.remainingFiles.length > 0 ? "warning" : "success",
      });
  };

  return (
    <div className={cx("col fill", styles.panel)}>
      <Bar className={styles.header}>
        <SectionLabel text={`CONFLICTS (${conflictedFiles.length})`} />
        <div className="grow" />
        <Btn label="Back to Diff" icon={Ic.close} onClick={() => setCenterTab("Changes")} />
      </Bar>
      <div className="col grow">
        <ConflictResolverView
          conflictedFiles={conflictedFiles}
          selectedFile={selectedFile}
          mutating={mutating}
          onSelectFile={(path) => void selectConflictFile(path)}
          onAutoResolveAll={(strategy) => void autoResolveAll(strategy)}
          onResolveBlock={(path, index, choice) => void resolveConflictBlock(path, index, choice)}
          onAbortMerge={() => void abortMerge()}
          onContinueRebase={() => void continueRebase()}
          onAbortRebase={() => void abortRebase()}
        />
      </div>
    </div>
  );
}
