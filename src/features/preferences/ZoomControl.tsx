import { Clickable } from "@/shared/components/modifiers";
import { T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import { useAppStore } from "@/state/appStore";
import styles from "./ZoomControl.module.css";

/** Connected stepper for the interface size, shown as a percentage of the default. */
export function ZoomControl() {
  const fontSize = useAppStore((s) => s.settings.fontSize);
  const zoom = useAppStore((s) => s.zoom);
  return (
    <div className={cx("row shrink0", styles.controls)}>
      <div className={cx("row", styles.stepper)}>
        <button
          type="button"
          className={styles.step}
          disabled={fontSize <= 10}
          onClick={() => zoom(-1)}
          aria-label="Decrease interface size"
        >
          −
        </button>
        <span className={styles.percent}>{Math.trunc((fontSize * 100) / 13)}%</span>
        <button
          type="button"
          className={styles.step}
          disabled={fontSize >= 20}
          onClick={() => zoom(1)}
          aria-label="Increase interface size"
        >
          +
        </button>
      </div>
      {fontSize !== 13 && (
        <Clickable onClick={() => zoom(0)} pointer>
          <div className={styles.reset}>
            <T text="Reset" color="var(--primary)" size={12} />
          </div>
        </Clickable>
      )}
    </div>
  );
}
