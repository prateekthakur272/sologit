import { useEffect } from "react";
import { createNativeMenuSync } from "@/features/menu/nativeMenu";
import { minimizeWindow } from "@/features/titlebar/WindowChrome";
import { Platform } from "@/shared/lib/platform";
import { useAppStore } from "@/state/appStore";
import { useRepoStore } from "@/state/repoStore";

/** Keeps the macOS menu bar in step with the app. */
export function useNativeMenu(quit: () => Promise<void>) {
  useEffect(() => {
    if (!Platform.isMac) return;
    const sync = createNativeMenuSync(() => void quit(), minimizeWindow);
    sync();
    const unsubApp = useAppStore.subscribe(sync);
    const unsubRepo = useRepoStore.subscribe(sync);
    return () => {
      unsubApp();
      unsubRepo();
    };
  }, [quit]);
}
