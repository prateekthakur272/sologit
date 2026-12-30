import { getCurrentWindow } from "@tauri-apps/api/window";
import { useCallback, useEffect, useState } from "react";
import { AppStore } from "@/shared/lib/storage";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

/** Shows the window once it has content, tracks maximizing, and saves before closing. */
export function useWindowLifecycle(state: AppState, repo: RepoController) {
  const [maximized, setMaximized] = useState(false);

  const quit = useCallback(async () => {
    state.persist();
    repo.dispose();
    await AppStore.flush();
    await getCurrentWindow().destroy();
  }, [state, repo]);

  useEffect(() => {
    const win = getCurrentWindow();
    const unlisten = [
      win.onCloseRequested((e) => {
        e.preventDefault();
        void quit();
      }),
      win.onResized(() => void win.isMaximized().then(setMaximized)),
    ];
    // Shown only now that the first frame exists, so there is no blank flash.
    requestAnimationFrame(
      () =>
        void win
          .show()
          .then(() => win.setFocus())
          .catch(() => {}),
    );
    return () => unlisten.forEach((u) => void u.then((f) => f()));
  }, [quit]);

  return { maximized, quit };
}
