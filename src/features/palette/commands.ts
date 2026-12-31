/** Everything the command palette can run, for the current state. */
import { promptNewBranch, promptRebase, promptRenameBranch } from "@/features/actions/branches";
import { confirmDiscardAll, undoLastCommit } from "@/features/actions/changes";
import { openBranchOnGitHub, openRepoOnGitHub } from "@/features/actions/github";
import { confirmCleanUntracked, optimizeRepository, promptPurgePath } from "@/features/actions/maintenance";
import { applyProfile } from "@/features/actions/profiles";
import { confirmForcePush, pruneRemoteBranches, pushWithPublishPrompt } from "@/features/actions/remote";
import { hasRepo, reportError } from "@/features/actions/report";
import { initRepository, openRepository, promptCloneRepository } from "@/features/actions/repository";
import { promptStashChanges } from "@/features/actions/stashes";
import { promptCreateTag, promptDeleteTag, promptPushTag } from "@/features/actions/tags";
import { checkForUpdates } from "@/features/actions/updates";
import { promptAddWorktree } from "@/features/actions/worktrees";
import { AppMetadata } from "@/shared/lib/config";
import { THEME_MODES } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import { selectProfileForRepo, useAppStore } from "@/state/appStore";
import { useGitHubStore } from "@/state/githubStore";
import { type CenterTab, useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";

export interface Command {
  title: string;
  sub: string;
  badge: string;
  badgeColor: string;
  group: string;
  run: () => void;
}

export function buildCommands(): Command[] {
  const app = useAppStore.getState();
  const ui = useUiStore.getState();
  const repo = useRepoStore.getState();
  const go = (f: () => void) => () => {
    ui.closeModal();
    f();
  };
  const loaded = hasRepo();
  const snap = repo.snapshot;
  const all: Command[] = [];
  const act = (title: string, f: () => void, o: { sub?: string; group?: string; badge?: string; badgeColor?: string } = {}) =>
    all.push({
      title,
      sub: o.sub ?? "",
      group: o.group ?? "Commands",
      badge: o.badge ?? "›",
      badgeColor: o.badgeColor ?? "var(--muted)",
      run: go(f),
    });

  for (const r of app.repositories) {
    const prof = selectProfileForRepo(app, r.path);
    all.push({
      title: r.name,
      sub: prof ? `${prof.label} · ${r.path}` : r.path,
      badge: "REPO",
      badgeColor: "var(--accent)",
      group: "Repositories",
      run: go(() => useAppStore.getState().selectRepository(r.path)),
    });
  }
  if (loaded && snap) {
    for (const b of snap.branches.filter((b) => !b.isRemote)) {
      all.push({
        title: b.name,
        sub: b.isCurrent ? "current branch" : "switch branch",
        badge: b.isCurrent ? "HEAD" : "BR",
        badgeColor: b.isCurrent ? "var(--accent)" : "var(--ok)",
        group: "Branches",
        run: go(() => !b.isCurrent && void useRepoStore.getState().switchBranch(b.name)),
      });
    }
  }

  if (loaded) {
    const ghState = useGitHubStore.getState();
    if (ghState.activeRemote) {
      const ghCmd = (title: string, f: () => void, sub = "") =>
        act(title, f, { sub, group: "GitHub", badge: "GH", badgeColor: "var(--accent)" });
      ghCmd("Open Repository on GitHub", () => openRepoOnGitHub(), ghState.activeRemote.owner + "/" + ghState.activeRemote.repo);
      if (snap?.info.headName && !snap.info.isDetached) {
        const branch = snap.info.headName;
        ghCmd("Open Current Branch on GitHub", () => openBranchOnGitHub(branch), branch);
      }
      if (ghState.activeAccountId) {
        ghCmd("View Pull Requests", () => useRepoStore.getState().setCenterTab("PRs"));
        ghCmd("View Workflows / Actions", () => useRepoStore.getState().setCenterTab("Workflows"));
        ghCmd("Create Pull Request…", () => useUiStore.getState().setModal({ kind: "createPr" }));
      }
    }
    const git = (title: string, f: () => void, o: { sub?: string; group?: string; badge?: string; badgeColor?: string } = {}) =>
      act(title, f, { group: "Git", badge: "GIT", ...o });
    const fix = (title: string, f: () => void, badgeColor: string) => git(title, f, { badge: "FIX", badgeColor });
    const maint = (title: string, f: () => void, badgeColor?: string) =>
      act(title, f, { group: "Maintenance", badge: "MAINT", badgeColor });
    git("Refresh Repository", () => void useRepoStore.getState().refresh(), { sub: "⌘R", badgeColor: "var(--accent)" });
    git("Fetch All Remotes", () => void useRepoStore.getState().fetch(), { sub: "⇧⌘F" });
    git("Pull (Fast-Forward)", () => void useRepoStore.getState().pull(), { sub: "⇧⌘L" });
    git("Push", () => void pushWithPublishPrompt(), { sub: "⇧⌘P" });
    git("Stage All Changes", () => void useRepoStore.getState().stageAll());
    git("Unstage All Changes", () => void useRepoStore.getState().unstageAll());
    git("Discard All Changes…", () => confirmDiscardAll(), { badgeColor: "var(--err)" });
    git("Undo Last Commit", () => void undoLastCommit(), { sub: "reset --soft HEAD~1" });
    git("New Branch…", () => promptNewBranch(), { sub: "⇧⌘N" });
    git("Stash Changes…", () => promptStashChanges());
    if (repo.stashes.length) {
      git(
        "Pop Latest Stash",
        () => {
          const latest = useRepoStore.getState().stashes[0];
          if (latest) void useRepoStore.getState().popStash(latest.reference);
        },
        { sub: repo.stashes[0].message },
      );
    }
    if (repo.conflictedFiles.length) {
      fix("Auto-Resolve Conflicts (Smart)", () => void useRepoStore.getState().autoResolveAll("smart"), "var(--warn)");
      fix("Abort Merge", () => void useRepoStore.getState().abortMerge(), "var(--err)");
      fix("Continue Rebase", () => void useRepoStore.getState().continueRebase(), "var(--warn)");
      fix("Skip Rebase Commit", () => void useRepoStore.getState().skipRebase(), "var(--warn)");
      fix("Abort Rebase", () => void useRepoStore.getState().abortRebase(), "var(--err)");
      fix("Abort Cherry-pick", () => void useRepoStore.getState().abortCherryPick(), "var(--err)");
      fix("Abort Revert", () => void useRepoStore.getState().abortRevert(), "var(--err)");
    }
    git("Rename Current Branch…", () => promptRenameBranch());
    git("Rebase Current Branch…", () => promptRebase());
    git("Create Tag…", () => promptCreateTag(), { badge: "TAG" });
    git("Delete Tag…", () => promptDeleteTag(), { badge: "TAG" });
    git("Push Tag…", () => promptPushTag(), { badge: "TAG" });
    git("Force Push (with lease)…", () => confirmForcePush(), { badge: "PUSH", badgeColor: "var(--warn)" });
    maint("Purge Path from History…", () => promptPurgePath(), "var(--err)");
    maint("Find Large Files in History…", () => useUiStore.getState().setModal({ kind: "largeFiles" }));
    maint("Optimize Repository (GC)", () => void optimizeRepository());
    maint("Clean Untracked Files…", () => void confirmCleanUntracked(), "var(--warn)");
    maint("Prune Stale Remote Branches", () => void pruneRemoteBranches());
    git("Add Worktree…", () => promptAddWorktree());
    git(Platform.isMac ? "Reveal Repository in Finder" : "Show Repository in File Manager", () => {
      const p = useRepoStore.getState().activePath;
      if (p) void Platform.reveal(p);
    });

    for (const prof of app.profiles) {
      act(
        `Use Profile: ${prof.label}`,
        async () => {
          if (await applyProfile(prof)) useUiStore.getState().showToast(`Switched to ${prof.label}`);
          else reportError();
        },
        { sub: `${prof.name} <${prof.email}>`, group: "Profiles", badge: "ID", badgeColor: "var(--accent)" },
      );
    }

    const view = (title: string, tab: CenterTab, sub: string) =>
      act(title, () => useRepoStore.getState().setCenterTab(tab), { sub, group: "View" });
    view("View: Changes", "Changes", "⌘1");
    view("View: History (Commits)", "History", "⌘2");
    view("View: Stashes", "Stashes", "⌘3");
    view("View: Conflicts", "Conflicts", "⌘4");
    view("View: History (Time Travel / Reflog)", "Reflog", "⌘5");
  }
  const v = (title: string, f: () => void, sub = "") => act(title, f, { sub, group: "View" });
  const s = app.settings;
  v("Toggle Sidebar", () => useAppStore.getState().toggleSidebar(), "⌘B");
  v("Toggle Tree / List View in Changes", () =>
    useAppStore.getState().updateSettings({ changesTreeMode: !useAppStore.getState().settings.changesTreeMode }),
  );
  v("Toggle Diff Layout", () => useAppStore.getState().toggleDiffLayout());
  v("Toggle Line Numbers in Diff", () =>
    useAppStore.getState().updateSettings({ showLineNumbers: !useAppStore.getState().settings.showLineNumbers }),
  );
  for (const m of THEME_MODES.filter((m) => m.id !== s.theme))
    v(`Theme: ${m.label}`, () => useAppStore.getState().updateSettings({ theme: m.id }));
  v("Zoom In", () => useAppStore.getState().zoom(1), "⌘+");
  v("Zoom Out", () => useAppStore.getState().zoom(-1), "⌘−");
  v("Reset Zoom", () => useAppStore.getState().zoom(0), "⌘0");

  act("Open Repository…", () => void openRepository(), { sub: "⌘O" });
  act("Init Repository…", () => void initRepository());
  act("Clone Repository…", () => promptCloneRepository());
  act("Preferences…", () => useUiStore.getState().openPreferences(), { sub: "⌘," });
  act("Welcome Guide…", () => useUiStore.getState().setModal({ kind: "onboarding" }));
  act("Developer Info…", () => useUiStore.getState().setModal({ kind: "developer" }));
  act("Show Data Folder", () => void Platform.reveal(AppMetadata.host.dataDir));
  act("About SoloGit", () => useUiStore.getState().setModal({ kind: "about" }));
  act("Check for Updates…", () => void checkForUpdates());
  return all;
}
