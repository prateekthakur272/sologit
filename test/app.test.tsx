// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SoloGitApp } from "@/app/SoloGitApp";
import { CommitPanel } from "@/features/changes/CommitPanel";
import { WorkingTreeView } from "@/features/changes/WorkingTree";
import { ConflictResolverView } from "@/features/conflicts/ConflictResolver";
import { DiffViewer } from "@/features/diff/DiffViewer";
import { CommitGraphView } from "@/features/history/graph/CommitGraphView";
import { desktopChrome } from "@/features/titlebar/WindowChrome";
import { WorktreeTabs } from "@/features/worktrees/WorktreeTabs";
import { AppStore } from "@/shared/lib/storage";
import { useAppStore } from "@/state/appStore";
import { useDiffStore } from "@/state/diffStore";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";

const disk = vi.hoisted(() => ({
  files: {} as Record<string, string>,
  onLoadDiff: null as null | ((path: string) => Promise<unknown>),
}));
vi.mock("@tauri-apps/api/core", () => ({
  Channel: class {},
  invoke: async (cmd: string, args?: { name?: string; text?: string; path?: string }) => {
    if (cmd === "load_data") return { ...disk.files };
    if (cmd === "save_data") disk.files[args!.name!] = args!.text!;
    if (cmd === "load_diff" && disk.onLoadDiff) return disk.onLoadDiff(args!.path!);
    return null;
  },
}));

function resetStores() {
  useAppStore.getState().reloadFromStorage();
  useUiStore.getState().dispose();
  useUiStore.setState({
    modal: null,
    prefsSection: null,
    availableUpdate: null,
    toasts: [],
    toast: null,
    toastActions: [],
    titleMenuOpen: null,
    titleMenuPanel: null,
  });
  useDiffStore.getState().resetSelection();
  useRepoStore.getState().clearRepository();
  useRepoStore.setState({ gitVersion: null, missingGit: false, loading: false, mutating: false, centerTab: "Changes" });
}

beforeEach(async () => {
  disk.files = {};
  await AppStore.load();
  resetStores();
  Element.prototype.scrollIntoView = () => {};
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
});
afterEach(cleanup);

const noop = () => {};
const click = (text: string) => act(async () => void fireEvent.click(screen.getByText(text)));
const shown = (text: string) => screen.queryAllByText(text).length;

const renderApp = () => render(<SoloGitApp chrome={desktopChrome({ isMac: true, maximized: false, onClose: noop })} />);

describe("storage", () => {
  it("persists settings, state and flags", async () => {
    expect(AppStore.isFirstRun()).toBe(true);
    const settings = { ...AppStore.loadSettings(), theme: "dark" as const, fontSize: 15, autoFetch: true, diffSideBySide: false };
    const saved = {
      ...AppStore.loadState(),
      repositories: ["/tmp/repo-a"],
      activeRepo: "/tmp/repo-a",
      sidebarVisible: false,
      sidebarTab: "Repos",
      repoProfiles: { "/tmp/repo-a": "work" },
    };
    AppStore.saveSettings(settings);
    AppStore.saveState(saved);
    await AppStore.flush();
    await AppStore.load(); // read back what reached "disk"
    expect(AppStore.loadSettings()).toEqual(settings);
    expect(AppStore.loadState()).toEqual(saved);

    AppStore.setFlag("dismissedUpdateVersion", "1.2.0");
    expect(AppStore.flagString("dismissedUpdateVersion")).toBe("1.2.0");
    AppStore.setFlag("dismissedUpdateVersion", null);
    expect(AppStore.flagString("dismissedUpdateVersion")).toBeNull();
  });
});

describe("shell", () => {
  it("renders the shell and modals", async () => {
    renderApp();
    expect(shown("SoloGit")).toBeGreaterThan(0);
    expect(shown("commands")).toBe(1);

    for (const [kind, text] of [
      ["settings", "Preferences"],
      ["developer", "Developer"],
      ["about", "About SoloGit"],
      ["palette", "Open Repository…"],
    ] as const) {
      await act(async () => useUiStore.getState().setModal({ kind }));
      expect(shown(text)).toBeGreaterThan(0);
    }
  });

  it("walks through onboarding and persists the flag", async () => {
    useRepoStore.setState({ gitVersion: "git version 2.54.0" });
    useUiStore.getState().setModal({ kind: "onboarding" });
    renderApp();
    expect(shown("Welcome to SoloGit")).toBe(1);
    expect(shown("Step 1 of 4")).toBe(1);
    expect(shown("Git detected (git version 2.54.0)")).toBe(1);

    await click("Next");
    expect(shown("Appearance & Layout")).toBe(1);
    await click("Tree (Compacted dirs)");
    expect(useAppStore.getState().settings.changesTreeMode).toBe(true);
    await click("Next");
    expect(shown("Add a Git Profile (Optional)")).toBe(1);
    await click("Next");
    expect(shown("Step 4 of 4")).toBe(1);
    await click("Get Started");
    expect(useUiStore.getState().modal).toBeNull();
    expect(AppStore.flagString("onboardingDone")).toBe("true");
  });
});

describe("views", () => {
  it("diff viewer offers both layouts and handles binary files", async () => {
    const toggle = vi.fn();
    const diff = {
      path: "src/main.ts",
      oldPath: null,
      isBinary: false,
      isTooLarge: false,
      additions: 1,
      deletions: 1,
      hunks: [
        {
          header: "@@ -1,2 +1,2 @@",
          oldStart: 1,
          oldCount: 2,
          newStart: 1,
          newCount: 2,
          lines: [
            { kind: "deleted", content: "old line", oldLine: 1, newLine: null },
            { kind: "added", content: "new line", oldLine: null, newLine: 1 },
          ],
        },
      ],
    };
    const view = render(<DiffViewer diff={diff} loading={false} sideBySide={false} showLineNumbers onToggleSideBySide={toggle} />);
    expect(shown("old line")).toBe(1);
    expect(shown("new line")).toBe(1);
    await click("Side by Side");
    expect(toggle).toHaveBeenCalledWith(true);

    view.rerender(
      <DiffViewer
        diff={{ ...diff, path: "logo.png", hunks: [], isBinary: true }}
        loading={false}
        sideBySide={false}
        showLineNumbers
        onToggleSideBySide={toggle}
      />,
    );
    expect(shown("Binary file — diff preview unavailable.")).toBe(1);
  });

  it("commit panel shows the error banner and amend toggle", async () => {
    render(<CommitPanel stagedCount={0} mutating={false} error="Hook failed" onCommit={async () => true} onUndoLastCommit={noop} />);
    expect(shown("Hook failed")).toBe(1);
    expect(shown("Stage files to commit")).toBe(1);
    await click("Amend HEAD");
    expect(shown("Amend")).toBe(1);
  });

  it("commit graph has an empty state", () => {
    render(<CommitGraphView page={{ rows: [], maxLanes: 0, hasMore: false }} selectedCommitId={null} onSelectCommit={noop} />);
    expect(shown("No commits yet (empty repository).")).toBe(1);
  });

  it("working tree switches to a compacted, collapsible tree", async () => {
    const entries = ["src/ui/Sidebar.tsx", "src/ui/DiffViewer.tsx"].map((path) => ({
      path,
      oldPath: null,
      stagedStatus: null,
      unstagedStatus: "M",
      isStaged: false,
      isUnstaged: true,
      nonUtf8Path: false,
    }));
    const toggle = vi.fn();
    const tree = (treeMode: boolean) => (
      <WorkingTreeView
        entries={entries}
        selectedPath={null}
        selectedStaged={false}
        mutating={false}
        treeMode={treeMode}
        onToggleTreeMode={toggle}
        onSelectFile={noop}
        onStageFile={noop}
        onUnstageFile={noop}
        onDiscardFile={noop}
        onStageAll={noop}
        onUnstageAll={noop}
      />
    );
    const view = render(tree(false));
    expect(shown("src/ui/Sidebar.tsx")).toBe(1);
    await click("Tree");
    expect(toggle).toHaveBeenCalledWith(true);

    view.rerender(tree(true));
    expect(shown("Sidebar.tsx")).toBe(1);
    expect(shown("DiffViewer.tsx")).toBe(1);
    await click("src/ui");
    expect(shown("Sidebar.tsx")).toBe(0);
  });

  it("conflict resolver shows blocks and auto-resolves", async () => {
    const resolve = vi.fn();
    const file = {
      path: "notes.txt",
      content: "",
      blocks: [
        {
          index: 0,
          oursLabel: "HEAD",
          theirsLabel: "feature",
          ours: "from main",
          base: null,
          theirs: "from feat",
          startLine: 1,
          endLine: 5,
        },
      ],
    };
    render(
      <ConflictResolverView
        conflictedFiles={["notes.txt"]}
        selectedFile={file}
        mutating={false}
        onSelectFile={noop}
        onAutoResolveAll={resolve}
        onResolveBlock={noop}
        onAbortMerge={noop}
        onContinueRebase={noop}
        onAbortRebase={noop}
      />,
    );
    expect(shown("from main")).toBe(1);
    expect(shown("from feat")).toBe(1);
    await click("Smart");
    expect(resolve).toHaveBeenCalledWith("smart");
  });

  it("renders worktree tabs", async () => {
    const select = vi.fn();
    const worktree = (path: string, branch: string, isMain: boolean) => ({
      path,
      branch,
      headId: "abc1234",
      isMain,
      isBare: false,
      isDetached: false,
    });
    render(
      <WorktreeTabs
        worktrees={[worktree("/repo", "main", true), worktree("/repo-wt", "feature/x", false)]}
        activePath="/repo"
        onSelectWorktree={select}
        onAddWorktree={noop}
        onRemoveWorktree={noop}
      />,
    );
    await click("feature/x");
    expect(select).toHaveBeenCalledWith("/repo-wt");
  });
});

describe("zustand stores", () => {
  it("manages repositories and guards against stale async diff responses", async () => {
    useAppStore.getState().addRepository("/tmp/alpha");
    useAppStore.getState().addRepository("/tmp/beta");
    expect(useAppStore.getState().repositories.length).toBe(2);
    useAppStore.getState().removeRepository("/tmp/beta");
    expect(useAppStore.getState().activeRepoPath).toBe("/tmp/alpha");

    const resolvers: Record<string, (v: unknown) => void> = {};
    disk.onLoadDiff = (path) => new Promise((resolve) => (resolvers[path] = resolve));
    const onError = vi.fn();

    const first = useDiffStore.getState().selectFile("/tmp/alpha", "slow.ts", false, onError);
    const second = useDiffStore.getState().selectFile("/tmp/alpha", "fast.ts", false, onError);

    const makeDiff = (path: string) => ({ path, oldPath: null, isBinary: false, isTooLarge: false, additions: 0, deletions: 0, hunks: [] });
    resolvers["fast.ts"](makeDiff("fast.ts"));
    await second;
    expect(useDiffStore.getState().currentDiff?.path).toBe("fast.ts");

    // Resolving the older request afterward must not overwrite the newer selection.
    resolvers["slow.ts"](makeDiff("slow.ts"));
    await first;
    expect(useDiffStore.getState().currentDiff?.path).toBe("fast.ts");
    expect(onError).not.toHaveBeenCalled();
    disk.onLoadDiff = null;
  });
});
