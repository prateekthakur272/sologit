import type { PointerEvent } from "react";
import type { Rect } from "@/shared/lib/model";
import { titleMenuAnchors, useUiStore } from "@/state/uiStore";

/** Closes an open title-bar menu on a press outside it. */
export function useDismissTitleMenu() {
  return (e: PointerEvent) => {
    const { titleMenuOpen, titleMenuPanel, closeTitleMenu } = useUiStore.getState();
    if (titleMenuOpen === null) return;
    const inside = (r: Rect) => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!(titleMenuPanel && inside(titleMenuPanel)) && !Object.values(titleMenuAnchors).some(inside)) closeTitleMenu();
  };
}
