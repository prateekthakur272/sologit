import { forwardRef, type HTMLAttributes, type ReactNode, useState } from "react";
import { cssVars, cx } from "@/shared/lib/css";
import styles from "./modifiers.module.css";

/** Expanding circle from the pointer, faded out on release. */
function ripple(e: React.PointerEvent<HTMLElement>) {
  if (e.button !== 0) return;
  const host = e.currentTarget;
  const ink = host.querySelector(":scope > .ink");
  if (!ink) return;
  const r = host.getBoundingClientRect();
  const x = e.clientX - r.left;
  const y = e.clientY - r.top;
  const far = Math.max(Math.hypot(x, y), Math.hypot(r.width - x, y), Math.hypot(x, r.height - y), Math.hypot(r.width - x, r.height - y));
  const dot = document.createElement("span");
  dot.className = "ripple";
  Object.assign(dot.style, { left: `${x - far}px`, top: `${y - far}px`, width: `${far * 2}px`, height: `${far * 2}px` });
  ink.appendChild(dot);
  requestAnimationFrame(() => requestAnimationFrame(() => (dot.style.transform = "scale(1)")));
  const release = () => {
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", release);
    dot.style.opacity = "0";
    setTimeout(() => dot.remove(), 260);
  };
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
}

export interface ClickableProps extends Omit<HTMLAttributes<HTMLDivElement>, "onClick" | "style"> {
  onClick?: ((e: React.MouseEvent<HTMLDivElement>) => void) | null;
  enabled?: boolean;
  /** Pointer cursor; off by default. */
  pointer?: boolean;
  radius?: number;
  children?: ReactNode;
}

/** Clickable with a hover wash and press ripple drawn over its content. */
export const Clickable = forwardRef<HTMLDivElement, ClickableProps>(function Clickable(
  { onClick, enabled = true, pointer, radius, children, className, onPointerDown, ...rest },
  ref,
) {
  const on = enabled && !!onClick;
  return (
    <div
      ref={ref}
      {...rest}
      className={cx(on && "clk", styles.clickable, on && pointer && styles.pointer, className)}
      style={radius === undefined ? undefined : cssVars({ "--radius": `${radius}px` })}
      onClick={
        on
          ? (e) => {
              // The innermost clickable wins, as it did with gesture arbitration.
              e.stopPropagation();
              onClick!(e);
            }
          : rest.onClickCapture
      }
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (on) {
          e.stopPropagation();
          ripple(e);
        }
      }}
    >
      {children}
      {on && <span className="ink" />}
    </div>
  );
});

export function useHover() {
  const [hovered, setHovered] = useState(false);
  return [hovered, { onMouseEnter: () => setHovered(true), onMouseLeave: () => setHovered(false) }] as const;
}
