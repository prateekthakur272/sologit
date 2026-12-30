import { Clickable } from "@/shared/components/modifiers";
import { cx } from "@/shared/lib/css";
import styles from "./Toggle.module.css";

/** An on / off switch. */
export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <Clickable onClick={() => onChange(!on)} pointer radius={11} className="shrink0" role="switch" aria-checked={on}>
      <div className={cx("row", styles.track, on && styles.on)}>
        <div className={styles.knob} />
      </div>
    </Clickable>
  );
}
