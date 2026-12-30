/**
 * The app's own top bar replaces the operating system's title bar. macOS keeps its native traffic
 * lights floating over it; Windows / Linux draw nothing, so the app supplies its own caption buttons.
 */
import { getCurrentWindow } from "@tauri-apps/api/window";
import type { CSSProperties, ReactNode } from "react";
import { Clickable } from "@/shared/components/modifiers";
import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import { cx } from "@/shared/lib/css";
import styles from "./WindowChrome.module.css";

export interface WindowChrome {
  leftInset: number;
  controls: boolean;
  inlineMenus: boolean;
  maximized: boolean;
  onQuit: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
}

export const minimizeWindow = () =>
  void getCurrentWindow()
    .minimize()
    .catch(() => {});

export const toggleMaximizeWindow = () =>
  void getCurrentWindow()
    .toggleMaximize()
    .catch(() => {});

export function desktopChrome({ isMac, maximized, onClose }: { isMac: boolean; maximized: boolean; onClose: () => void }): WindowChrome {
  return {
    leftInset: isMac ? 72 : 0,
    controls: !isMac,
    inlineMenus: !isMac,
    maximized,
    onQuit: isMac ? () => {} : onClose,
    onMinimize: isMac ? () => {} : minimizeWindow,
    onToggleMaximize: toggleMaximizeWindow,
  };
}

/** Dragging the bar moves the window; double-clicking empty space maximizes / restores it. */
export function TitleBarDrag({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div
      className={cx("shrink0", className)}
      style={style}
      onMouseDown={(e) => {
        if (e.button !== 0) return;
        const x = e.clientX;
        const y = e.clientY;
        const move = (ev: MouseEvent) => {
          if (Math.hypot(ev.clientX - x, ev.clientY - y) < 3) return;
          done();
          void getCurrentWindow()
            .startDragging()
            .catch(() => {});
        };
        const done = () => {
          window.removeEventListener("mousemove", move);
          window.removeEventListener("mouseup", done);
        };
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup", done);
      }}
      onDoubleClick={(e) => {
        if (!(e.target as Element).closest(".clk, [role=button]")) toggleMaximizeWindow();
      }}
    >
      {children}
    </div>
  );
}

function CaptionButton({ icon, danger, onClick }: { icon: IconData; danger?: boolean; onClick: () => void }) {
  return (
    <Clickable onClick={onClick} className={styles.captionSlot}>
      <div className={cx("row", styles.caption, danger && styles.danger)}>
        <Ico icon={icon} tint="var(--text)" size={15} />
      </div>
    </Clickable>
  );
}

export const WindowControls = ({ chrome }: { chrome: WindowChrome }) => (
  <div className={cx("row shrink0", styles.controls)}>
    <CaptionButton icon={Ic.windowMinimize} onClick={chrome.onMinimize} />
    <CaptionButton icon={chrome.maximized ? Ic.windowRestore : Ic.windowMaximize} onClick={chrome.onToggleMaximize} />
    <CaptionButton icon={Ic.close} danger onClick={chrome.onQuit} />
  </div>
);

/** Which edges the window can be resized from, and the class that places each handle. */
const EDGES = [
  ["North", styles.north],
  ["South", styles.south],
  ["West", styles.west],
  ["East", styles.east],
  ["NorthWest", styles.northWest],
  ["NorthEast", styles.northEast],
  ["SouthWest", styles.southWest],
  ["SouthEast", styles.southEast],
] as const;

/** Invisible grab handles around an undecorated window so it can still be resized on Windows / Linux. */
export function ResizeEdges() {
  return (
    <>
      {EDGES.map(([direction, place]) => (
        <div
          key={direction}
          className={cx(styles.edge, place)}
          onMouseDown={(e) => {
            e.preventDefault();
            void getCurrentWindow()
              .startResizeDragging(direction)
              .catch(() => {});
          }}
        />
      ))}
    </>
  );
}
