import { applyStash, confirmDropStash, popStash, promptStashToBranch } from "@/features/actions/stashes";
import type { StashEntryDto } from "@/ipc/git";
import { Tooltip } from "@/shared/components/Tooltip";
import { Btn, IconBtn } from "@/shared/components/buttons";
import { HoverRow } from "@/shared/components/surfaces";
import { Ic, Ico } from "@/shared/theme/icons";
import { useAppState, useRepo } from "@/state/context";
import { cx } from "@/shared/lib/css";
import styles from "./StashRow.module.css";

export function StashRow({ stash }: { stash: StashEntryDto }) {
  const state = useAppState();
  const repo = useRepo();
  const { reference, message } = stash;
  return (
    <HoverRow onClick={() => void repo.selectStash(reference)} className={cx("col", styles.row)}>
      <div className={cx("row", styles.titleRow)}>
        <Ico icon={Ic.stash} size={13} tint="var(--warn)" />
        <span className={cx("grow", styles.message)}>{message || reference}</span>
      </div>
      <div className={cx("row", styles.actionsRow)} onClick={(e) => e.stopPropagation()}>
        <span className={styles.reference}>{reference}</span>
        <div className="grow" />
        <Btn label="Branch" onClick={() => promptStashToBranch(state, repo, reference)} />
        <Btn label="Apply" onClick={() => void applyStash(state, repo, reference)} />
        <Btn label="Pop" primary onClick={() => void popStash(state, repo, reference)} />
        <Tooltip message="Drop stash">
          <IconBtn icon={Ic.delete} size={14} color="var(--err)" onClick={() => confirmDropStash(state, repo, reference)} />
        </Tooltip>
      </div>
    </HoverRow>
  );
}
