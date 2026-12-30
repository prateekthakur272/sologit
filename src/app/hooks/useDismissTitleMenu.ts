import type { PointerEvent } from "react";
import type { AppState, Rect } from "@/state/appState";

/** Closes an open title-bar menu on a press outside it. */
export function useDismissTitleMenu(state: AppState) {
  return (e: PointerEvent) => {
    const menu = state.titleMenu;
    if (menu.open === null) return;
    const inside = (r: Rect) => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!(menu.panel && inside(menu.panel)) && !Object.values(menu.anchors).some(inside)) menu.close();
  };
}
