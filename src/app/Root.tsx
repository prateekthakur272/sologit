import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createNativeMenuSync } from "@/features/menu/nativeMenu";
import { desktopChrome, minimizeWindow, ResizeEdges } from "@/features/titlebar/WindowChrome";
import { AppMetadata } from "@/shared/lib/config";
import { isDarkTheme } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import { AppStore } from "@/shared/lib/storage";
import { useListen } from "@/shared/lib/store";
import { hasUpdate, shouldShowDialog, UpdateChecker } from "@/shared/lib/update";
import { AppState } from "@/state/appState";
import { RepoController } from "@/state/repoController";
import { SoloGitApp } from "./SoloGitApp";
import { handleKey } from "./shortcuts";
import "./styles.css";

const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

const subscribeSystem = (f: () => void) => {
  systemDark.addEventListener("change", f);
  return () => systemDark.removeEventListener("change", f);
};

export function Root({ state, repo }: { state: AppState; repo: RepoController }) {
  useListen(state);
  const osDark = useSyncExternalStore(subscribeSystem, () => systemDark.matches);
  const [maximized, setMaximized] = useState(false);
  const [quit] = useState(() => async () => {
    state.persist();
    repo.dispose();
    await AppStore.flush();
    await getCurrentWindow().destroy();
  });

  const dark = isDarkTheme(state.settings.theme, osDark);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.documentElement.style.setProperty("--ts", String(state.settings.fontSize / 13));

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
    requestAnimationFrame(() => void win.show().then(() => win.setFocus()).catch(() => {}));

    void (async () => {
      await repo.init();
      if (AppStore.flagString("onboardingDone") !== "true" && !state.modal) state.modal = { kind: "onboarding" };
      else if (repo.missingGit && !state.modal) state.modal = { kind: "installGit" };
      const result = await UpdateChecker.check(AppMetadata.version);
      if (hasUpdate(result)) {
        state.availableUpdate = result.version;
        if (shouldShowDialog(result) && !state.modal) state.modal = { kind: "updateAvailable", version: result.version! };
      }
    })();
    return () => unlisten.forEach((u) => void u.then((f) => f()));
  }, [state, repo, quit]);

  useEffect(() => {
    if (!Platform.isMac) return;
    const sync = createNativeMenuSync(state, repo, () => void quit(), minimizeWindow);
    sync();
    const a = state.subscribe(sync);
    const b = repo.subscribe(sync);
    return () => (a(), b());
  }, [state, repo, quit]);

  const chrome = desktopChrome({ isMac: Platform.isMac, maximized, onClose: () => void quit() });
  return (
    <>
      <SoloGitApp state={state} repo={repo} chrome={chrome} />
      {!Platform.isMac && !maximized && <ResizeEdges />}
    </>
  );
}
