import { Btn } from "@/shared/components/buttons";
import { Clickable } from "@/shared/components/modifiers";
import { T } from "@/shared/components/text";
import type { AppState } from "@/state/appState";
import { cx } from "@/shared/lib/css";
import styles from "./ZoomControl.module.css";

/** Steps the interface size up and down, shown as a percentage of the default. */
export function ZoomControl({ state }: { state: AppState }) {
  const { fontSize } = state.settings;
  return (
    <div className={cx("row shrink0", styles.controls)}>
      <Btn label="−" onClick={() => state.zoom(-1)} enabled={fontSize > 10} />
      <div className={styles.percent}>
        <T text={`${Math.trunc((fontSize * 100) / 13)}%`} mono weight={600} softWrap={false} />
      </div>
      <Btn label="+" onClick={() => state.zoom(1)} enabled={fontSize < 20} />
      {fontSize !== 13 && (
        <Clickable onClick={() => state.zoom(0)} pointer>
          <div className={styles.reset}>
            <T text="Reset" color="var(--accent)" size={12} />
          </div>
        </Clickable>
      )}
    </div>
  );
}
