import { confirmDeleteBranch, confirmMergeBranch } from "@/features/actions/branches";
import { Tooltip } from "@/shared/components/Tooltip";
import { IconBtn } from "@/shared/components/buttons";
import { showContextMenu } from "@/shared/components/contextMenu";
import { clip } from "@/shared/components/dropdown";
import { HoverRow } from "@/shared/components/surfaces";
import { cx } from "@/shared/lib/css";
import { Ic, Ico } from "@/shared/theme/icons";
import { useRepoStore } from "@/state/repoStore";
import { branchMenu } from "./branchMenu";
import styles from "./BranchRow.module.css";

export function BranchRow({
  name,
  isCurrent,
  isRemote,
  currentName,
  onClose,
}: {
  name: string;
  isCurrent: boolean;
  isRemote: boolean;
  currentName: string;
  onClose: () => void;
}) {
  const switchBranch = useRepoStore((s) => s.switchBranch);
  const merge = () => {
    onClose();
    confirmMergeBranch(name, currentName);
  };
  const remove = () => {
    onClose();
    confirmDeleteBranch(name);
  };

  return (
    <HoverRow
      selected={isCurrent}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const items = branchMenu({ name, isCurrent, isRemote, currentName, onClose, merge, remove });
        showContextMenu(items, { x: e.clientX, y: e.clientY });
      }}
      onClick={() => {
        onClose();
        if (!isCurrent && !isRemote) void switchBranch(name);
      }}
      className={cx("row", styles.row)}
    >
      {(hov) => (
        <>
          <Ico icon={isRemote ? Ic.remote : Ic.branch} size={13} tint={isCurrent ? "var(--accent)" : "var(--muted)"} />
          <span className={cx("grow", clip, styles.name, isCurrent && styles.current, !isCurrent && isRemote && styles.remote)}>
            {name}
          </span>
          {hov && !isCurrent && !isRemote ? (
            <div className={cx("row shrink0", styles.actions)}>
              <Tooltip message={`Merge into ${currentName}`}>
                <IconBtn icon={Ic.commit} size={13} color="var(--accent)" onClick={merge} />
              </Tooltip>
              <Tooltip message="Delete branch">
                <IconBtn icon={Ic.delete} size={13} color="var(--err)" onClick={remove} />
              </Tooltip>
            </div>
          ) : (
            isCurrent && <Ico icon={Ic.check} size={14} tint="var(--accent)" />
          )}
        </>
      )}
    </HoverRow>
  );
}
