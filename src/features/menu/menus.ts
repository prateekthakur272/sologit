/** The application menu bar as plain data, rendered natively on macOS and inline on Windows / Linux, and its actions. */
import { AppConfig, AppMetadata } from "@/shared/lib/config";
import { THEME_MODES } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import { hasUpdate, UpdateChecker } from "@/shared/lib/update";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

/** A keyboard shortcut. `primary` is ⌘ on a Mac and Ctrl elsewhere. */
export interface Shortcut {
  key: string;
  primary?: boolean;
  shift?: boolean;
  control?: boolean;
}

export function shortcutLabel(s: Shortcut, isMac: boolean): string {
  const primary = s.primary ?? true;
  const names: Record<string, string> = { Enter: isMac ? "↵" : "Enter", ",": ",", "=": isMac ? "+" : "=", "-": "−", "0": "0", Tab: isMac ? "⇥" : "Tab" };
  const k = names[s.key] ?? (/^[A-Za-z]$/.test(s.key) ? s.key.toUpperCase() : "?");
  if (isMac) return (s.control ? "⌃" : "") + (s.shift ? "⇧" : "") + (primary ? "⌘" : "") + k;
  return [...(primary || s.control ? ["Ctrl"] : []), ...(s.shift ? ["Shift"] : []), k].join("+");
}

export type MenuEntry =
  | { type: "separator" }
  | { type: "item"; label: string; shortcut?: Shortcut; enabled: boolean; checked?: boolean; action: () => void }
  | { type: "submenu"; label: string; items: MenuEntry[]; enabled: boolean };

export interface MenuSpec {
  label: string;
  items: MenuEntry[];
}

const open = (repo: RepoController | null): repo is RepoController => !!repo && repo.activePath !== null;

export const AppMenus = {
  async openRepo(state: AppState) {
    const dir = await Platform.pickDirectory("Open Git Repository");
    if (dir !== null) state.addRepository(dir);
  },

  async initRepo(state: AppState, repo: RepoController | null) {
    if (!repo) return;
    const dir = await Platform.pickDirectory("Initialize New Git Repository");
    if (dir === null) return;
    if (await repo.initRepository(dir)) {
      state.addRepository(dir);
      state.showToast("Initialized repository");
    } else if (repo.error !== null) state.showToast(repo.error);
  },

  cloneRepo(state: AppState, repo: RepoController | null) {
    if (!repo) return;
    state.modal = {
      kind: "prompt", title: "Clone Repository", label: "Repository URL (HTTPS or SSH)", initial: "", confirm: "Choose Folder…",
      onOk: async (url) => {
        const dest = await Platform.pickDirectory("Clone Destination");
        if (dest === null) return;
        if (await repo.cloneRepository(url, dest)) {
          state.addRepository(dest);
          state.showToast("Cloned repository");
        } else if (repo.error !== null) state.showToast(repo.error);
      },
    };
  },

  newBranch(state: AppState, repo: RepoController | null) {
    if (!open(repo)) return;
    state.modal = {
      kind: "prompt", title: "New Branch", label: "Branch name", initial: "", confirm: "Create & Switch",
      onOk: async (name) => {
        const ok = await repo.createBranch(name, { checkout: true });
        state.showToast(ok ? `Switched to ${name}` : (repo.error ?? "Failed to create branch"));
      },
    };
  },

  stashChanges(state: AppState, repo: RepoController | null) {
    if (!open(repo)) return;
    state.modal = {
      kind: "prompt", title: "Stash Changes", label: "Stash message (optional)", initial: "", confirm: "Stash",
      onOk: async (msg) => {
        const ok = await repo.pushStash({ message: msg.trim() });
        state.showToast(ok ? "Changes stashed" : (repo.error ?? "Stash failed"));
      },
    };
  },

  renameBranch(state: AppState, repo: RepoController | null, { branch }: { branch?: string } = {}) {
    if (!open(repo)) return;
    const oldName = branch ?? repo.snapshot?.info.headName ?? "";
    if (!oldName || oldName === "HEAD") return;
    state.modal = {
      kind: "prompt", title: "Rename Branch", label: `New name for "${oldName}"`, initial: oldName, confirm: "Rename",
      onOk: async (newName) => {
        const t = newName.trim();
        if (!t || t === oldName) return;
        const ok = await repo.renameBranch(oldName, t);
        state.showToast(ok ? `Renamed "${oldName}" → "${t}"` : (repo.error ?? "Rename failed"));
      },
    };
  },

  createTag(state: AppState, repo: RepoController | null, { target }: { target?: string } = {}) {
    if (!open(repo)) return;
    state.modal = {
      kind: "prompt", title: "Create Tag", label: target !== undefined ? `Tag name for ${target.slice(0, 7)}` : "Tag name (at HEAD)", initial: "", confirm: "Create Tag",
      onOk: async (name) => {
        const t = name.trim();
        if (!t) return;
        const ok = await repo.createTag(t, { target: target ?? null });
        state.showToast(ok ? `Created tag "${t}"` : (repo.error ?? "Tag creation failed"));
      },
    };
  },

  deleteTag(state: AppState, repo: RepoController | null) {
    if (!open(repo)) return;
    state.modal = {
      kind: "prompt", title: "Delete Tag", label: "Local tag name to delete", initial: "", confirm: "Delete",
      onOk: async (name) => {
        const t = name.trim();
        if (!t) return;
        const ok = await repo.deleteTag(t);
        state.showToast(ok ? `Deleted tag "${t}"` : (repo.error ?? "Delete tag failed"));
      },
    };
  },

  pushTag(state: AppState, repo: RepoController | null) {
    if (!open(repo)) return;
    state.modal = {
      kind: "prompt", title: "Push Tag", label: "Tag name to push to origin", initial: "", confirm: "Push Tag",
      onOk: async (name) => {
        const t = name.trim();
        if (!t) return;
        const msg = await repo.pushTag(t);
        state.showToast(msg ?? repo.error ?? "Push tag failed");
      },
    };
  },

  startRebase(state: AppState, repo: RepoController | null, { target }: { target?: string } = {}) {
    if (!open(repo)) return;
    const current = repo.snapshot?.info.headName ?? "HEAD";
    const run = async (value: string) => {
      const t = value.trim();
      if (!t) return;
      const msg = await repo.startRebase(t);
      if (msg !== null) state.showToast(`Rebased "${current}" onto "${t}"`);
      else if (repo.conflictedFiles.length) {
        state.showToast(`Rebase paused with ${repo.conflictedFiles.length} conflict(s)`, {
          actions: [{ label: "Resolve Conflicts", onTap: () => repo.setCenterTab("Conflicts") }],
        });
      } else if (repo.error !== null) state.showToast(repo.error);
    };
    if (target !== undefined) {
      state.modal = {
        kind: "confirm", title: "Rebase Branch", confirm: "Rebase",
        message: `Rebase "${current}" onto "${target.length > 10 ? target.slice(0, 7) : target}"? This rewrites commits on "${current}".`,
        onOk: () => void run(target),
      };
      return;
    }
    state.modal = {
      kind: "prompt", title: "Rebase Branch", label: `Target branch or commit to rebase "${current}" onto`, initial: "", confirm: "Rebase",
      onOk: (v) => void run(v),
    };
  },

  forcePushWithLease(state: AppState, repo: RepoController | null) {
    if (!open(repo)) return;
    const current = repo.snapshot?.info.headName ?? "current branch";
    state.modal = {
      kind: "confirm", title: "Force Push (with lease)", confirm: "Force Push",
      message: `Force-push "${current}" to origin using --force-with-lease? Safer than --force, but still rewrites remote history.`,
      onOk: () => void repo.pushForceWithLease(current === "HEAD" ? null : current).then((msg) => state.showToast(msg ?? repo.error ?? "Force push failed")),
    };
  },

  stashToBranch(state: AppState, repo: RepoController | null, reference: string) {
    if (!open(repo)) return;
    state.modal = {
      kind: "prompt", title: "Branch from Stash", label: `New branch name for ${reference}`, initial: "", confirm: "Create Branch",
      onOk: async (name) => {
        const t = name.trim();
        if (!t) return;
        const ok = await repo.stashToBranch(t, reference);
        state.showToast(ok ? `Created branch "${t}" from ${reference}` : (repo.error ?? "Failed to create branch from stash"));
      },
    };
  },

  purgePathFromHistory(state: AppState, repo: RepoController | null, { initialPath = "" }: { initialPath?: string } = {}) {
    if (!open(repo)) return;
    const confirmAndPurge = (raw: string) => {
      const path = raw.trim();
      if (!path) return;
      state.modal = {
        kind: "confirm", title: "Purge from History", confirm: "Purge History",
        message: `Permanently remove "${path}" from every commit on HEAD and add it to .gitignore? This rewrites commit history and requires a force push to update remotes.`,
        onOk: () =>
          void repo.purgePathFromHistory(path, true).then((msg) => {
            if (msg !== null) {
              state.showToast(msg, { actions: [{ label: "Force Push (with lease)", onTap: () => AppMenus.forcePushWithLease(state, repo) }] });
            } else if (repo.error !== null) state.showToast(repo.error);
          }),
      };
    };
    if (initialPath.trim()) return confirmAndPurge(initialPath);
    state.modal = {
      kind: "prompt", title: "Purge Path from History", label: "Relative file or folder path (e.g. target/ or dist/app.bin)", initial: "", confirm: "Continue…",
      onOk: confirmAndPurge,
    };
  },

  async cleanUntrackedWithPreview(state: AppState, repo: RepoController | null) {
    if (!open(repo)) return;
    const preview = await repo.cleanUntrackedDryRun();
    if (!preview.length) return state.showToast("No untracked files to clean");
    const more = preview.length > 8 ? `\n…and ${preview.length - 8} more` : "";
    state.modal = {
      kind: "confirm", title: `Clean Untracked Files (${preview.length})`, confirm: "Delete All",
      message: `Permanently delete these untracked items?\n\n${preview.slice(0, 8).join("\n")}${more}`,
      onOk: () => void repo.cleanUntracked().then((msg) => state.showToast(msg ?? repo.error ?? "Clean failed")),
    };
  },

  async optimizeRepository(state: AppState, repo: RepoController | null) {
    if (!open(repo)) return;
    const r = await repo.optimizeRepo();
    if (r) state.showToast(`Optimized: ${r.beforeSummary} → ${r.afterSummary}`);
    else if (repo.error !== null) state.showToast(repo.error);
  },

  async pruneRemoteBranches(state: AppState, repo: RepoController | null) {
    if (!open(repo)) return;
    const msg = await repo.pruneRemoteBranches();
    state.showToast(msg ?? repo.error ?? "Prune failed");
  },

  addWorktree(state: AppState, repo: RepoController | null) {
    if (!open(repo)) return;
    state.modal = {
      kind: "prompt", title: "Add Worktree", label: "Existing branch name", initial: "", confirm: "Choose Folder…",
      onOk: async (branch) => {
        const dest = await Platform.pickDirectory("Worktree Folder");
        if (dest === null) return;
        const ok = await repo.createWorktree(dest, branch);
        state.showToast(ok ? `Added worktree for ${branch}` : (repo.error ?? "Failed to add worktree"));
      },
    };
  },

  discardAll(state: AppState, repo: RepoController | null) {
    if (!open(repo)) return;
    state.modal = {
      kind: "confirm", title: "Discard All Changes", confirm: "Discard All",
      message: "Permanently discard all unstaged modifications and untracked files in this repository?",
      onOk: () => void repo.discardAll(),
    };
  },

  async undoLastCommit(state: AppState, repo: RepoController | null) {
    if (!open(repo)) return;
    const ok = await repo.undoLastCommit();
    state.showToast(ok ? "Undid last commit (changes staged)" : (repo.error ?? "Nothing to undo"));
  },

  async pushWithPublishPrompt(state: AppState, repo: RepoController | null) {
    if (!open(repo)) return;
    if ((await repo.push()) !== null) return state.showToast("Pushed to remote");
    const err = repo.error ?? "";
    if (err.includes("no upstream")) {
      const branch = repo.snapshot?.info.headName ?? "HEAD";
      state.modal = {
        kind: "confirm", title: "Publish Branch", confirm: "Publish",
        message: `Branch "${branch}" has no upstream tracking branch. Publish it to origin?`,
        onOk: async () => {
          const ok = await repo.push(true);
          state.showToast(ok !== null ? `Published ${branch}` : (repo.error ?? "Push failed"));
        },
      };
    } else if (err) state.showToast(err);
  },

  build(state: AppState, { repo = null, isMac, quit = () => {}, minimize = () => {} }: { repo?: RepoController | null; isMac: boolean; quit?: () => void; minimize?: () => void }): MenuSpec[] {
    const sep: MenuEntry = { type: "separator" };
    const item = (label: string, action: () => void, opts: { shortcut?: Shortcut; enabled?: boolean; checked?: boolean } = {}): MenuEntry => ({
      type: "item", label, action, enabled: opts.enabled ?? true, shortcut: opts.shortcut, checked: opts.checked,
    });
    const sub = (label: string, items: MenuEntry[], enabled = true): MenuEntry => ({ type: "submenu", label, items, enabled });
    const key = (k: string, shift = false): Shortcut => ({ key: k, shift });

    const activeRepo = state.activeRepo;
    const s = state.settings;
    const hasRepo = open(repo);
    const snap = repo?.snapshot ?? null;
    const locals = snap?.branches.filter((b) => !b.isRemote) ?? [];
    const others = locals.filter((b) => !b.isCurrent);
    const hasStaged = (snap?.stagedCount ?? 0) > 0;
    const hasUnstaged = (snap?.unstagedCount ?? 0) > 0;
    const hasConflicts = !!repo?.conflictedFiles.length;
    const hasStashes = !!repo?.stashes.length;
    const idle = !(repo?.mutating ?? false);
    const r = () => repo!;

    const file: MenuSpec = { label: "File", items: [
      item("Open Repository…", () => void AppMenus.openRepo(state), { shortcut: key("o") }),
      item("Init Repository…", () => void AppMenus.initRepo(state, repo), { enabled: !!repo }),
      item("Clone Repository…", () => AppMenus.cloneRepo(state, repo), { enabled: !!repo }),
      sep,
      item("Close Repository", () => activeRepo && state.removeRepository(activeRepo.path), { shortcut: key("w"), enabled: !!activeRepo }),
      ...(isMac ? [] : [
        sep,
        item("Preferences…", () => (state.modal = { kind: "settings" }), { shortcut: key(",") }),
        sep,
        item("Exit", quit, { shortcut: key("q") }),
      ]),
    ] };

    const resolve = (label: string, strategy: string) => item(label, () => void r().autoResolveAll(strategy), { enabled: idle });
    const repository: MenuSpec = { label: "Repository", items: [
      item("Refresh", () => void r().refresh(), { shortcut: key("r"), enabled: hasRepo && idle }),
      item("Fetch All", () => void r().fetch(), { shortcut: key("f", true), enabled: hasRepo && idle }),
      item("Pull", () => void r().pull(), { shortcut: key("l", true), enabled: hasRepo && idle }),
      item("Push", () => void AppMenus.pushWithPublishPrompt(state, repo), { shortcut: key("p", true), enabled: hasRepo && idle }),
      sep,
      item("Stage All", () => void r().stageAll(), { enabled: hasRepo && hasUnstaged && idle }),
      item("Unstage All", () => void r().unstageAll(), { enabled: hasRepo && hasStaged && idle }),
      item("Discard All Changes…", () => AppMenus.discardAll(state, repo), { enabled: hasRepo && hasUnstaged && idle }),
      item("Undo Last Commit", () => void AppMenus.undoLastCommit(state, repo), { enabled: hasRepo && !(snap?.info.isEmpty ?? true) && idle }),
      sep,
      item("Stash Changes…", () => AppMenus.stashChanges(state, repo), { enabled: hasRepo && (hasStaged || hasUnstaged) && idle }),
      item("Pop Latest Stash", () => void r().popStash(r().stashes[0].reference), { enabled: hasRepo && hasStashes && idle }),
      ...(!hasConflicts ? [] : [
        sep,
        sub("Auto-Resolve Conflicts", [resolve("Smart", "smart"), resolve("All Ours", "ours"), resolve("All Theirs", "theirs"), resolve("Keep Both", "both_ours_first")]),
        item("Abort Merge", () => void r().abortMerge(), { enabled: idle }),
        item("Continue Rebase", () => void r().continueRebase(), { enabled: idle }),
        item("Skip Rebase Commit", () => void r().skipRebase(), { enabled: idle }),
        item("Abort Rebase", () => void r().abortRebase(), { enabled: idle }),
        item("Abort Cherry-pick", () => void r().abortCherryPick(), { enabled: idle }),
        item("Abort Revert", () => void r().abortRevert(), { enabled: idle }),
      ]),
      sep,
      item("Create Tag…", () => AppMenus.createTag(state, repo), { enabled: hasRepo && idle }),
      item("Delete Tag…", () => AppMenus.deleteTag(state, repo), { enabled: hasRepo && idle }),
      item("Push Tag…", () => AppMenus.pushTag(state, repo), { enabled: hasRepo && idle }),
      sep,
      item("Force Push (with lease)…", () => AppMenus.forcePushWithLease(state, repo), { enabled: hasRepo && idle }),
      sep,
      sub("Maintenance", [
        item("Purge Path from History…", () => AppMenus.purgePathFromHistory(state, repo), { enabled: hasRepo && idle }),
        item("Find Large Files in History…", () => (state.modal = { kind: "largeFiles" }), { enabled: hasRepo }),
        item("Optimize Repository (GC)", () => void AppMenus.optimizeRepository(state, repo), { enabled: hasRepo && idle }),
        item("Clean Untracked Files…", () => void AppMenus.cleanUntrackedWithPreview(state, repo), { enabled: hasRepo && idle }),
        item("Prune Stale Remote Branches", () => void AppMenus.pruneRemoteBranches(state, repo), { enabled: hasRepo && idle }),
      ], hasRepo),
      sep,
      item(isMac ? "Reveal in Finder" : "Show in File Manager", () => void Platform.reveal(r().activePath!), { enabled: hasRepo }),
    ] };

    const branch: MenuSpec = { label: "Branch", items: [
      item("New Branch…", () => AppMenus.newBranch(state, repo), { shortcut: key("n", true), enabled: hasRepo && idle }),
      item("Rename Current Branch…", () => AppMenus.renameBranch(state, repo), { enabled: hasRepo && idle }),
      item("Rebase Current Branch…", () => AppMenus.startRebase(state, repo), { enabled: hasRepo && idle }),
      sub("Switch Branch", locals.map((b) => item(b.name, () => void r().switchBranch(b.name), { checked: b.isCurrent, enabled: !b.isCurrent && idle })), hasRepo && locals.length > 0),
      sub("Merge into Current", others.map((b) => item(b.name, () => void r().mergeBranch(b.name), { enabled: idle })), hasRepo && others.length > 0),
      sub("Delete Branch", others.map((b) => item(b.name, () => {
        state.modal = { kind: "confirm", title: "Delete Branch", message: `Delete local branch "${b.name}"?`, confirm: "Delete", onOk: () => void r().deleteBranch(b.name) };
      }, { enabled: idle })), hasRepo && others.length > 0),
      item("Copy Branch Name", () => {
        const name = snap?.info.headName;
        if (name != null) {
          void Platform.copy(name);
          state.showToast(`Copied "${name}"`);
        }
      }, { enabled: hasRepo }),
      sep,
      item("Add Worktree…", () => AppMenus.addWorktree(state, repo), { enabled: hasRepo && idle }),
    ] };

    const tab = repo?.centerTab;
    const goTab = (t: string) => () => repo?.setCenterTab(t);
    const view: MenuSpec = { label: "View", items: [
      item("Command Palette…", () => (state.modal = state.modal?.kind === "palette" ? null : { kind: "palette" }), { shortcut: key("k") }),
      sep,
      item("Changes", goTab("Changes"), { checked: tab === "Changes", shortcut: key("1"), enabled: hasRepo }),
      item("History (Commits)", goTab("History"), { checked: tab === "History" || tab === "Graph", shortcut: key("2"), enabled: hasRepo }),
      item("Stashes", goTab("Stashes"), { checked: tab === "Stashes", shortcut: key("3"), enabled: hasRepo }),
      item("Conflicts", goTab("Conflicts"), { checked: tab === "Conflicts", shortcut: key("4"), enabled: hasRepo }),
      item("History (Time Travel / Reflog)", goTab("Reflog"), { checked: tab === "Reflog", shortcut: key("5"), enabled: hasRepo }),
      sep,
      item("Show Sidebar", () => (state.sidebarVisible = !state.sidebarVisible), { checked: state.sidebarVisible, shortcut: key("b") }),
      item("Tree View in Changes", () => state.updateSettings({ changesTreeMode: !s.changesTreeMode }), { checked: s.changesTreeMode }),
      item("Side-by-Side Diff", () => state.toggleDiffLayout(), { checked: s.diffSideBySide }),
      item("Show Line Numbers", () => state.updateSettings({ showLineNumbers: !s.showLineNumbers }), { checked: s.showLineNumbers }),
      sub("Theme", THEME_MODES.map((m) => item(m.label, () => state.updateSettings({ theme: m.id }), { checked: s.theme === m.id }))),
      sep,
      item("Zoom In", () => state.zoom(1), { shortcut: key("="), enabled: s.fontSize < 20 }),
      item("Zoom Out", () => state.zoom(-1), { shortcut: key("-"), enabled: s.fontSize > 10 }),
      item("Actual Size", () => state.zoom(0), { shortcut: key("0"), enabled: s.fontSize !== 13 }),
    ] };

    const windowMenu: MenuSpec = { label: "Window", items: [item("Minimize", minimize, { shortcut: isMac ? key("m") : undefined })] };

    const help: MenuSpec = { label: "Help", items: [
      item("Welcome Guide…", () => (state.modal = { kind: "onboarding" })),
      item("Keyboard Shortcuts", () => {
        state.prefsSection = "Shortcuts";
        state.modal = { kind: "settings" };
      }),
      item("Developer…", () => (state.modal = { kind: "developer" })),
      item("Show Data Folder", () => void Platform.reveal(AppMetadata.host.dataDir)),
      sep,
      item("Check for Updates…", () => void checkForUpdates(state)),
      ...(isMac ? [] : [sep, item(`About ${AppConfig.NAME}`, () => (state.modal = { kind: "about" }))]),
    ] };

    return [file, repository, branch, view, windowMenu, help];
  },
};

/** A manual update check, from the Help menu. */
export async function checkForUpdates(state: AppState) {
  UpdateChecker.clearDismissed();
  const result = await UpdateChecker.check(AppMetadata.version);
  if (result.error !== null) state.showToast(`Couldn't check for updates: ${result.error}`);
  else if (hasUpdate(result)) {
    state.availableUpdate = result.version;
    state.modal = { kind: "updateAvailable", version: result.version! };
  } else {
    state.availableUpdate = null;
    state.showToast(`${AppConfig.NAME} is up to date (${AppMetadata.version})`);
  }
}
