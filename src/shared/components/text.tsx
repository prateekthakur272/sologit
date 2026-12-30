import type { CSSProperties } from "react";
import { cssVars, cx } from "@/shared/lib/css";
import styles from "./text.module.css";

export interface TProps {
  text: string | number;
  color?: string;
  size?: number;
  weight?: number;
  mono?: boolean;
  maxLines?: number;
  ellipsis?: boolean;
  /** false keeps the text on one line. */
  softWrap?: boolean;
  align?: CSSProperties["textAlign"];
  className?: string;
  title?: string;
}

/** App text with a fixed 24px line box. */
export function T({ text, color = "var(--text)", size = 13, weight, mono, maxLines, ellipsis, softWrap, align, className, title }: TProps) {
  const one = maxLines === 1 || softWrap === false;
  const clamped = maxLines !== undefined && maxLines > 1;
  return (
    <span
      title={title}
      className={cx(
        "t",
        one && "one",
        clamped && "clamp",
        ellipsis && "ellipsis",
        styles.text,
        weight !== undefined && styles.weighted,
        mono && styles.mono,
        align && styles.aligned,
        clamped && styles.clamped,
        className,
      )}
      style={cssVars({
        "--t-color": color,
        "--t-size": `${size}px`,
        "--t-weight": weight,
        "--t-align": align,
        "--t-lines": clamped ? maxLines : undefined,
      })}
    >
      {text}
    </span>
  );
}

export const SectionLabel = ({ text }: { text: string }) => <T text={text} color="var(--muted)" size={11} weight={600} maxLines={1} />;
