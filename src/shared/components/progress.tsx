import { cssVars, cx } from "@/shared/lib/css";
import styles from "./progress.module.css";

/** Material 3 linear progress bar (determinate when `value` 0–100 is given, indeterminate otherwise). */
export function LinearProgress({ value, className }: { value?: number; className?: string }) {
  const determinate = value !== undefined;
  const clamped = determinate ? Math.min(100, Math.max(0, value)) : 0;
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={determinate ? clamped : undefined}
      className={cx(styles.lin, !determinate && styles.ind, className)}
    >
      <div className={styles.bar} style={determinate ? cssVars({ "--progress": `${clamped}%` }) : undefined} />
    </div>
  );
}

/** Material 3 circular indeterminate progress spinner. */
export function CircularProgress({ size = 20, className }: { size?: number; className?: string }) {
  return <div role="progressbar" aria-label="Loading" className={cx(styles.circ, className)} style={cssVars({ "--size": `${size}px` })} />;
}

/** Shimmering skeleton placeholder line. */
export function Skeleton({ width = "100%", height = 12, className }: { width?: string; height?: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cx(styles.skel, className)} style={cssVars({ "--skel-w": width, "--skel-h": `${height}px` })} />
  );
}
