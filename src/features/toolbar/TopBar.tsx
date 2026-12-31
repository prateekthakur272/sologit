import { openRepository } from "@/features/actions/repository";
import { BranchDropdown } from "@/features/branches/BranchDropdown";
import { CheckBadge } from "@/features/github/CheckBadge";
import { RepoDropdown } from "@/features/repository/RepoDropdown";
import { Btn } from "@/shared/components/buttons";
import { CircularProgress, LinearProgress } from "@/shared/components/progress";
import { Bar, Divider, Spacer } from "@/shared/components/surfaces";
import { T } from "@/shared/components/text";
import { AppConfig } from "@/shared/lib/config";
import { cx } from "@/shared/lib/css";
import { Ic, Ico } from "@/shared/theme/icons";
import { useRepoStore } from "@/state/repoStore";
import { ConflictsBadge } from "./ConflictsBadge";
import { SyncButton } from "./SyncButton";
import styles from "./TopBar.module.css";

/** Repository, branch and sync controls. */
export function TopBar() {
  const hasInfo = useRepoStore((s) => s.snapshot?.info !== undefined);
  const hasConflicts = useRepoStore((s) => s.conflictedFiles.length > 0);
  const loading = useRepoStore((s) => s.loading);
  const mutating = useRepoStore((s) => s.mutating);
  const remoteStatus = useRepoStore((s) => s.remoteStatus);
  return (
    <Bar rule="shadow" className={styles.bar}>
      <Spacer width={12} />
      <div className={cx("row shrink0", styles.logo)}>
        <Ico icon={Ic.logo} tint="var(--accent)" size={16} />
      </div>
      <div className={cx("shrink0", styles.name)}>
        <T text={AppConfig.NAME} weight={700} size={14} softWrap={false} />
      </div>
      {hasInfo ? (
        <>
          <Divider vertical length={48} />
          <div className="row grow">
            <RepoDropdown />
            <Divider vertical length={48} />
            <BranchDropdown />
            <Divider vertical length={48} />
            <SyncButton />
            <Divider vertical length={48} />
            <CheckBadge />
            {hasConflicts && <ConflictsBadge />}
          </div>
        </>
      ) : (
        <div className="grow" />
      )}
      {(loading || mutating) && (
        <div className={cx("row shrink0", styles.status)}>
          <CircularProgress size={13} />
          <T text={remoteStatus ?? (loading ? "refreshing…" : "working…")} size={11} color="var(--accent)" maxLines={1} ellipsis />
        </div>
      )}
      {!hasInfo && <Btn label="Open Repo" icon={Ic.folderOpen} onClick={() => void openRepository()} />}
      <Spacer width={12} />
      {(loading || mutating) && <LinearProgress className={styles.barProgress} />}
    </Bar>
  );
}
