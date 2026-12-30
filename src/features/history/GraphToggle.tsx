/** The compact "Graph" checkbox in the history header. */
import { Ic, Ico } from "@/shared/theme/icons";
import { cx } from "@/shared/lib/css";
import styles from "./GraphToggle.module.css";

export function GraphToggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div
      role="checkbox"
      aria-checked={checked}

      onClick={() => onChange(!checked)}
      className={cx("row", styles.toggle)}
    >
      <div className={cx("row", styles.box, checked && styles.checked)}>
        {checked && <Ico icon={Ic.check} size={10} tint="var(--on-title)" />}
      </div>
      <span className={cx(styles.label, checked && styles.checked)}>Graph</span>
    </div>
  );
}
