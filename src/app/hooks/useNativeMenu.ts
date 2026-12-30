import { useEffect } from "react";
import { createNativeMenuSync } from "@/features/menu/nativeMenu";
import { minimizeWindow } from "@/features/titlebar/WindowChrome";
import { Platform } from "@/shared/lib/platform";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

/** Keeps the macOS menu bar in step with the app. */
export function useNativeMenu(state: AppState, repo: RepoController, quit: () => Promise<void>) {
  useEffect(() => {
    if (!Platform.isMac) return;
    const sync = createNativeMenuSync(state, repo, () => void quit(), minimizeWindow);
    sync();
    const unsubscribeState = state.subscribe(sync);
    const unsubscribeRepo = repo.subscribe(sync);
    return () => {
      unsubscribeState();
      unsubscribeRepo();
    };
  }, [state, repo, quit]);
}
