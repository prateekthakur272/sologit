import { applyStash, confirmDropStash, popStash, promptStashToBranch } from "@/features/actions/stashes";
import type { StashEntryDto } from "@/ipc/git";
import { Tooltip } from "@/shared/components/Tooltip";
import { Btn, IconBtn } from "@/shared/components/buttons";
import { HoverRow } from "@/shared/components/surfaces";
import { Ic, Ico } from "@/shared/theme/icons";
import { useRepoStore } from "@/state/repoStore";
import { cx } from "@/shared/lib/css";
import styles from "./StashRow.module.css";

export function StashRow({ stash }: { stash: StashEntryDto }) {
  const selectStash = useRepoStore((s) => s.selectStash);
  const { reference, message } = stash;
  return (
    <HoverRow onClick={() => void selectStash(reference)} className={cx("col", styles.row)}>
      <div className={cx("row", styles.titleRow)}>
        <Ico icon={Ic.stash} size={13} tint="var(--warn)" />
        <span className={cx("grow", styles.message)}>{message || reference}</span>
      </div>
      <div className={cx("row", styles.actionsRow)} onClick={(e) => e.stopPropagation()}>
        <span className={styles.reference}>{reference}</span>
        <div className="grow" />
        <Btn label="Branch" onClick={() => promptStashToBranch(reference)} />
        <Btn label="Apply" onClick={() => void applyStash(reference)} />
        <Btn label="Pop" primary onClick={() => void popStash(reference)} />
        <Tooltip message="Drop stash">
          <IconBtn icon={Ic.delete} size={14} color="var(--err)" onClick={() => confirmDropStash(reference)} />
        </Tooltip>
      </div>
    </HoverRow>
  );
}
