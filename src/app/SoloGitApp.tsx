/** The main desktop shell. */
import { useEffect, useRef, useState } from "react";
import { Welcome } from "@/features/repository/Welcome";
import { StatusBar } from "@/features/statusbar/StatusBar";
import { TitleBar } from "@/features/titlebar/TitleBar";
import type { WindowChrome } from "@/features/titlebar/WindowChrome";
import { ToastBanner } from "@/features/toast/ToastBanner";
import { TopBar } from "@/features/toolbar/TopBar";
import { WorktreeTabs } from "@/features/worktrees/WorktreeTabs";
import { Btn, IconBtn } from "@/shared/components/buttons";
import { LayerHost, MenuOverlay, MenuOverlayHost } from "@/shared/components/popup";
import { T } from "@/shared/components/text";
import { Platform } from "@/shared/lib/platform";
import { useListen } from "@/shared/lib/store";
import { Ic, Ico } from "@/shared/theme/icons";
import { alpha } from "@/shared/theme/theme";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import { Modals } from "./Modals";
import { Workspace } from "./Workspace";

export function SoloGitApp({ state, repo, chrome }: { state: AppState; repo: RepoController; chrome: WindowChrome }) {
  useListen(state);
  useListen(repo);
  const [menuOverlay] = useState(() => new MenuOverlay());

  // Open whichever repository is selected.
  const synced = useRef<string | null>(null);
  const target = state.activeRepoPath;
  useEffect(() => {
    if (synced.current === target) return;
    synced.current = target;
    if (target !== null) void repo.openRepository(target);
    else repo.clearRepository();
  }, [target, repo]);

  const snap = repo.snapshot;
  return (
    <div
      className="col fill"
      style={{ position: "relative", background: "var(--bg)" }}
      onPointerDownCapture={(e) => {
        const tm = state.titleMenu;
        if (tm.open === null) return;
        const inside = (r: { left: number; right: number; top: number; bottom: number }) =>
          e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (!(tm.panel && inside(tm.panel)) && !Object.values(tm.anchors).some(inside)) tm.close();
      }}
    >
      <TitleBar state={state} repo={repo} chrome={chrome} overlay={menuOverlay} />
      <TopBar state={state} repo={repo} />
      {snap && (
        <WorktreeTabs
          worktrees={snap.worktrees}
          activePath={snap.info.workdir}
          onSelectWorktree={(path: string) => state.addRepository(path)}
          onAddWorktree={() => {
            state.modal = {
              kind: "prompt", title: "Add Worktree", initial: "", label: "Existing branch name", confirm: "Choose Folder…",
              onOk: async (branch) => {
                const dir = await Platform.pickDirectory("Choose Worktree Folder");
                if (dir !== null && (await repo.createWorktree(dir, branch))) state.showToast(`Added worktree for ${branch}`);
              },
            };
          }}
          onRemoveWorktree={(path: string) => {
            state.modal = {
              kind: "confirm", title: "Remove Worktree", message: `Remove linked worktree at "${path}"?`, confirm: "Remove",
              onOk: () => void repo.removeWorktree(path).then((ok) => ok && state.showToast("Removed worktree")),
            };
          }}
        />
      )}
      {repo.missingGit && (
        <div className="row shrink0" style={{ gap: 8, padding: "6px 12px", background: alpha("var(--warn)", 0.16) }}>
          <Ico icon={Ic.warning} tint="var(--warn)" size={15} />
          <div className="grow">
            <T text="Git executable was not found on PATH. Install Git to enable mutations and status." color="var(--warn)" size={12} />
          </div>
          <Btn label="Install Git…" onClick={() => (state.modal = { kind: "installGit" })} />
        </div>
      )}
      {repo.error !== null && (
        <div className="row shrink0" style={{ gap: 8, padding: "6px 12px", background: alpha("var(--err)", 0.14) }}>
          <Ico icon={Ic.error} tint="var(--err)" size={15} />
          <div className="grow">
            <T text={repo.error} color="var(--err)" size={12} maxLines={2} />
          </div>
          <IconBtn
            icon={Ic.close}
            size={14}
            onClick={() => {
              repo.error = null;
              repo.notify();
              void repo.refresh();
            }}
          />
        </div>
      )}
      <div className="grow" style={{ position: "relative", overflow: "hidden" }}>
        {state.activeRepoPath === null ? <Welcome state={state} repo={repo} /> : <Workspace state={state} repo={repo} />}
      </div>
      <StatusBar state={state} repo={repo} />

      <Modals state={state} repo={repo} />
      <MenuOverlayHost overlay={menuOverlay} />
      <LayerHost />
      {state.toast !== null && <ToastBanner key={state.toast} message={state.toast} actions={state.toastActions} onDismiss={() => state.showToast(null)} />}
    </div>
  );
}


