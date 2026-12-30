import { T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import styles from "./ShortcutRow.module.css";

export const ShortcutRow = ({ keys, desc }: { keys: string; desc: string }) => (
  <div className={cx("row", styles.row)}>
    <div className={cx("shrink0", styles.keys)}>
      <T text={keys} mono size={11.5} color="var(--accent)" />
    </div>
    <div className="grow">
      <T text={desc} size={12} color="var(--muted)" />
    </div>
  </div>
);
