/** Everything the command palette can run, for the current state. */
import { confirmDiscardAll, undoLastCommit } from "@/features/actions/changes";
import { confirmCleanUntracked, optimizeRepository, promptPurgePath } from "@/features/actions/maintenance";
import { applyProfile } from "@/features/actions/profiles";
import { confirmForcePush, pruneRemoteBranches, pushWithPublishPrompt } from "@/features/actions/remote";
import { hasRepo, reportError } from "@/features/actions/report";
import { initRepository, openRepository, promptCloneRepository } from "@/features/actions/repository";
import { promptNewBranch, promptRebase, promptRenameBranch } from "@/features/actions/branches";
import { promptStashChanges } from "@/features/actions/stashes";
import { promptCreateTag, promptDeleteTag, promptPushTag } from "@/features/actions/tags";
import { checkForUpdates } from "@/features/actions/updates";
import { promptAddWorktree } from "@/features/actions/worktrees";
import { AppMetadata } from "@/shared/lib/config";
import { THEME_MODES } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

export interface Command {
  title: string;
  sub: string;
  badge: string;
  badgeColor: string;
  group: string;
  run: () => void;
}

export function buildCommands(state: AppState, repo: RepoController): Command[] {
  const go = (f: () => void) => () => {
    state.closeModal();
    f();
  };
  const loaded = hasRepo(repo);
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

  for (const r of state.repositories) {
    const prof = state.profileForRepo(r.path);
    all.push({
      title: r.name,
      sub: prof ? `${prof.label} · ${r.path}` : r.path,
      badge: "REPO",
      badgeColor: "var(--accent)",
      group: "Repositories",
      run: go(() => state.selectRepository(r.path)),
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
        run: go(() => !b.isCurrent && void repo.switchBranch(b.name)),
      });
    }
  }

  if (loaded) {
    const git = (title: string, f: () => void, o: { sub?: string; group?: string; badge?: string; badgeColor?: string } = {}) =>
      act(title, f, { group: "Git", badge: "GIT", ...o });
    const fix = (title: string, f: () => void, badgeColor: string) => git(title, f, { badge: "FIX", badgeColor });
    const maint = (title: string, f: () => void, badgeColor?: string) =>
      act(title, f, { group: "Maintenance", badge: "MAINT", badgeColor });
    git("Refresh Repository", () => void repo.refresh(), { sub: "⌘R", badgeColor: "var(--accent)" });
    git("Fetch All Remotes", () => void repo.fetch(), { sub: "⇧⌘F" });
    git("Pull (Fast-Forward)", () => void repo.pull(), { sub: "⇧⌘L" });
    git("Push", () => void pushWithPublishPrompt(state, repo), { sub: "⇧⌘P" });
    git("Stage All Changes", () => void repo.stageAll());
    git("Unstage All Changes", () => void repo.unstageAll());
    git("Discard All Changes…", () => confirmDiscardAll(state, repo), { badgeColor: "var(--err)" });
    git("Undo Last Commit", () => void undoLastCommit(state, repo), { sub: "reset --soft HEAD~1" });
    git("New Branch…", () => promptNewBranch(state, repo), { sub: "⇧⌘N" });
    git("Stash Changes…", () => promptStashChanges(state, repo));
    if (repo.stashes.length) git("Pop Latest Stash", () => void repo.popStash(repo.stashes[0].reference), { sub: repo.stashes[0].message });
    if (repo.conflictedFiles.length) {
      fix("Auto-Resolve Conflicts (Smart)", () => void repo.autoResolveAll("smart"), "var(--warn)");
      fix("Abort Merge", () => void repo.abortMerge(), "var(--err)");
      fix("Continue Rebase", () => void repo.continueRebase(), "var(--warn)");
      fix("Skip Rebase Commit", () => void repo.skipRebase(), "var(--warn)");
      fix("Abort Rebase", () => void repo.abortRebase(), "var(--err)");
      fix("Abort Cherry-pick", () => void repo.abortCherryPick(), "var(--err)");
      fix("Abort Revert", () => void repo.abortRevert(), "var(--err)");
    }
    git("Rename Current Branch…", () => promptRenameBranch(state, repo));
    git("Rebase Current Branch…", () => promptRebase(state, repo));
    git("Create Tag…", () => promptCreateTag(state, repo), { badge: "TAG" });
    git("Delete Tag…", () => promptDeleteTag(state, repo), { badge: "TAG" });
    git("Push Tag…", () => promptPushTag(state, repo), { badge: "TAG" });
    git("Force Push (with lease)…", () => confirmForcePush(state, repo), { badge: "PUSH", badgeColor: "var(--warn)" });
    maint("Purge Path from History…", () => promptPurgePath(state, repo), "var(--err)");
    maint("Find Large Files in History…", () => (state.modal = { kind: "largeFiles" }));
    maint("Optimize Repository (GC)", () => void optimizeRepository(state, repo));
    maint("Clean Untracked Files…", () => void confirmCleanUntracked(state, repo), "var(--warn)");
    maint("Prune Stale Remote Branches", () => void pruneRemoteBranches(state, repo));
    git("Add Worktree…", () => promptAddWorktree(state, repo));
    git(Platform.isMac ? "Reveal Repository in Finder" : "Show Repository in File Manager", () => void Platform.reveal(repo.activePath!));

    for (const prof of state.profiles) {
      act(
        `Use Profile: ${prof.label}`,
        async () => {
          if (await applyProfile(state, repo, prof)) state.showToast(`Switched to ${prof.label}`);
          else reportError(state, repo);
        },
        { sub: `${prof.name} <${prof.email}>`, group: "Profiles", badge: "ID", badgeColor: "var(--accent)" },
      );
    }

    const view = (title: string, tab: string, sub: string) => act(title, () => repo.setCenterTab(tab), { sub, group: "View" });
    view("View: Changes", "Changes", "⌘1");
    view("View: History (Commits)", "History", "⌘2");
    view("View: Stashes", "Stashes", "⌘3");
    view("View: Conflicts", "Conflicts", "⌘4");
    view("View: History (Time Travel / Reflog)", "Reflog", "⌘5");
  }
  const v = (title: string, f: () => void, sub = "") => act(title, f, { sub, group: "View" });
  const s = state.settings;
  v("Toggle Sidebar", () => state.toggleSidebar(), "⌘B");
  v("Toggle Tree / List View in Changes", () => state.updateSettings({ changesTreeMode: !s.changesTreeMode }));
  v("Toggle Diff Layout", () => state.toggleDiffLayout());
  v("Toggle Line Numbers in Diff", () => state.updateSettings({ showLineNumbers: !s.showLineNumbers }));
  for (const m of THEME_MODES.filter((m) => m.id !== s.theme)) v(`Theme: ${m.label}`, () => state.updateSettings({ theme: m.id }));
  v("Zoom In", () => state.zoom(1), "⌘+");
  v("Zoom Out", () => state.zoom(-1), "⌘−");
  v("Reset Zoom", () => state.zoom(0), "⌘0");

  act("Open Repository…", () => void openRepository(state), { sub: "⌘O" });
  act("Init Repository…", () => void initRepository(state, repo));
  act("Clone Repository…", () => promptCloneRepository(state, repo));
  act("Preferences…", () => state.openPreferences(), { sub: "⌘," });
  act("Welcome Guide…", () => (state.modal = { kind: "onboarding" }));
  act("Developer Info…", () => (state.modal = { kind: "developer" }));
  act("Show Data Folder", () => void Platform.reveal(AppMetadata.host.dataDir));
  act("About SoloGit", () => (state.modal = { kind: "about" }));
  act("Check for Updates…", () => void checkForUpdates(state));
  return all;
}
