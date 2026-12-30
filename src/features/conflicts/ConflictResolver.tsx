import type { ConflictFileDto } from "@/ipc/git";
import { CenteredMessage } from "@/shared/components/surfaces";
import { T } from "@/shared/components/text";
import { Ic, Ico } from "@/shared/theme/icons";
import "@/shared/theme/views.css";
import { ConflictBlockCard } from "./ConflictBlockCard";
import { ConflictFileTabs } from "./ConflictFileTabs";
import { ResolveToolbar } from "./ResolveToolbar";
import { cx } from "@/shared/lib/css";
import styles from "./ConflictResolver.module.css";

export interface ConflictResolverViewProps {
  conflictedFiles: string[];
  selectedFile: ConflictFileDto | null;
  mutating: boolean;
  onSelectFile: (path: string) => void;
  onAutoResolveAll: (strategy: string) => void;
  onResolveBlock: (path: string, blockIndex: number, choice: string) => void;
  onAbortMerge: () => void;
  onContinueRebase: () => void;
  onAbortRebase: () => void;
}

/** Conflict resolver: auto-resolve strategies, per-block 3-way cards and merge/rebase recovery. */
export function ConflictResolverView({
  conflictedFiles,
  selectedFile: file,
  mutating,
  onSelectFile,
  onAutoResolveAll,
  onResolveBlock,
  onAbortMerge,
  onContinueRebase,
  onAbortRebase,
}: ConflictResolverViewProps) {
  if (!conflictedFiles.length) {
    return (
      <div className={cx("col fill", styles.clean)}>
        <Ico icon={Ic.checkCircle} tint="var(--ok)" size={32} />
        <T text="No merge conflicts." color="var(--muted)" size={12.5} />
      </div>
    );
  }

  const enabled = !mutating;
  return (
    <div className="col fill">
      <ResolveToolbar
        enabled={enabled}
        onAutoResolveAll={onAutoResolveAll}
        onAbortMerge={onAbortMerge}
        onContinueRebase={onContinueRebase}
        onAbortRebase={onAbortRebase}
      />
      <ConflictFileTabs files={conflictedFiles} selected={file?.path} onSelect={onSelectFile} />
      <div className="grow">
        {!file ? (
          <CenteredMessage text="Select a conflicted file above to resolve." />
        ) : !file.blocks.length ? (
          <CenteredMessage text={`No conflict markers found in ${file.path}.`} />
        ) : (
          <div className={cx("col scroll fill", styles.blocks)}>
            {file.blocks.map((block) => (
              <ConflictBlockCard
                key={block.index}
                block={block}
                enabled={enabled}
                onResolve={(choice) => onResolveBlock(file.path, block.index, choice)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
