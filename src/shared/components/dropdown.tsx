import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Platform } from "@/shared/lib/platform";
import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import { IconBtn } from "./buttons";
import { Field } from "./field";
import { T } from "./text";
import { cssVars, cx } from "@/shared/lib/css";
import styles from "./dropdown.module.css";

/** One line, cut off with an ellipsis. */
export const clip = styles.clip;

/** The scrolling body of a side pane. */
export const list = styles.list;

const stop = (e: React.SyntheticEvent) => e.stopPropagation();

/**
 * Full-height slide-over pane docked to the left edge (offset by `leftOffset` to sit beside another
 * pane). Only the scrim and the close button dismiss it.
 */
export function SidePane({
  open,
  title,
  onClose,
  width = 360,
  leftOffset = 0,
  children,
}: {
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
    const timing: KeyframeAnimationOptions = open ? { duration: 180, fill: "both" } : { duration: 140, fill: "both", direction: "reverse" };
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
      className={cx(styles.layer, !open && styles.closing)}
      onMouseDown={stop}
      onPointerDown={stop}
      onClick={stop}
      onDoubleClick={stop}
      onContextMenu={(e) => {
        e.stopPropagation();
        if (!(e.target instanceof HTMLInputElement)) e.preventDefault();
      }}
    >
      <div ref={scrim} onClick={onClose} className={styles.scrim} />
      <div
        ref={pane}
        role="dialog"
        aria-label={title}
        className={cx("col", styles.pane, leftOffset > 0 && styles.offset)}
        style={cssVars({ "--left": `${leftOffset}px`, "--width": `${width}px` })}
      >
        {Platform.isMac && <div className={cx("shrink0", styles.trafficLights)} />}
        <div className={cx("row shrink0", styles.header)}>
          <span className={cx("grow", clip, styles.title)}>{title}</span>
          <IconBtn icon={Ic.close} size={15} onClick={onClose} />
        </div>
        <div className="col grow">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/** The 48px two-line button of the top bar. */
export function DropButton({
  icon,
  iconTint,
  top,
  name,
  onClick,
}: {
  icon: IconData;
  iconTint: string;
  top: ReactNode;
  name: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={cx("row", styles.dropButton)}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onMouseDown={stop}
      onDoubleClick={stop}
    >
      <Ico icon={icon} size={16} tint={iconTint} />
      <div className={styles.iconGap} />
      <div className={cx("col grow", styles.lines)}>
        {top}
        <span className={cx(clip, styles.name)}>{name}</span>
      </div>
      <div className={styles.arrowGap} />
      <Ico icon={Ic.dropDown} size={16} />
    </button>
  );
}

export const Caption = ({ text, color }: { text: string; color?: string }) => (
  <span className={cx(clip, styles.caption)} style={color ? cssVars({ "--color": color }) : undefined}>
    {text}
  </span>
);

export const GroupLabel = ({ text }: { text: string }) => (
  <div className={styles.groupLabel}>
    <T text={text} size={9.5} weight={700} color="var(--muted)" />
  </div>
);

export const Empty = ({ text }: { text: string }) => (
  <div className={styles.empty}>
    <T text={text} size={12} color="var(--muted)" />
  </div>
);

/** A filter field that takes focus when its pane opens. */
export function FilterField({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return <Field value={value} onChange={onChange} placeholder={placeholder} inputRef={ref} />;
}
