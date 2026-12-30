import { type ReactNode, useState } from "react";
import { createPortal } from "react-dom";
import { cssVars, cx } from "@/shared/lib/css";
import "@/shared/theme/views.css";
import styles from "./Tooltip.module.css";

/** Hover bubble below the wrapped control, as the Material tooltip drew it. */
export function Tooltip({ message, children, className }: { message: string; children: ReactNode; className?: string }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  return (
    <div
      className={cx(styles.anchor, className)}
      onMouseEnter={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const below = r.top + r.height / 2 + 24;
        setAt({ x: r.left + r.width / 2, y: below + 24 > window.innerHeight ? r.top + r.height / 2 - 48 : below });
      }}
      onMouseLeave={() => setAt(null)}
      onPointerDownCapture={() => setAt(null)}
    >
      {children}
      {at &&
        createPortal(
          <div
            role="tooltip"
            ref={(el) => {
              if (!el) return;
              // Keep the bubble inside the window.
              const half = el.offsetWidth / 2;
              el.style.left = `${Math.max(10, Math.min(window.innerWidth - 10 - half * 2, at.x - half))}px`;
            }}
            className={styles.bubble}
            style={cssVars({ "--x": `${at.x}px`, "--y": `${at.y}px` })}
          >
            {message}
          </div>,
          document.body,
        )}
    </div>
  );
}
