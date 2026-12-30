import { Clickable } from "@/shared/components/modifiers";
import { SectionLabel, T } from "@/shared/components/text";
import { cx, cssVars } from "@/shared/lib/css";
import styles from "./SectionHeader.module.css";

export function SectionHeader({
  label,
  count,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}: {
  label: string;
  count: number;
  actionLabel?: string | null;
  onAction?: (() => void) | null;
  secondaryLabel?: string | null;
  onSecondary?: (() => void) | null;
}) {
  const badge = label === "STAGED" ? "var(--ok)" : "var(--warn)";
  const link = (text: string, color: string, onClick: () => void) => (
    <Clickable onClick={onClick} pointer className="shrink0">
      <div className={styles.link}>
        <T text={text} size={11} color={color} softWrap={false} />
      </div>
    </Clickable>
  );
  return (
    <div className={cx("row", styles.header)}>
      <div className="shrink0">
        <SectionLabel text={label} />
      </div>
      <div className={cx(styles.count, count > 0 && styles.filled)} style={cssVars({ "--badge": badge })}>
        <span className={cx(styles.countText, count > 0 && styles.filled)} style={cssVars({ "--badge": badge })}>
          {count}
        </span>
      </div>
      <div className="grow" />
      {secondaryLabel && onSecondary && link(secondaryLabel, "var(--err)", onSecondary)}
      {actionLabel && onAction && link(actionLabel, "var(--accent)", onAction)}
    </div>
  );
}
