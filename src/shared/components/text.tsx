import type { CSSProperties } from "react";
import { alpha, ts } from "@/shared/theme/theme";
import { Clickable, cx, useHover } from "./modifiers";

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
  style?: CSSProperties;
  className?: string;
  title?: string;
}

/** App text with a fixed 24px line box. */
export function T({ text, color = "var(--text)", size = 13, weight, mono, maxLines, ellipsis, softWrap, align, style, className, title }: TProps) {
  const one = maxLines === 1 || softWrap === false;
  return (
    <span
      title={title}
      className={cx("t", one && "one", maxLines !== undefined && maxLines > 1 && "clamp", ellipsis && "ellipsis", className)}
      style={{
        color,
        fontSize: ts(size),
        lineHeight: ts(24),
        fontWeight: weight,
        fontFamily: mono ? "var(--mono)" : undefined,
        textAlign: align,
        WebkitLineClamp: maxLines !== undefined && maxLines > 1 ? maxLines : undefined,
        ...style,
      }}
    >
      {text}
    </span>
  );
}

export const SectionLabel = ({ text }: { text: string }) => <T text={text} color="var(--muted)" size={11} weight={600} maxLines={1} />;

/** Small rounded label. */
export const Chip = ({ text, color }: { text: string; color: string }) => (
  <div className="shrink0" style={{ padding: "3px 8px", background: alpha(color, 0.16), borderRadius: 4 }}>
    <T text={text} color={color} size={12} weight={600} softWrap={false} />
  </div>
);

export function Pill({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  const [hov, bind] = useHover();
  return (
    <Clickable onClick={onClick} pointer radius={14} className="shrink0">
      <div
        {...bind}
        style={{
          padding: "4px 11px",
          borderRadius: 14,
          background: selected ? alpha("var(--accent)", 0.18) : hov ? "var(--hover)" : "transparent",
          boxShadow: `inset 0 0 0 1px ${selected ? alpha("var(--accent)", 0.6) : "var(--border)"}`,
        }}
      >
        <T text={label} color={selected ? "var(--accent)" : "var(--text)"} size={12} weight={selected ? 600 : undefined} softWrap={false} />
      </div>
    </Clickable>
  );
}
