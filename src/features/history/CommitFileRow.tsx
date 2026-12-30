import { HoverRow } from "@/shared/components/surfaces";
import { gitStatusColor } from "@/shared/theme/theme";
import { cx, cssVars } from "@/shared/lib/css";
import styles from "./CommitFileRow.module.css";

export function CommitFileRow({
  path,
  status,
  selected,
  onClick,
}: {
  path: string;
  status: string;
  selected: boolean;
  onClick: () => void;
}) {
  const color = gitStatusColor(status);
  const slash = path.lastIndexOf("/");
  return (
    <HoverRow selected={selected} onClick={onClick} className={cx("row shrink0", styles.row)}>
      <div className={cx("row shrink0", styles.badge)} style={cssVars({ "--status": color })}>
        <span className={styles.badgeText} style={cssVars({ "--status": color })}>
          {status}
        </span>
      </div>
      <span className={cx("grow", styles.path)}>
        <span className={cx(styles.name, selected && styles.selected)}>{path.slice(slash + 1)}</span>
        {slash >= 0 && <span className={styles.dir}>{`  ${path.slice(0, slash + 1)}`}</span>}
      </span>
    </HoverRow>
  );
}
