import { type ReactNode, useEffect, useRef, useState } from "react";
import { Ic } from "@/shared/theme/icons";
import { IconBtn } from "./buttons";
import { Clickable } from "./modifiers";
import { Bar } from "./surfaces";
import { SectionLabel, T } from "./text";
import { cssVars, cx } from "@/shared/lib/css";
import styles from "./layout.module.css";

/** Section header bar for sidebars and panels. */
export function PanelHeader({ title, trailing }: { title: string; trailing?: ReactNode }) {
  return (
    <Bar rule="shadow" className={styles.panelHeader}>
      <div className="grow">
        <SectionLabel text={title.toUpperCase()} />
      </div>
      {trailing}
    </Bar>
  );
}

/** Horizontal view switcher rendered as a tinted segmented pill tray. */
export function Tabs({
  items,
  selected,
  onSelect,
  badge,
}: {
  items: string[];
  selected: string;
  onSelect: (t: string) => void;
  badge?: (t: string) => string | null | undefined;
}) {
  return (
    <div className={cx("shrink0", styles.tabStrip)}>
      <div className={cx("row", styles.tabs)}>
        {items.map((t) => {
          const sel = t === selected;
          const b = badge?.(t);
          return (
            <Clickable
              key={t}
              onClick={() => onSelect(t)}
              pointer
              radius={8}
              role="tab"
              aria-selected={sel}
              className={cx("grow", styles.tabItem)}
            >
              <div className={cx("row", styles.tab, sel && styles.tabActive)}>
                <div className={styles.tabLabel}>
                  {/* Reserve the bold width so tabs never shift on selection. */}
                  <T text={t} weight={600} size={12} softWrap={false} className={cx(styles.stacked, styles.ghost)} />
                  <T
                    text={t}
                    color={sel ? "var(--on-primary-container)" : "var(--on-surface-variant)"}
                    weight={sel ? 600 : 500}
                    size={12}
                    softWrap={false}
                    className={styles.stacked}
                  />
                </div>
                {b != null && <span className={cx(styles.tabBadge, sel && styles.tabBadgeActive)}>{b}</span>}
              </div>
            </Clickable>
          );
        })}
      </div>
    </div>
  );
}

/** Centered dialog panel over a scrim. Clicking the scrim or pressing Escape closes it. */
export function ModalBox({
  title,
  onClose,
  width = 560,
  height,
  actions,
  children,
}: {
  title: string;
  onClose: () => void;
  width?: number;
  height?: number;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div
      ref={ref}
      tabIndex={-1}
      className={cx("row", styles.scrim)}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-label={title}
        className={cx("col", styles.dialog, height !== undefined && styles.fixedHeight)}
        style={cssVars({ "--width": `${width}px`, "--height": height === undefined ? undefined : `${height}px` })}
      >
        <div className={cx("row shrink0", styles.dialogTitle)}>
          <div className="grow">
            <T text={title} size={15} weight={600} />
          </div>
          <IconBtn icon={Ic.close} onClick={onClose} />
        </div>
        <div className={cx("col", styles.dialogBody)}>{children}</div>
        <div className={cx("row shrink0", styles.dialogActions)}>{actions}</div>
        <div className={styles.dialogOutline} />
      </div>
    </div>
  );
}

/** Two panes separated by a draggable divider. */
export function SplitPane({
  vertical,
  fraction,
  onFraction,
  first,
  second,
}: {
  vertical: boolean;
  fraction: number;
  onFraction: (f: number) => void;
  first: ReactNode;
  second: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const latest = useRef({ fraction, onFraction });
  latest.current = { fraction, onFraction };

  const start = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const box = host.current!.getBoundingClientRect();
    const total = Math.max(1, vertical ? box.height : box.width);
    let last = vertical ? e.clientY : e.clientX;
    let f = latest.current.fraction;
    setDragging(true);
    document.body.style.cursor = vertical ? "ns-resize" : "ew-resize";
    const move = (ev: PointerEvent) => {
      const at = vertical ? ev.clientY : ev.clientX;
      f = Math.min(0.88, Math.max(0.12, f + (at - last) / total));
      last = at;
      latest.current.onFraction(f);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.body.style.cursor = "";
      setDragging(false);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  return (
    <div ref={host} className={cx(styles.split, vertical && styles.vertical)}>
      <div className={cx(styles.pane, styles.first)} style={cssVars({ "--first": `${fraction * 100}%` })}>
        {first}
      </div>
      <div role="separator" onPointerDown={start} className={cx(styles.splitter, dragging && styles.dragging)} />
      <div className={cx(styles.pane, styles.second)}>{second}</div>
    </div>
  );
}

/** Disclosure chevron: points right when collapsed, rotates to point down when open. */
export const Chevron = ({ open, color = "var(--muted)" }: { open: boolean; color?: string }) => (
  <svg width="14" height="14" viewBox="0 0 14 14" className={cx(styles.chevron, open && styles.chevronOpen)}>
    <path d="M5.04 3.08 L9.24 7 L5.04 10.92" fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
