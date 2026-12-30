import { cx } from "@/shared/lib/css";
import styles from "./Toggle.module.css";

/** An on / off switch. */
export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!on);
      }}
      className={cx("row shrink0", styles.track, on && styles.on)}
    >
      <div className={styles.knob} />
    </button>
  );
}
