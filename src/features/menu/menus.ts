import { confirmDiscardAll, undoLastCommit } from "@/features/actions/changes";
import { copyWithToast } from "@/features/actions/clipboard";
import { confirmCleanUntracked, optimizeRepository, promptPurgePath } from "@/features/actions/maintenance";
import { confirmForcePush, pruneRemoteBranches, pushWithPublishPrompt } from "@/features/actions/remote";
import { hasRepo } from "@/features/actions/report";
import { initRepository, openRepository, promptCloneRepository } from "@/features/actions/repository";
import { promptNewBranch, promptRebase, promptRenameBranch } from "@/features/actions/branches";
import { promptStashChanges } from "@/features/actions/stashes";
import { promptCreateTag, promptDeleteTag, promptPushTag } from "@/features/actions/tags";
import { checkForUpdates } from "@/features/actions/updates";
import { promptAddWorktree } from "@/features/actions/worktrees";
import { AppConfig, AppMetadata } from "@/shared/lib/config";
import { THEME_MODES } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import type { MenuEntry, MenuSpec, Shortcut } from "./types";

/** Builds the menu bar for the current state. */
export function buildMenus(
  state: AppState,
  repo: RepoController,
  { isMac, quit = () => {}, minimize = () => {} }: { isMac: boolean; quit?: () => void; minimize?: () => void },
): MenuSpec[] {
  const sep: MenuEntry = { type: "separator" };
  const item = (
    label: string,
    action: () => void,
    opts: { shortcut?: Shortcut; enabled?: boolean; checked?: boolean } = {},
  ): MenuEntry => ({
    type: "item",
    label,
    action,
    enabled: opts.enabled ?? true,
    shortcut: opts.shortcut,
    checked: opts.checked,
  });
  const sub = (label: string, items: MenuEntry[], enabled = true): MenuEntry => ({ type: "submenu", label, items, enabled });
  const key = (k: string, shift = false): Shortcut => ({ key: k, shift });

  const activeRepo = state.activeRepo;
  const s = state.settings;
  const loaded = hasRepo(repo);
  const snap = repo.snapshot;
  const locals = snap?.branches.filter((b) => !b.isRemote) ?? [];
  const others = locals.filter((b) => !b.isCurrent);
  const hasStaged = (snap?.stagedCount ?? 0) > 0;
  const hasUnstaged = (snap?.unstagedCount ?? 0) > 0;
  const hasConflicts = repo.conflictedFiles.length > 0;
  const hasStashes = repo.stashes.length > 0;
  const idle = !repo.mutating;

  const file: MenuSpec = {
    label: "File",
    items: [
      item("Open Repository…", () => void openRepository(state), { shortcut: key("o") }),
      item("Init Repository…", () => void initRepository(state, repo)),
      item("Clone Repository…", () => promptCloneRepository(state, repo)),
      sep,
      item("Close Repository", () => activeRepo && state.removeRepository(activeRepo.path), { shortcut: key("w"), enabled: !!activeRepo }),
      ...(isMac
        ? []
        : [
            sep,
            item("Preferences…", () => state.openPreferences(), { shortcut: key(",") }),
            sep,
            item("Exit", quit, { shortcut: key("q") }),
          ]),
    ],
  };

  const resolve = (label: string, strategy: string) => item(label, () => void repo.autoResolveAll(strategy), { enabled: idle });
  const repository: MenuSpec = {
    label: "Repository",
    items: [
      item("Refresh", () => void repo.refresh(), { shortcut: key("r"), enabled: loaded && idle }),
      item("Fetch All", () => void repo.fetch(), { shortcut: key("f", true), enabled: loaded && idle }),
      item("Pull", () => void repo.pull(), { shortcut: key("l", true), enabled: loaded && idle }),
      item("Push", () => void pushWithPublishPrompt(state, repo), { shortcut: key("p", true), enabled: loaded && idle }),
      sep,
      item("Stage All", () => void repo.stageAll(), { enabled: loaded && hasUnstaged && idle }),
      item("Unstage All", () => void repo.unstageAll(), { enabled: loaded && hasStaged && idle }),
      item("Discard All Changes…", () => confirmDiscardAll(state, repo), { enabled: loaded && hasUnstaged && idle }),
      item("Undo Last Commit", () => void undoLastCommit(state, repo), { enabled: loaded && !(snap?.info.isEmpty ?? true) && idle }),
      sep,
      item("Stash Changes…", () => promptStashChanges(state, repo), { enabled: loaded && (hasStaged || hasUnstaged) && idle }),
      item("Pop Latest Stash", () => void repo.popStash(repo.stashes[0].reference), { enabled: loaded && hasStashes && idle }),
      ...(!hasConflicts
        ? []
        : [
            sep,
            sub("Auto-Resolve Conflicts", [
              resolve("Smart", "smart"),
              resolve("All Ours", "ours"),
              resolve("All Theirs", "theirs"),
              resolve("Keep Both", "both_ours_first"),
            ]),
            item("Abort Merge", () => void repo.abortMerge(), { enabled: idle }),
            item("Continue Rebase", () => void repo.continueRebase(), { enabled: idle }),
            item("Skip Rebase Commit", () => void repo.skipRebase(), { enabled: idle }),
            item("Abort Rebase", () => void repo.abortRebase(), { enabled: idle }),
            item("Abort Cherry-pick", () => void repo.abortCherryPick(), { enabled: idle }),
            item("Abort Revert", () => void repo.abortRevert(), { enabled: idle }),
          ]),
      sep,
      item("Create Tag…", () => promptCreateTag(state, repo), { enabled: loaded && idle }),
      item("Delete Tag…", () => promptDeleteTag(state, repo), { enabled: loaded && idle }),
      item("Push Tag…", () => promptPushTag(state, repo), { enabled: loaded && idle }),
      sep,
      item("Force Push (with lease)…", () => confirmForcePush(state, repo), { enabled: loaded && idle }),
      sep,
      sub(
        "Maintenance",
        [
          item("Purge Path from History…", () => promptPurgePath(state, repo), { enabled: loaded && idle }),
          item("Find Large Files in History…", () => (state.modal = { kind: "largeFiles" }), { enabled: loaded }),
          item("Optimize Repository (GC)", () => void optimizeRepository(state, repo), { enabled: loaded && idle }),
          item("Clean Untracked Files…", () => void confirmCleanUntracked(state, repo), { enabled: loaded && idle }),
          item("Prune Stale Remote Branches", () => void pruneRemoteBranches(state, repo), { enabled: loaded && idle }),
        ],
        loaded,
      ),
      sep,
      item(isMac ? "Reveal in Finder" : "Show in File Manager", () => void Platform.reveal(repo.activePath!), { enabled: loaded }),
    ],
  };

  const branch: MenuSpec = {
    label: "Branch",
    items: [
      item("New Branch…", () => promptNewBranch(state, repo), { shortcut: key("n", true), enabled: loaded && idle }),
      item("Rename Current Branch…", () => promptRenameBranch(state, repo), { enabled: loaded && idle }),
      item("Rebase Current Branch…", () => promptRebase(state, repo), { enabled: loaded && idle }),
      sub(
        "Switch Branch",
        locals.map((b) => item(b.name, () => void repo.switchBranch(b.name), { checked: b.isCurrent, enabled: !b.isCurrent && idle })),
        loaded && locals.length > 0,
      ),
      sub(
        "Merge into Current",
        others.map((b) => item(b.name, () => void repo.mergeBranch(b.name), { enabled: idle })),
        loaded && others.length > 0,
      ),
      sub(
        "Delete Branch",
        others.map((b) =>
          item(
            b.name,
            () => {
              state.confirm({
                title: "Delete Branch",
                message: `Delete local branch "${b.name}"?`,
                confirm: "Delete",
                onOk: () => void repo.deleteBranch(b.name),
              });
            },
            { enabled: idle },
          ),
        ),
        loaded && others.length > 0,
      ),
      item(
        "Copy Branch Name",
        () => {
          const name = snap?.info.headName;
          if (name != null) copyWithToast(state, name);
        },
        { enabled: loaded },
      ),
      sep,
      item("Add Worktree…", () => promptAddWorktree(state, repo), { enabled: loaded && idle }),
    ],
  };

  const tab = repo.centerTab;
  const goTab = (t: string) => () => repo.setCenterTab(t);
  const view: MenuSpec = {
    label: "View",
    items: [
      item("Command Palette…", () => state.togglePalette(), { shortcut: key("k") }),
      sep,
      item("Changes", goTab("Changes"), { checked: tab === "Changes", shortcut: key("1"), enabled: loaded }),
      item("History (Commits)", goTab("History"), { checked: tab === "History" || tab === "Graph", shortcut: key("2"), enabled: loaded }),
      item("Stashes", goTab("Stashes"), { checked: tab === "Stashes", shortcut: key("3"), enabled: loaded }),
      item("Conflicts", goTab("Conflicts"), { checked: tab === "Conflicts", shortcut: key("4"), enabled: loaded }),
      item("History (Time Travel / Reflog)", goTab("Reflog"), { checked: tab === "Reflog", shortcut: key("5"), enabled: loaded }),
      sep,
      item("Show Sidebar", () => state.toggleSidebar(), { checked: state.sidebarVisible, shortcut: key("b") }),
      item("Tree View in Changes", () => state.updateSettings({ changesTreeMode: !s.changesTreeMode }), { checked: s.changesTreeMode }),
      item("Side-by-Side Diff", () => state.toggleDiffLayout(), { checked: s.diffSideBySide }),
      item("Show Line Numbers", () => state.updateSettings({ showLineNumbers: !s.showLineNumbers }), { checked: s.showLineNumbers }),
      sub(
        "Theme",
        THEME_MODES.map((m) => item(m.label, () => state.updateSettings({ theme: m.id }), { checked: s.theme === m.id })),
      ),
      sep,
      item("Zoom In", () => state.zoom(1), { shortcut: key("="), enabled: s.fontSize < 20 }),
      item("Zoom Out", () => state.zoom(-1), { shortcut: key("-"), enabled: s.fontSize > 10 }),
      item("Actual Size", () => state.zoom(0), { shortcut: key("0"), enabled: s.fontSize !== 13 }),
    ],
  };

  const windowMenu: MenuSpec = { label: "Window", items: [item("Minimize", minimize, { shortcut: isMac ? key("m") : undefined })] };

  const help: MenuSpec = {
    label: "Help",
    items: [
      item("Welcome Guide…", () => (state.modal = { kind: "onboarding" })),
      item("Keyboard Shortcuts", () => state.openPreferences("Shortcuts")),
      item("Developer…", () => (state.modal = { kind: "developer" })),
      item("Show Data Folder", () => void Platform.reveal(AppMetadata.host.dataDir)),
      sep,
      item("Check for Updates…", () => void checkForUpdates(state)),
      ...(isMac ? [] : [sep, item(`About ${AppConfig.NAME}`, () => (state.modal = { kind: "about" }))]),
    ],
  };

  return [file, repository, branch, view, windowMenu, help];
}
