import { useState } from "react";
import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import { alpha, ts } from "@/shared/theme/theme";
import { Clickable, useHover } from "./modifiers";
import { T } from "./text";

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
  const [hov, setHov] = useState(false);
  const [pressed, setPressed] = useState(false);
  const base = primary ? "var(--accent)" : "var(--hover)";
  const bg = !enabled
    ? alpha(base, 0.4)
    : hov && primary
      ? `color-mix(in srgb, ${base} 82%, #ffffff)`
      : hov
        ? "var(--selected)"
        : base;
  const fg = primary ? "var(--on-accent)" : danger ? "var(--err)" : "var(--text)";
  const c = enabled ? fg : alpha(fg, 0.5);
  return (
    <div
      role="button"
      title={title}
      aria-disabled={!enabled}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => {
        setHov(false);
        setPressed(false);
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        setPressed(true);
      }}
      onPointerUp={() => setPressed(false)}
      onClick={(e) => {
        e.stopPropagation();
        if (enabled) onClick();
      }}
      className="row shrink0"
      style={{
        justifyContent: "center",
        gap: 5,
        height: 28,
        padding: "0 9px",
        borderRadius: 5,
        cursor: "pointer",
        background: bg,
        boxShadow: primary ? undefined : `inset 0 0 0 1px ${hov && enabled ? alpha("var(--muted)", 0.6) : "var(--border)"}`,
        transform: pressed && enabled ? "scale(0.96)" : undefined,
        transition: "transform 80ms, background-color 100ms",
      }}
    >
      {icon && <Ico icon={icon} tint={c} size={14} />}
      {label && <span style={{ color: c, fontSize: ts(12), lineHeight: 1, fontWeight: primary ? 600 : 500, whiteSpace: "nowrap" }}>{label}</span>}
    </div>
  );
}

/** Square icon-only button. */
export function IconBtn({ icon, onClick, color, size = 16, title }: { icon: IconData; onClick: () => void; color?: string; size?: number; title?: string }) {
  const [hov, bind] = useHover();
  return (
    <Clickable onClick={onClick} pointer radius={5} className="shrink0" title={title} role="button">
      <div {...bind} className="row" style={{ width: 26, height: 26, justifyContent: "center", borderRadius: 5, background: hov ? "var(--hover)" : "transparent" }}>
        <Ico icon={icon} tint={hov ? "var(--text)" : (color ?? "var(--muted)")} size={size} />
      </div>
    </Clickable>
  );
}

/** Checkbox without a label. */
export function Check({ checked, onChange, partial = false }: { checked: boolean; onChange: (v: boolean) => void; partial?: boolean }) {
  const on = checked || partial;
  return (
    <Clickable pointer radius={3} className="shrink0" onClick={() => onChange(!checked)} role="checkbox" aria-checked={partial ? "mixed" : checked}>
      <div
        className="row"
        style={{
          width: 16,
          height: 16,
          justifyContent: "center",
          borderRadius: 3,
          background: on ? "var(--accent)" : "transparent",
          border: `1px solid ${on ? "var(--accent)" : "var(--muted)"}`,
        }}
      >
        {partial ? <Ico icon={Ic.dash} tint="#000000" size={13} /> : checked ? <Ico icon={Ic.check} tint="#000000" size={13} /> : null}
      </div>
    </Clickable>
  );
}

/** Checkbox with a text label. */
export function LabeledCheck({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <Clickable onClick={() => onChange(!checked)} style={{ alignSelf: "flex-start" }}>
      <div className="row" style={{ gap: 8, padding: "2px 0" }}>
        <Check checked={checked} onChange={onChange} />
        <T text={label} />
      </div>
    </Clickable>
  );
}
