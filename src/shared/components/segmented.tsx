import { cx } from "@/shared/lib/css";
import { Clickable } from "./modifiers";
import styles from "./segmented.module.css";

/** A bordered segmented selector: one option is filled with the accent colour. */
export function Segmented({ options, selected, onSelect }: { options: string[]; selected: string; onSelect: (v: string) => void }) {
  return (
    <div className={cx("row shrink0", styles.group)}>
      {options.map((o) => (
        <Clickable key={o} onClick={() => onSelect(o)} pointer radius={4}>
          <div className={cx("row", styles.option, o === selected && styles.selected)}>
            <span className={styles.label}>{o}</span>
          </div>
        </Clickable>
      ))}
    </div>
  );
}
