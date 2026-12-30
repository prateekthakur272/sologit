import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import { Tiny } from "./Tiny";
import { cx, cssVars } from "@/shared/lib/css";
import styles from "./ActionTile.module.css";

export function ActionTile({
  icon,
  color,
  title,
  subtitle,
  onClick,
}: {
  icon: IconData;
  color: string;
  title: string;
  subtitle: string;
  onClick: () => void;
}) {
  return (
    <div
      role="button"

      onClick={onClick}
      className={cx("row grow", styles.tile)}
      style={cssVars({ "--tile": color })}
    >
      <div className={cx("row shrink0", styles.icon)} style={cssVars({ "--tile": color })}>
        <Ico icon={icon} tint={color} size={16} />
      </div>
      <div className={cx("col grow", styles.text)}>
        <div className={cx("row", styles.titleRow)}>
          <Tiny text={title} size={12.5} color="var(--text)" />
          <Ico icon={Ic.arrowOut} tint="var(--muted)" size={11} className={styles.arrow} />
        </div>
        <Tiny text={subtitle} size={10.5} color="var(--muted)" weight={400} />
      </div>
    </div>
  );
}
