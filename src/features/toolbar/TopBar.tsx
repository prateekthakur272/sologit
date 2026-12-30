import { openRepository } from "@/features/actions/repository";
import { BranchDropdown } from "@/features/branches/BranchDropdown";
import { RepoDropdown } from "@/features/repository/RepoDropdown";
import { Btn } from "@/shared/components/buttons";
import { Bar, Divider, Spacer } from "@/shared/components/surfaces";
import { T } from "@/shared/components/text";
import { AppConfig } from "@/shared/lib/config";
import { Ic, Ico } from "@/shared/theme/icons";
import { useAppState, useRepo } from "@/state/context";
import { ConflictsBadge } from "./ConflictsBadge";
import { SyncButton } from "./SyncButton";
import { cx } from "@/shared/lib/css";
import styles from "./TopBar.module.css";

/** Repository, branch and sync controls. */
export function TopBar() {
  const state = useAppState();
  const repo = useRepo();
  const info = repo.snapshot?.info;
  return (
    <Bar rule="shadow" className={styles.bar}>
      <Spacer width={12} />
      <div className={cx("row shrink0", styles.logo)}>
        <Ico icon={Ic.logo} tint="var(--accent)" size={16} />
      </div>
      <div className={cx("shrink0", styles.name)}>
        <T text={AppConfig.NAME} weight={700} size={14} softWrap={false} />
      </div>
      {info ? (
        <>
          <Divider vertical length={48} />
          <div className="row grow">
            <RepoDropdown />
            <Divider vertical length={48} />
            <BranchDropdown />
            <Divider vertical length={48} />
            <SyncButton />
            <Divider vertical length={48} />
            {repo.conflictedFiles.length > 0 && <ConflictsBadge />}
          </div>
        </>
      ) : (
        <div className="grow" />
      )}
      {(repo.loading || repo.mutating) && (
        <div className={cx("shrink0", styles.status)}>
          <T
            text={repo.remoteStatus ?? (repo.loading ? "refreshing…" : "working…")}
            size={11}
            color="var(--accent)"
            maxLines={1}
            ellipsis
          />
        </div>
      )}
      {!info && <Btn label="Open Repo" icon={Ic.folderOpen} onClick={() => void openRepository(state)} />}
      <Spacer width={12} />
    </Bar>
  );
}
