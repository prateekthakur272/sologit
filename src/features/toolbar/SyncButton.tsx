import { Tooltip } from "@/shared/components/Tooltip";
import { Ico } from "@/shared/theme/icons";
import { alpha } from "@/shared/theme/theme";
import { useSyncAction } from "./useSyncAction";
import { cx } from "@/shared/lib/css";
import styles from "./SyncButton.module.css";

export function SyncButton() {
  const { icon, label, subtitle, tooltip, highlight, busy, active, start } = useSyncAction();
  const syncing = active !== null;
  const strong = syncing || highlight;

  return (
    <Tooltip message={tooltip}>
      <button
        type="button"
        disabled={busy}
        aria-disabled={busy}
        onClick={busy ? undefined : start}
        className={cx("row", styles.button, busy && styles.busy, busy && !syncing && styles.dimmed)}
      >
        <div
          className={cx(
            styles.icon,
            syncing && active === "pull" && styles.down,
            syncing && active === "push" && styles.up,
            syncing && active !== "pull" && active !== "push" && styles.spin,
          )}
        >
          <Ico icon={icon} size={16} tint={strong ? "var(--accent)" : alpha("var(--accent)", 0.78)} className={styles.glyph} />
        </div>
        <div className={cx("col", styles.text)}>
          <span className={cx(styles.label, strong && styles.strong)}>{label}</span>
          <span className={styles.subtitle}>{subtitle}</span>
        </div>
      </button>
    </Tooltip>
  );
}
