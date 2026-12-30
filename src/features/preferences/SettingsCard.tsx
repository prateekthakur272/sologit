import { T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import type { Pref } from "./sections";
import styles from "./SettingsCard.module.css";

/** Hairline-separated settings form rows sitting directly on the settings canvas. */
export function SettingsCard({ items }: { items: Pref[] }) {
  return (
    <div className={styles.list}>
      {items.map((item, i) => (
        <div key={`${item.title}-${i}`} className={cx("row", styles.row, i > 0 && styles.divided)}>
          <div className={cx("col grow", styles.text)}>
            <T text={item.title} size={13} weight={600} />
            {item.desc?.trim() && <T text={item.desc} color="var(--on-surface-variant)" size={12} mono={item.mono} />}
          </div>
          <div className={cx("shrink0", styles.control)}>{item.control}</div>
        </div>
      ))}
    </div>
  );
}
