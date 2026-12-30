import { Tooltip } from "@/shared/components/Tooltip";
import { Ico, type IconData } from "@/shared/theme/icons";
import { cx } from "@/shared/lib/css";
import styles from "./MiniAction.module.css";

export function MiniAction({
  icon,
  label,
  tooltip,
  onTap,
  accent = false,
}: {
  icon: IconData;
  label: string;
  tooltip: string;
  onTap: () => void;
  accent?: boolean;
}) {
  const fg = accent ? "var(--accent)" : "var(--muted)";
  return (
    <Tooltip message={tooltip}>
      <button type="button" onClick={onTap} className={cx("row", styles.action, accent && styles.accent)}>
        <Ico icon={icon} size={11.5} tint={fg} />
        <span className={cx(styles.label, accent && styles.accent)}>{label}</span>
      </button>
    </Tooltip>
  );
}
