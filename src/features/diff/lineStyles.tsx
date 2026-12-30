import { cx, cssVars } from "@/shared/lib/css";
import styles from "./lineStyles.module.css";

/** Tint behind an added or deleted line. */
export const lineTint = (kind: string) => (kind === "added" ? styles.added : kind === "deleted" ? styles.deleted : undefined);

/** Monospace source text. */
export const code = styles.code;

export const LineNumber = ({ value, width, gap }: { value: number | null; width: number; gap: number }) => (
  <span className={cx("shrink0", styles.number)} style={cssVars({ "--width": `${width}px`, "--gap": `${gap}px` })}>
    {value ?? ""}
  </span>
);
