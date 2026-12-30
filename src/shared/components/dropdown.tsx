import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Platform } from "@/shared/lib/platform";
import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import { ts } from "@/shared/theme/theme";
import { IconBtn } from "./buttons";
import { Field } from "./field";
import { useHover } from "./modifiers";
import { T } from "./text";

export const clip = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } as const;

export const line = <div className="shrink0" style={{ height: 1, background: "var(--border)" }} />;

const stop = (e: React.SyntheticEvent) => e.stopPropagation();

/**
 * Full-height slide-over pane docked to the left edge (offset by `leftOffset` to sit beside another
 * pane). Only the scrim and the close button dismiss it.
 */
export function SidePane({ open, title, onClose, width = 360, leftOffset = 0, children }: {
  open: boolean;
  title: string;
  onClose: () => void;
  width?: number;
  leftOffset?: number;
  children: ReactNode;
}) {
  const [mounted, setMounted] = useState(open);
  const scrim = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  if (open && !mounted) setMounted(true);

  useEffect(() => {
    if (!mounted) return;
    const timing: KeyframeAnimationOptions = open
      ? { duration: 180, fill: "both" }
      : { duration: 140, fill: "both", direction: "reverse" };
    scrim.current?.animate([{ opacity: 0 }, { opacity: 1 }], { ...timing, easing: "ease-out" });
    const slide = pane.current?.animate([{ transform: "translateX(-100%)" }, { transform: "translateX(0)" }], {
      ...timing,
      easing: "cubic-bezier(0.215, 0.61, 0.355, 1)",
    });
    if (!open && slide) slide.onfinish = () => setMounted(false);
  }, [open, mounted]);

  if (!mounted) return null;
  return createPortal(
    // Events must not reach the title bar this pane is declared under (window drag, zoom).
    <div
      style={{ position: "fixed", inset: 0, zIndex: 25, overflow: "hidden", pointerEvents: open ? undefined : "none" }}
      onMouseDown={stop}
      onPointerDown={stop}
      onClick={stop}
      onDoubleClick={stop}
      onContextMenu={(e) => {
        e.stopPropagation();
        if (!(e.target instanceof HTMLInputElement)) e.preventDefault();
      }}
    >
      <div ref={scrim} onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgb(0 0 0 / 0.42)" }} />
      <div
        ref={pane}
        role="dialog"
        aria-label={title}
        className="col"
        style={{
          position: "absolute",
          left: leftOffset,
          top: 0,
          bottom: 0,
          width,
          background: "var(--panel)",
          borderLeft: leftOffset > 0 ? "1px solid var(--border)" : undefined,
          borderRight: "1px solid var(--border)",
          boxShadow: "4px 0 24px rgb(0 0 0 / 0.35)",
        }}
      >
        {Platform.isMac && <div className="shrink0" style={{ height: 28 }} />}
        <div className="row shrink0" style={{ height: 44, padding: "0 8px 0 14px", borderBottom: "1px solid var(--border)" }}>
          <span className="grow" style={{ ...clip, fontSize: ts(13.5), fontWeight: 700 }}>
            {title}
          </span>
          <IconBtn icon={Ic.close} size={15} onClick={onClose} />
        </div>
        <div className="col grow">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/** The 48px two-line button of the top bar. */
export function DropButton({ icon, iconTint, top, name, onClick }: {
  icon: IconData;
  iconTint: string;
  top: ReactNode;
  name: string;
  onClick: () => void;
}) {
  const [hov, bind] = useHover();
  return (
    <div
      {...bind}
      role="button"
      className="row"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onMouseDown={stop}
      onDoubleClick={stop}
      style={{ height: 48, minWidth: 0, flex: "0 1 260px", padding: "0 14px", cursor: "pointer", background: hov ? "var(--hover)" : "transparent" }}
    >
      <Ico icon={icon} size={16} tint={iconTint} />
      <div style={{ width: 10, flex: "none" }} />
      <div className="col grow" style={{ justifyContent: "center", alignItems: "flex-start" }}>
        {top}
        <span style={{ ...clip, maxWidth: "100%", fontSize: ts(12.5), fontWeight: 600, lineHeight: 1.25 }}>{name}</span>
      </div>
      <div style={{ width: 6, flex: "none" }} />
      <Ico icon={Ic.dropDown} size={16} />
    </div>
  );
}

export const Caption = ({ text, color = "var(--muted)" }: { text: string; color?: string }) => (
  <span style={{ ...clip, maxWidth: "100%", fontSize: ts(10.5), fontWeight: 400, lineHeight: 1.2, color }}>{text}</span>
);

export const GroupLabel = ({ text }: { text: string }) => (
  <div style={{ padding: "8px 12px 2px" }}>
    <T text={text} size={9.5} weight={700} color="var(--muted)" />
  </div>
);

export const Empty = ({ text }: { text: string }) => (
  <div style={{ padding: 14 }}>
    <T text={text} size={12} color="var(--muted)" />
  </div>
);

export const list: CSSProperties = { overflowY: "auto", overflowX: "hidden" };

/** A filter field that takes focus when its pane opens. */
export function FilterField({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return <Field value={value} onChange={onChange} placeholder={placeholder} inputRef={ref} />;
}
