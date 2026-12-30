import { type CSSProperties, type ReactNode, type Ref, useEffect, useRef, useState } from "react";
import { Ic, Ico } from "@/shared/theme/icons";
import { IconBtn } from "./buttons";
import { Clickable } from "./modifiers";
import { SectionLabel, T } from "./text";

/** Height shared by buttons, dropdowns and single-line text fields. */
export const CONTROL_H = 28;

/** Section header bar for sidebars and panels. */
export function PanelHeader({ title, trailing }: { title: string; trailing?: ReactNode }) {
  return (
    <div className="row shrink0" style={{ height: 36, padding: "0 6px 0 12px", background: "var(--panel)", boxShadow: "inset 0 -1px 0 var(--border)" }}>
      <div className="grow">
        <SectionLabel text={title.toUpperCase()} />
      </div>
      {trailing}
    </div>
  );
}

/** Horizontal tab strip. */
export function Tabs({ items, selected, onSelect, badge }: { items: string[]; selected: string; onSelect: (t: string) => void; badge?: (t: string) => string | null | undefined }) {
  return (
    <div className="shrink0" style={{ boxShadow: "inset 0 -1px 0 var(--border)", overflowX: "auto" }}>
      <div className="row" style={{ gap: 2, alignItems: "stretch", width: "max-content" }}>
        {items.map((t) => {
          const sel = t === selected;
          const b = badge?.(t);
          return (
            <Clickable key={t} onClick={() => onSelect(t)} pointer role="tab" aria-selected={sel}>
              <div style={{ padding: "8px 10px 0" }}>
                <div className="row" style={{ justifyContent: "center", gap: 4 }}>
                  <div style={{ display: "grid", justifyItems: "center" }}>
                    {/* Reserve the bold width so tabs never shift on selection. */}
                    <T text={t} weight={600} softWrap={false} style={{ gridArea: "1/1", visibility: "hidden" }} />
                    <T text={t} color={sel ? "var(--text)" : "var(--muted)"} weight={sel ? 600 : undefined} softWrap={false} style={{ gridArea: "1/1" }} />
                  </div>
                  {b != null && <T text={b} color="var(--accent)" size={11} weight={600} softWrap={false} />}
                </div>
                <div style={{ height: 2, marginTop: 6, background: sel ? "var(--accent)" : "transparent" }} />
              </div>
            </Clickable>
          );
        })}
      </div>
    </div>
  );
}

/** Centered dialog panel over a scrim. Clicking the scrim or pressing Escape closes it. */
export function ModalBox({ title, onClose, width = 560, height, actions, children }: {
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
      className="row"
      style={{ position: "absolute", inset: 0, justifyContent: "center", background: "rgb(0 0 0 / 0.5)", outline: "none", zIndex: 20 }}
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
        className="col"
        style={{ width, height, maxWidth: "100%", maxHeight: height ? "100%" : "min(760px, 100%)", borderRadius: 10, overflow: "hidden", background: "var(--panel)", position: "relative" }}
      >
        <div className="row shrink0" style={{ padding: "8px 8px 8px 16px", boxShadow: "inset 0 -1px 0 var(--border)" }}>
          <div className="grow">
            <T text={title} size={15} weight={600} />
          </div>
          <IconBtn icon={Ic.close} onClick={onClose} />
        </div>
        <div className="col" style={{ flex: height ? "1 1 0" : "0 1 auto", padding: 16, gap: 10, alignItems: "flex-start", overflow: "hidden" }}>
          {children}
        </div>
        <div className="row shrink0" style={{ padding: "0 16px 14px", justifyContent: "flex-end", gap: 8 }}>
          {actions}
        </div>
        <div style={{ position: "absolute", inset: 0, borderRadius: 10, boxShadow: "inset 0 0 0 1px var(--border)", pointerEvents: "none" }} />
      </div>
    </div>
  );
}

/** Two panes separated by a draggable divider. */
export function SplitPane({ vertical, fraction, onFraction, first, second }: {
  vertical: boolean;
  fraction: number;
  onFraction: (f: number) => void;
  first: ReactNode;
  second: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState({ hover: false, drag: false });
  const latest = useRef({ fraction, onFraction });
  latest.current = { fraction, onFraction };

  const start = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const box = host.current!.getBoundingClientRect();
    const total = Math.max(1, vertical ? box.height : box.width);
    let last = vertical ? e.clientY : e.clientX;
    let f = latest.current.fraction;
    setActive((a) => ({ ...a, drag: true }));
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
      setActive((a) => ({ ...a, drag: false }));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const pane: CSSProperties = { display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0, minHeight: 0 };
  return (
    <div ref={host} style={{ display: "flex", flexDirection: vertical ? "column" : "row", width: "100%", height: "100%", minWidth: 0, minHeight: 0 }}>
      <div style={{ ...pane, flex: "none", [vertical ? "height" : "width"]: `${fraction * 100}%` }}>{first}</div>
      <div
        role="separator"
        onPointerDown={start}
        onMouseEnter={() => setActive((a) => ({ ...a, hover: true }))}
        onMouseLeave={() => setActive((a) => ({ ...a, hover: false }))}
        style={{
          flex: "none",
          [vertical ? "height" : "width"]: 3,
          cursor: vertical ? "ns-resize" : "ew-resize",
          background: active.hover || active.drag ? "var(--accent)" : "var(--border)",
          transition: "background-color 120ms",
        }}
      />
      <div style={{ ...pane, flex: "1 1 0" }}>{second}</div>
    </div>
  );
}

/** Vertically scrollable area filling its parent. */
export const ScrollBox = ({ children, scrollRef, style }: { children?: ReactNode; scrollRef?: Ref<HTMLDivElement>; style?: CSSProperties }) => (
  <div ref={scrollRef} style={{ width: "100%", height: "100%", overflowY: "auto", overflowX: "hidden", ...style }}>
    {children}
  </div>
);

/** Disclosure chevron: points right when collapsed, rotates to point down when open. */
export const Chevron = ({ open, color = "var(--muted)" }: { open: boolean; color?: string }) => (
  <svg width="14" height="14" viewBox="0 0 14 14" style={{ flex: "none", transform: `rotate(${open ? 90 : 0}deg)`, transition: "transform 140ms cubic-bezier(0.4,0,0.2,1)" }}>
    <path d="M5.04 3.08 L9.24 7 L5.04 10.92" fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const FolderIcon = ({ open, color = "var(--accent)" }: { open: boolean; color?: string }) => <Ico icon={open ? Ic.folderOpen : Ic.folder} tint={color} size={18} />;
