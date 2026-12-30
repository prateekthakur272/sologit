import { cssVars } from "@/shared/lib/css";
import styles from "./DiffStat.module.css";

/** The added / removed line count badge. */
export function DiffStat({ text, color }: { text: string; color: string }) {
  return (
    <div className={styles.stat} style={cssVars({ "--stat": color })}>
      <span className={styles.text} style={cssVars({ "--stat": color })}>
        {text}
      </span>
    </div>
  );
}
