import { useEffect } from "react";
import { Platform } from "@/shared/lib/platform";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import { handleKey } from "../shortcuts";

/** App-wide keyboard shortcuts, and suppression of the webview's own context menu. */
export function useGlobalShortcuts(state: AppState, repo: RepoController, quit: () => Promise<void>) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!Platform.isMac && e.ctrlKey && e.key.toLowerCase() === "q") void quit();
      else if (!handleKey(state, e, repo)) return;
      e.preventDefault();
      e.stopPropagation();
    };
    // The webview's own context menu only belongs in text inputs.
    const onContextMenu = (e: MouseEvent) => {
      if (!(e.target as Element).closest("input, textarea")) e.preventDefault();
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("contextmenu", onContextMenu);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("contextmenu", onContextMenu);
    };
  }, [state, repo, quit]);
}
