import { desktopChrome, ResizeEdges } from "@/features/titlebar/WindowChrome";
import { Platform } from "@/shared/lib/platform";
import { useListen } from "@/shared/lib/store";
import type { AppState } from "@/state/appState";
import { AppProvider } from "@/state/context";
import type { RepoController } from "@/state/repoController";
import { useGlobalShortcuts } from "./hooks/useGlobalShortcuts";
import { useNativeMenu } from "./hooks/useNativeMenu";
import { useStartup } from "./hooks/useStartup";
import { useTheme } from "./hooks/useTheme";
import { useWindowLifecycle } from "./hooks/useWindowLifecycle";
import { SoloGitApp } from "./SoloGitApp";

/** Wires the app to the window, the OS and the keyboard. */
export function Root({ state, repo }: { state: AppState; repo: RepoController }) {
  useListen(state);
  useTheme(state);
  const { maximized, quit } = useWindowLifecycle(state, repo);
  useStartup(state, repo);
  useGlobalShortcuts(state, repo, quit);
  useNativeMenu(state, repo, quit);

  const chrome = desktopChrome({ isMac: Platform.isMac, maximized, onClose: () => void quit() });
  return (
    <AppProvider state={state} repo={repo}>
      <SoloGitApp chrome={chrome} />
      {!Platform.isMac && !maximized && <ResizeEdges />}
    </AppProvider>
  );
}
