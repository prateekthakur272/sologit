import { cssVars } from "@/shared/lib/css";
import styles from "./Tiny.module.css";

/** Tightly set text, without the 24px line box of `T`. */
export const Tiny = ({ text, size, color, weight = 600 }: { text: string; size: number; color: string; weight?: number }) => (
  <span className={styles.tiny} style={cssVars({ "--color": color, "--size": `${size}px`, "--weight": weight })}>
    {text}
  </span>
);
