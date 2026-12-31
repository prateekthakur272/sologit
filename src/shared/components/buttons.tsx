import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import { cx } from "@/shared/lib/css";
import { Clickable } from "./modifiers";
import { T } from "./text";
import styles from "./buttons.module.css";

export interface BtnProps {
  label: string;
  onClick: () => void;
  primary?: boolean;
  enabled?: boolean;
  danger?: boolean;
  icon?: IconData;
  title?: string;
}

/** Text button with optional icon and primary/danger styling. */
export function Btn({ label, onClick, primary = false, enabled = true, danger = false, icon, title }: BtnProps) {
  // Icons take an explicit tint, so it has to repeat the label colour.
  const fg = !enabled
    ? "color-mix(in srgb, var(--on-surface) 50%, transparent)"
    : primary
      ? "var(--on-accent)"
      : danger
        ? "var(--err)"
        : "var(--text)";
  return (
    <button
      type="button"
      title={title}
      disabled={!enabled}
      aria-disabled={!enabled}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        if (enabled) onClick();
      }}
      className={cx("row shrink0", styles.btn, primary && styles.primary, danger && styles.danger)}
    >
      {icon && <Ico icon={icon} tint={fg} size={14} />}
      {label && <span className={styles.label}>{label}</span>}
    </button>
  );
}

/** Square icon-only button. */
export function IconBtn({
  icon,
  onClick,
  color,
  size = 16,
  title,
}: {
  icon: IconData;
  onClick: () => void;
  color?: string;
  size?: number;
  title?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cx("row shrink0", styles.iconBtn)}
    >
      <Ico icon={icon} tint={color ?? "var(--muted)"} size={size} />
    </button>
  );
}

/** Checkbox without a label. */
export function Check({ checked, onChange, partial = false }: { checked: boolean; onChange: (v: boolean) => void; partial?: boolean }) {
  const on = checked || partial;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={partial ? "mixed" : checked}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className={cx("row shrink0", styles.box, on && styles.checked)}
    >
      {partial ? <Ico icon={Ic.dash} tint="#000000" size={13} /> : checked ? <Ico icon={Ic.check} tint="#000000" size={13} /> : null}
    </button>
  );
}

/** Checkbox with a text label. */
export function LabeledCheck({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <Clickable onClick={() => onChange(!checked)} className={styles.labeledCheck}>
      <div className={cx("row", styles.labeledCheckRow)}>
        <Check checked={checked} onChange={onChange} />
        <T text={label} />
      </div>
    </Clickable>
  );
}
