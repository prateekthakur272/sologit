import { Clickable } from "@/shared/components/modifiers";
import { Ic, Ico } from "@/shared/theme/icons";
import { useRepoStore } from "@/state/repoStore";
import { cx } from "@/shared/lib/css";
import styles from "./ConflictsBadge.module.css";

/** Toggles the conflict resolver while files are conflicted. */
export function ConflictsBadge() {
  const count = useRepoStore((s) => s.conflictedFiles.length);
  const centerTab = useRepoStore((s) => s.centerTab);
  const setCenterTab = useRepoStore((s) => s.setCenterTab);
  return (
    <Clickable
      pointer
      className={cx("shrink0", styles.badge)}
      onClick={() => setCenterTab(centerTab === "Conflicts" ? "Changes" : "Conflicts")}
    >
      <div className={cx("row", styles.chip)}>
        <Ico icon={Ic.warning} size={13} tint="var(--err)" />
        <span className={styles.label}>Conflicts ({count})</span>
      </div>
    </Clickable>
  );
}
