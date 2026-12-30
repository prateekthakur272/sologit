/**
 * The app's own top bar replaces the operating system's title bar. macOS keeps its native traffic
 * lights floating over it; Windows / Linux draw nothing, so the app supplies its own caption buttons.
 */
import { getCurrentWindow } from "@tauri-apps/api/window";
import type { CSSProperties, ReactNode } from "react";
import { Clickable, useHover } from "@/shared/components/modifiers";
import { Ic, Ico, type IconData } from "@/shared/theme/icons";

export interface WindowChrome {
  leftInset: number;
  controls: boolean;
  inlineMenus: boolean;
  maximized: boolean;
  onQuit: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
}

export const minimizeWindow = () => void getCurrentWindow().minimize().catch(() => {});

export const toggleMaximizeWindow = () => void getCurrentWindow().toggleMaximize().catch(() => {});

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
export function TitleBarDrag({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div
      style={style}
      className="shrink0"
      onMouseDown={(e) => {
        if (e.button !== 0) return;
        const x = e.clientX;
        const y = e.clientY;
        const move = (ev: MouseEvent) => {
          if (Math.hypot(ev.clientX - x, ev.clientY - y) < 3) return;
          done();
          void getCurrentWindow().startDragging().catch(() => {});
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
  const [hov, bind] = useHover();
  return (
    <Clickable onClick={onClick} style={{ alignSelf: "stretch", display: "flex" }}>
      <div {...bind} className="row" style={{ width: 46, justifyContent: "center", background: hov ? (danger ? "#e81123" : "var(--hover)") : "transparent" }}>
        <Ico icon={icon} tint={hov && danger ? "#ffffff" : "var(--text)"} size={15} />
      </div>
    </Clickable>
  );
}

export const WindowControls = ({ chrome }: { chrome: WindowChrome }) => (
  <div className="row shrink0" style={{ alignSelf: "stretch" }}>
    <CaptionButton icon={Ic.windowMinimize} onClick={chrome.onMinimize} />
    <CaptionButton icon={chrome.maximized ? Ic.windowRestore : Ic.windowMaximize} onClick={chrome.onToggleMaximize} />
    <CaptionButton icon={Ic.close} danger onClick={chrome.onQuit} />
  </div>
);

type Direction = "North" | "South" | "East" | "West" | "NorthEast" | "NorthWest" | "SouthEast" | "SouthWest";

/** Invisible grab handles around an undecorated window so it can still be resized on Windows / Linux. */
export function ResizeEdges({ thickness: t = 5 }: { thickness?: number }) {
  const handle = (dir: Direction, cursor: string, style: CSSProperties) => (
    <div
      style={{ position: "fixed", zIndex: 90, cursor, ...style }}
      onMouseDown={(e) => {
        e.preventDefault();
        void getCurrentWindow().startResizeDragging(dir).catch(() => {});
      }}
    />
  );
  return (
    <>
      {handle("North", "ns-resize", { left: 0, right: 0, top: 0, height: t })}
      {handle("South", "ns-resize", { left: 0, right: 0, bottom: 0, height: t })}
      {handle("West", "ew-resize", { left: 0, top: 0, bottom: 0, width: t })}
      {handle("East", "ew-resize", { right: 0, top: 0, bottom: 0, width: t })}
      {handle("NorthWest", "nwse-resize", { left: 0, top: 0, width: t * 2, height: t * 2 })}
      {handle("NorthEast", "nesw-resize", { right: 0, top: 0, width: t * 2, height: t * 2 })}
      {handle("SouthWest", "nesw-resize", { left: 0, bottom: 0, width: t * 2, height: t * 2 })}
      {handle("SouthEast", "nwse-resize", { right: 0, bottom: 0, width: t * 2, height: t * 2 })}
    </>
  );
}
