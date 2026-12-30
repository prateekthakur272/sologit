import { cx } from "@/shared/lib/css";
import styles from "./CommitBody.module.css";

/** The multi-line extended description of a commit. */
export function CommitBody({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className={cx("shrink0", styles.box)}>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Extended description (optional)"
        spellCheck={false}
        className={styles.textarea}
      />
    </label>
  );
}
