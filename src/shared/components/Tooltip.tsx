import { type CSSProperties, type ReactNode, useState } from "react";
import { createPortal } from "react-dom";
import { ts } from "@/shared/theme/theme";
import "@/shared/theme/views.css";

/** Hover bubble below the wrapped control, as the Material tooltip drew it. */
export function Tooltip({ message, children, className, style }: { message: string; children: ReactNode; className?: string; style?: CSSProperties }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  return (
    <div
      className={className}
      style={{ display: "flex", flexDirection: "column", minWidth: 0, ...style }}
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
            style={{ position: "fixed", left: at.x, top: at.y, zIndex: 60, minHeight: 24, padding: "4px 8px", borderRadius: 4, background: "var(--tooltip-bg)", color: "var(--tooltip-fg)", fontSize: ts(12), lineHeight: 1.33, whiteSpace: "nowrap", pointerEvents: "none" }}
          >
            {message}
          </div>,
          document.body,
        )}
    </div>
  );
}
