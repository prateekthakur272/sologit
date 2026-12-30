/** The conflict resolver bound to the open repository, shown in place of the diff. */
import { Btn } from "@/shared/components/buttons";
import { Bar } from "@/shared/components/surfaces";
import { SectionLabel } from "@/shared/components/text";
import { Ic } from "@/shared/theme/icons";
import { useAppState, useRepo } from "@/state/context";
import { ConflictResolverView } from "./ConflictResolver";
import { cx } from "@/shared/lib/css";
import styles from "./ConflictsPanel.module.css";

export function ConflictsPanel() {
  const state = useAppState();
  const repo = useRepo();

  const autoResolveAll = async (strategy: string) => {
    const result = await repo.autoResolveAll(strategy);
    if (result) state.showToast(`Resolved ${result.blocksResolved} conflict(s); ${result.remainingFiles.length} file(s) remaining`);
  };

  return (
    <div className={cx("col fill", styles.panel)}>
      <Bar className={styles.header}>
        <SectionLabel text={`CONFLICTS (${repo.conflictedFiles.length})`} />
        <div className="grow" />
        <Btn label="Back to Diff" icon={Ic.close} onClick={() => repo.setCenterTab("Changes")} />
      </Bar>
      <div className="col grow">
        <ConflictResolverView
          conflictedFiles={repo.conflictedFiles}
          selectedFile={repo.selectedConflictFile}
          mutating={repo.mutating}
          onSelectFile={(path) => void repo.selectConflictFile(path)}
          onAutoResolveAll={(strategy) => void autoResolveAll(strategy)}
          onResolveBlock={(path, index, choice) => void repo.resolveConflictBlock(path, index, choice)}
          onAbortMerge={() => void repo.abortMerge()}
          onContinueRebase={() => void repo.continueRebase()}
          onAbortRebase={() => void repo.abortRebase()}
        />
      </div>
    </div>
  );
}
