import { Clickable } from "@/shared/components/modifiers";
import { cx } from "@/shared/lib/css";
import styles from "./PaletteHint.module.css";

/** The "⌘K commands" button. */
export function PaletteHint({ onClick }: { onClick: () => void }) {
  return (
    <Clickable pointer className="shrink0" onClick={onClick}>
      <div className={cx("row", styles.hint)}>
        <span className={styles.keys}>⌘K</span>
        <span className={styles.label}>commands</span>
      </div>
    </Clickable>
  );
}
