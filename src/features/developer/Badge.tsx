import { Tiny } from "./Tiny";
import { cx, cssVars } from "@/shared/lib/css";
import styles from "./Badge.module.css";

export const Badge = ({ label, color, dot }: { label: string; color: string; dot?: boolean }) => (
  <div className={cx("row", styles.badge)} style={cssVars({ "--badge": color })}>
    {dot && <div className={styles.dot} style={cssVars({ "--badge": color })} />}
    <Tiny text={label} size={10} color={color} />
  </div>
);
