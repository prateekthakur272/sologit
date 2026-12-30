import { getCurrentWindow } from "@tauri-apps/api/window";
import { useCallback, useEffect, useState } from "react";
import { AppStore } from "@/shared/lib/storage";
import { useAppStore } from "@/state/appStore";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";

/** Shows the window once it has content, tracks maximizing, and saves before closing. */
export function useWindowLifecycle() {
  const [maximized, setMaximized] = useState(false);

  const quit = useCallback(async () => {
    useAppStore.getState().persist();
    useAppStore.getState().dispose();
    useUiStore.getState().dispose();
    useRepoStore.getState().dispose();
    await AppStore.flush();
    await getCurrentWindow().destroy();
  }, []);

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
