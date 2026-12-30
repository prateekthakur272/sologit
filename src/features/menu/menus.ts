import { promptNewBranch, promptRebase, promptRenameBranch } from "@/features/actions/branches";
import { confirmDiscardAll, undoLastCommit } from "@/features/actions/changes";
import { copyWithToast } from "@/features/actions/clipboard";
import { confirmCleanUntracked, optimizeRepository, promptPurgePath } from "@/features/actions/maintenance";
import { confirmForcePush, pruneRemoteBranches, pushWithPublishPrompt } from "@/features/actions/remote";
import { hasRepo } from "@/features/actions/report";
import { initRepository, openRepository, promptCloneRepository } from "@/features/actions/repository";
import { promptStashChanges } from "@/features/actions/stashes";
import { promptCreateTag, promptDeleteTag, promptPushTag } from "@/features/actions/tags";
import { checkForUpdates } from "@/features/actions/updates";
import { promptAddWorktree } from "@/features/actions/worktrees";
import { AppConfig, AppMetadata } from "@/shared/lib/config";
import { THEME_MODES } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import { selectActiveRepo, useAppStore } from "@/state/appStore";
import { type CenterTab, useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import type { MenuEntry, MenuSpec, Shortcut } from "./types";

/** Builds the menu bar for the current state. */
export function buildMenus({
  isMac,
  quit = () => {},
  minimize = () => {},
}: {
  isMac: boolean;
  quit?: () => void;
  minimize?: () => void;
}): MenuSpec[] {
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

  const app = useAppStore.getState();
  const ui = useUiStore.getState();
  const repo = useRepoStore.getState();

  const activeRepo = selectActiveRepo(app);
  const s = app.settings;
  const loaded = hasRepo();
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
      item("Open Repository…", () => void openRepository(), { shortcut: key("o") }),
      item("Init Repository…", () => void initRepository()),
      item("Clone Repository…", () => promptCloneRepository()),
      sep,
      item("Close Repository", () => activeRepo && useAppStore.getState().removeRepository(activeRepo.path), {
        shortcut: key("w"),
        enabled: !!activeRepo,
      }),
      ...(isMac
        ? []
        : [sep, item("Preferences…", () => ui.openPreferences(), { shortcut: key(",") }), sep, item("Exit", quit, { shortcut: key("q") })]),
    ],
  };

  const resolve = (label: string, strategy: string) =>
    item(label, () => void useRepoStore.getState().autoResolveAll(strategy), { enabled: idle });
  const repository: MenuSpec = {
    label: "Repository",
    items: [
      item("Refresh", () => void useRepoStore.getState().refresh(), { shortcut: key("r"), enabled: loaded && idle }),
      item("Fetch All", () => void useRepoStore.getState().fetch(), { shortcut: key("f", true), enabled: loaded && idle }),
      item("Pull", () => void useRepoStore.getState().pull(), { shortcut: key("l", true), enabled: loaded && idle }),
      item("Push", () => void pushWithPublishPrompt(), { shortcut: key("p", true), enabled: loaded && idle }),
      sep,
      item("Stage All", () => void useRepoStore.getState().stageAll(), { enabled: loaded && hasUnstaged && idle }),
      item("Unstage All", () => void useRepoStore.getState().unstageAll(), { enabled: loaded && hasStaged && idle }),
      item("Discard All Changes…", () => confirmDiscardAll(), { enabled: loaded && hasUnstaged && idle }),
      item("Undo Last Commit", () => void undoLastCommit(), { enabled: loaded && !(snap?.info.isEmpty ?? true) && idle }),
      sep,
      item("Stash Changes…", () => promptStashChanges(), { enabled: loaded && (hasStaged || hasUnstaged) && idle }),
      item(
        "Pop Latest Stash",
        () => {
          const latest = useRepoStore.getState().stashes[0];
          if (latest) void useRepoStore.getState().popStash(latest.reference);
        },
        { enabled: loaded && hasStashes && idle },
      ),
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
            item("Abort Merge", () => void useRepoStore.getState().abortMerge(), { enabled: idle }),
            item("Continue Rebase", () => void useRepoStore.getState().continueRebase(), { enabled: idle }),
            item("Skip Rebase Commit", () => void useRepoStore.getState().skipRebase(), { enabled: idle }),
            item("Abort Rebase", () => void useRepoStore.getState().abortRebase(), { enabled: idle }),
            item("Abort Cherry-pick", () => void useRepoStore.getState().abortCherryPick(), { enabled: idle }),
            item("Abort Revert", () => void useRepoStore.getState().abortRevert(), { enabled: idle }),
          ]),
      sep,
      item("Create Tag…", () => promptCreateTag(), { enabled: loaded && idle }),
      item("Delete Tag…", () => promptDeleteTag(), { enabled: loaded && idle }),
      item("Push Tag…", () => promptPushTag(), { enabled: loaded && idle }),
      sep,
      item("Force Push (with lease)…", () => confirmForcePush(), { enabled: loaded && idle }),
      sep,
      sub(
        "Maintenance",
        [
          item("Purge Path from History…", () => promptPurgePath(), { enabled: loaded && idle }),
          item("Find Large Files in History…", () => useUiStore.getState().setModal({ kind: "largeFiles" }), { enabled: loaded }),
          item("Optimize Repository (GC)", () => void optimizeRepository(), { enabled: loaded && idle }),
          item("Clean Untracked Files…", () => void confirmCleanUntracked(), { enabled: loaded && idle }),
          item("Prune Stale Remote Branches", () => void pruneRemoteBranches(), { enabled: loaded && idle }),
        ],
        loaded,
      ),
      sep,
      item(
        isMac ? "Reveal in Finder" : "Show in File Manager",
        () => {
          const p = useRepoStore.getState().activePath;
          if (p) void Platform.reveal(p);
        },
        { enabled: loaded },
      ),
    ],
  };

  const branch: MenuSpec = {
    label: "Branch",
    items: [
      item("New Branch…", () => promptNewBranch(), { shortcut: key("n", true), enabled: loaded && idle }),
      item("Rename Current Branch…", () => promptRenameBranch(), { enabled: loaded && idle }),
      item("Rebase Current Branch…", () => promptRebase(), { enabled: loaded && idle }),
      sub(
        "Switch Branch",
        locals.map((b) =>
          item(b.name, () => void useRepoStore.getState().switchBranch(b.name), { checked: b.isCurrent, enabled: !b.isCurrent && idle }),
        ),
        loaded && locals.length > 0,
      ),
      sub(
        "Merge into Current",
        others.map((b) => item(b.name, () => void useRepoStore.getState().mergeBranch(b.name), { enabled: idle })),
        loaded && others.length > 0,
      ),
      sub(
        "Delete Branch",
        others.map((b) =>
          item(
            b.name,
            () => {
              useUiStore.getState().confirm({
                title: "Delete Branch",
                message: `Delete local branch "${b.name}"?`,
                confirm: "Delete",
                onOk: () => void useRepoStore.getState().deleteBranch(b.name),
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
          const name = useRepoStore.getState().snapshot?.info.headName;
          if (name != null) copyWithToast(name);
        },
        { enabled: loaded },
      ),
      sep,
      item("Add Worktree…", () => promptAddWorktree(), { enabled: loaded && idle }),
    ],
  };

  const tab = repo.centerTab;
  const goTab = (t: CenterTab) => () => useRepoStore.getState().setCenterTab(t);
  const view: MenuSpec = {
    label: "View",
    items: [
      item("Command Palette…", () => useUiStore.getState().togglePalette(), { shortcut: key("k") }),
      sep,
      item("Changes", goTab("Changes"), { checked: tab === "Changes", shortcut: key("1"), enabled: loaded }),
      item("History (Commits)", goTab("History"), { checked: tab === "History" || tab === "Graph", shortcut: key("2"), enabled: loaded }),
      item("Stashes", goTab("Stashes"), { checked: tab === "Stashes", shortcut: key("3"), enabled: loaded }),
      item("Conflicts", goTab("Conflicts"), { checked: tab === "Conflicts", shortcut: key("4"), enabled: loaded }),
      item("History (Time Travel / Reflog)", goTab("Reflog"), { checked: tab === "Reflog", shortcut: key("5"), enabled: loaded }),
      sep,
      item("Show Sidebar", () => useAppStore.getState().toggleSidebar(), { checked: app.sidebarVisible, shortcut: key("b") }),
      item(
        "Tree View in Changes",
        () => useAppStore.getState().updateSettings({ changesTreeMode: !useAppStore.getState().settings.changesTreeMode }),
        {
          checked: s.changesTreeMode,
        },
      ),
      item("Side-by-Side Diff", () => useAppStore.getState().toggleDiffLayout(), { checked: s.diffSideBySide }),
      item(
        "Show Line Numbers",
        () => useAppStore.getState().updateSettings({ showLineNumbers: !useAppStore.getState().settings.showLineNumbers }),
        {
          checked: s.showLineNumbers,
        },
      ),
      sub(
        "Theme",
        THEME_MODES.map((m) => item(m.label, () => useAppStore.getState().updateSettings({ theme: m.id }), { checked: s.theme === m.id })),
      ),
      sep,
      item("Zoom In", () => useAppStore.getState().zoom(1), { shortcut: key("="), enabled: s.fontSize < 20 }),
      item("Zoom Out", () => useAppStore.getState().zoom(-1), { shortcut: key("-"), enabled: s.fontSize > 10 }),
      item("Actual Size", () => useAppStore.getState().zoom(0), { shortcut: key("0"), enabled: s.fontSize !== 13 }),
    ],
  };

  const windowMenu: MenuSpec = { label: "Window", items: [item("Minimize", minimize, { shortcut: isMac ? key("m") : undefined })] };

  const help: MenuSpec = {
    label: "Help",
    items: [
      item("Welcome Guide…", () => useUiStore.getState().setModal({ kind: "onboarding" })),
      item("Keyboard Shortcuts", () => useUiStore.getState().openPreferences("Shortcuts")),
      item("Developer…", () => useUiStore.getState().setModal({ kind: "developer" })),
      item("Show Data Folder", () => void Platform.reveal(AppMetadata.host.dataDir)),
      sep,
      item("Check for Updates…", () => void checkForUpdates()),
      ...(isMac ? [] : [sep, item(`About ${AppConfig.NAME}`, () => useUiStore.getState().setModal({ kind: "about" }))]),
    ],
  };

  return [file, repository, branch, view, windowMenu, help];
}
