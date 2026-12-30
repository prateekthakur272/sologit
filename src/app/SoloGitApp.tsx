/** The main desktop shell. */
import { useState } from "react";
import { Welcome } from "@/features/repository/Welcome";
import { StatusBar } from "@/features/statusbar/StatusBar";
import { TitleBar } from "@/features/titlebar/TitleBar";
import type { WindowChrome } from "@/features/titlebar/WindowChrome";
import { TopBar } from "@/features/toolbar/TopBar";
import { WorktreeBar } from "@/features/worktrees/WorktreeBar";
import { LayerHost, MenuOverlay, MenuOverlayHost } from "@/shared/components/popup";
import { useAppState, useRepo } from "@/state/context";
import { AppBanners } from "./AppBanners";
import { useDismissTitleMenu } from "./hooks/useDismissTitleMenu";
import { useRepositorySync } from "./hooks/useRepositorySync";
import { Modals } from "./Modals";
import { Toast } from "./Toast";
import { Workspace } from "./Workspace";
import { cx } from "@/shared/lib/css";
import styles from "./SoloGitApp.module.css";

export function SoloGitApp({ chrome }: { chrome: WindowChrome }) {
  const state = useAppState();
  const repo = useRepo();
  const [menuOverlay] = useState(() => new MenuOverlay());
  useRepositorySync(state, repo);
  const dismissTitleMenu = useDismissTitleMenu(state);

  return (
    <div className={cx("col fill", styles.shell)} onPointerDownCapture={dismissTitleMenu}>
      <TitleBar chrome={chrome} overlay={menuOverlay} />
      <TopBar />
      <WorktreeBar />
      <AppBanners />
      <div className={cx("grow", styles.body)}>{state.activeRepoPath === null ? <Welcome /> : <Workspace />}</div>
      <StatusBar />

      <Modals />
      <MenuOverlayHost overlay={menuOverlay} />
      <LayerHost />
      <Toast />
    </div>
  );
}
