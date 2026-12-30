import { T } from "@/shared/components/text";
import { cx, cssVars } from "@/shared/lib/css";
import styles from "./SidePane.module.css";

/** One side (ours, base or theirs) of a conflict. */
export function SidePane({ label, text, background, labelColor }: { label: string; text: string; background: string; labelColor: string }) {
  return (
    <div className={cx("col grow", styles.side)} style={cssVars({ "--side-background": background })}>
      <T text={label} size={10} weight={700} color={labelColor} />
      <span className={cx("selectable", styles.code, !text && styles.empty)}>{text || "(empty)"}</span>
    </div>
  );
}
