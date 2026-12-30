import { useState } from "react";
import { Caption, DropButton, SidePane } from "@/shared/components/dropdown";
import { Ic } from "@/shared/theme/icons";
import { useRepo } from "@/state/context";
import { BranchPopover } from "./BranchPopover";
import { cx } from "@/shared/lib/css";
import styles from "./BranchDropdown.module.css";

/** "Current Branch" button + searchable side pane. */
export function BranchDropdown() {
  const repo = useRepo();
  const [open, setOpen] = useState(false);
  const snap = repo.snapshot;
  if (!snap) return null;
  const { info, ahead, behind } = snap;
  const close = () => setOpen(false);
  return (
    <>
      <DropButton
        icon={info.isWorktree ? Ic.folderOpen : Ic.branch}
        iconTint={info.isDetached ? "var(--warn)" : "var(--accent)"}
        top={
          <div className={cx("row", styles.caption)}>
            <Caption text={info.isDetached ? "Detached HEAD" : "Current Branch"} color={info.isDetached ? "var(--warn)" : "var(--muted)"} />
            {(ahead > 0 || behind > 0) && (
              <span className={cx("shrink0", styles.aheadBehind)}>
                ↑{ahead} ↓{behind}
              </span>
            )}
          </div>
        }
        name={info.headName}
        onClick={() => setOpen(true)}
      />
      <SidePane open={open} title="Branches" onClose={close}>
        <BranchPopover onClose={close} />
      </SidePane>
    </>
  );
}
