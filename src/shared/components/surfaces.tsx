/** Layout building blocks shared by the panels: bars, rules, rows, banners and empty states. */
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { cssVars, cx } from "@/shared/lib/css";
import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import { IconBtn } from "./buttons";
import { Field } from "./field";
import { useHover } from "./modifiers";
import { T } from "./text";
import styles from "./surfaces.module.css";

/** How a bar is ruled off: a border takes up a pixel of its height, a shadow is drawn over it. */
type Rule = "border" | "shadow" | "shadow-top";

const rules: Record<Rule, string> = { border: styles.border, shadow: styles.shadow, "shadow-top": styles.shadowTop };

/** A horizontal strip on the panel background: headers, toolbars and footers. */
export function Bar({ rule = "border", className, children }: { rule?: Rule; className?: string; children: ReactNode }) {
  return <div className={cx("row shrink0", styles.bar, rules[rule], className)}>{children}</div>;
}

/** A filter field with a clear button, plus optional controls after it. */
export function SearchBar({
  value,
  onChange,
  placeholder,
  rule,
  children,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  rule?: Rule;
  children?: ReactNode;
}) {
  return (
    <Bar rule={rule} className={styles.searchBar}>
      <div className="grow">
        <Field value={value} onChange={onChange} placeholder={placeholder} />
      </div>
      {value && <IconBtn icon={Ic.close} size={13} onClick={() => onChange("")} />}
      {children}
    </Bar>
  );
}

/** One-pixel rule. A vertical one stretches to its row unless given a `length`. */
export const Divider = ({ vertical, length }: { vertical?: boolean; length?: number }) => (
  <div
    className={cx("shrink0", vertical ? styles.verticalRule : styles.rule)}
    style={length === undefined ? undefined : cssVars({ "--length": `${length}px` })}
  />
);

export const Spacer = ({ width, height }: { width?: number; height?: number }) => (
  <div
    className={cx("shrink0", styles.spacer)}
    style={cssVars({
      "--width": width === undefined ? undefined : `${width}px`,
      "--height": height === undefined ? undefined : `${height}px`,
    })}
  />
);

/** Muted text in the middle of an otherwise empty area. */
export function CenteredMessage({
  text,
  color = "var(--muted)",
  size = 12.5,
  padding,
  align,
}: {
  text: string;
  color?: string;
  size?: number;
  padding?: number;
  align?: CSSProperties["textAlign"];
}) {
  return (
    <div className={cx("row fill", styles.centered)} style={padding === undefined ? undefined : cssVars({ "--padding": `${padding}px` })}>
      <T text={text} color={color} size={size} align={align} />
    </div>
  );
}

/** A full-width warning or error strip with an optional action. */
export function Banner({
  tone,
  icon,
  text,
  maxLines,
  action,
}: {
  tone: "warn" | "err";
  icon: IconData;
  text: string;
  maxLines?: number;
  action?: ReactNode;
}) {
  const color = `var(--${tone})`;
  return (
    <div className={cx("row shrink0", styles.banner, styles[tone])}>
      <Ico icon={icon} tint={color} size={15} />
      <div className="grow">
        <T text={text} color={color} size={12} maxLines={maxLines} />
      </div>
      {action}
    </div>
  );
}

/** A clickable list row with hover and selection backgrounds. Children can react to hover. */
export function HoverRow({
  selected,
  className = "row",
  children,
  ...rest
}: Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  selected?: boolean;
  children: ReactNode | ((hovered: boolean) => ReactNode);
}) {
  const [hovered, bind] = useHover();
  return (
    <div {...rest} {...bind} className={cx(className, styles.hoverRow, selected && styles.selected)}>
      {typeof children === "function" ? children(hovered) : children}
    </div>
  );
}
