import type { WorktreeInfoDto } from "@/ipc/git";
import { Tooltip } from "@/shared/components/Tooltip";
import { IconBtn } from "@/shared/components/buttons";
import { HoverRow } from "@/shared/components/surfaces";
import { T } from "@/shared/components/text";
import { Ic, Ico } from "@/shared/theme/icons";
import { cx } from "@/shared/lib/css";
import styles from "./WorktreeTab.module.css";

export function WorktreeTab({
  worktree: w,
  active,
  onSelect,
  onRemove,
}: {
  worktree: WorktreeInfoDto;
  active: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const label = w.branch ?? (w.isDetached ? "detached" : (w.path.split("/").pop() ?? ""));
  return (
    <Tooltip message={w.path}>
      <HoverRow selected={active} onClick={onSelect} className={cx("row", styles.tab, active && styles.active)}>
        {(hov) => (
          <>
            <Ico icon={w.isMain ? Ic.branch : Ic.folderOpen} size={12.5} tint={active ? "var(--accent)" : "var(--muted)"} />
            <T
              text={label}
              size={11.5}
              mono
              weight={active ? 600 : undefined}
              color={active ? "var(--text)" : "var(--muted)"}
              softWrap={false}
            />
            {w.isMain && label !== "main" && (
              <div className={styles.primary}>
                <span className={styles.primaryText}>primary</span>
              </div>
            )}
            {!w.isMain && hov && (
              <Tooltip message="Remove worktree">
                <IconBtn icon={Ic.close} size={12} color="var(--err)" onClick={onRemove} />
              </Tooltip>
            )}
          </>
        )}
      </HoverRow>
    </Tooltip>
  );
}
