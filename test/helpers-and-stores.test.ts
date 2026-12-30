import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildTree, allPaths, collectDirKeys, compact } from "@/features/changes/fileTree";
import { flattenSideBySide, flattenUnified } from "@/features/diff/diffRows";
import { fuzzy } from "@/features/palette/fuzzy";
import type { DiffResultDto, StatusEntryDto } from "@/ipc/git";
import { useAppStore } from "@/state/appStore";
import { useDiffStore } from "@/state/diffStore";
import { useRepoStore } from "@/state/repoStore";

const entry = (path: string): StatusEntryDto => ({
  path,
  oldPath: null,
  stagedStatus: null,
  unstagedStatus: "M",
  isStaged: false,
  isUnstaged: true,
  nonUtf8Path: false,
});

const diffFixture: DiffResultDto = {
  path: "src/app.ts",
  oldPath: null,
  isBinary: false,
  isTooLarge: false,
  additions: 2,
  deletions: 1,
  hunks: [
    {
      header: "@@ -1,3 +1,4 @@",
      oldStart: 1,
      oldCount: 3,
      newStart: 1,
      newCount: 4,
      lines: [
        { kind: "context", content: "const a = 1;", oldLine: 1, newLine: 1 },
        { kind: "deleted", content: "const b = 2;", oldLine: 2, newLine: null },
        { kind: "added", content: "const b = 20;", oldLine: null, newLine: 2 },
        { kind: "added", content: "const c = 30;", oldLine: null, newLine: 3 },
      ],
    },
  ],
};

describe("fileTree", () => {
  it("builds a tree, compacts single-child directories, and collects paths", () => {
    const root = buildTree([entry("src/features/ui/Button.tsx"), entry("src/features/ui/Field.tsx"), entry("README.md")]);
    expect(root.files.map((f) => f.path)).toEqual(["README.md"]);
    const [label, node] = compact("src", root.dirs.get("src")!);
    expect(label).toBe("src/features/ui");
    expect(node.files.map((f) => f.path)).toEqual(["src/features/ui/Button.tsx", "src/features/ui/Field.tsx"]);
    expect(allPaths(root).sort()).toEqual(["README.md", "src/features/ui/Button.tsx", "src/features/ui/Field.tsx"]);

    const keys = new Set<string>();
    collectDirKeys(root, "", keys);
    expect([...keys]).toEqual(["/src/features/ui"]);
  });
});

describe("diffRows", () => {
  it("flattens unified diffs with hunk header", () => {
    const rows = flattenUnified(diffFixture);
    expect(rows).toHaveLength(5);
    expect(rows[0]).toEqual({ header: "@@ -1,3 +1,4 @@" });
    expect(rows[2]).toMatchObject({ header: null, left: { kind: "deleted" }, right: null });
  });

  it("pairs deleted/added lines and pads extras in side-by-side layout", () => {
    const rows = flattenSideBySide(diffFixture);
    expect(rows).toHaveLength(4);
    expect(rows[0]).toEqual({ header: "@@ -1,3 +1,4 @@" });
    expect(rows[1]).toMatchObject({ left: { kind: "context" }, right: { kind: "context" } });
    expect(rows[2]).toMatchObject({ left: { kind: "deleted" }, right: { kind: "added", content: "const b = 20;" } });
    expect(rows[3]).toMatchObject({ left: null, right: { kind: "added", content: "const c = 30;" } });
  });
});

describe("fuzzy", () => {
  it("scores consecutive and word-start matches higher and rejects non-matches", () => {
    expect(fuzzy("", "anything")).toBe(0);
    expect(fuzzy("xyz", "Open Repository")).toBe(-1);
    expect(fuzzy("or", "Open Repository")).toBeGreaterThan(fuzzy("or", "choreography"));
    expect(fuzzy("push", "Push")).toBeGreaterThan(fuzzy("push", "Publish Branch"));
  });
});

const ipcMock = vi.hoisted(() => ({
  handler: null as null | ((cmd: string, args?: Record<string, unknown>) => Promise<unknown>),
}));

vi.mock("@tauri-apps/api/core", () => ({
  Channel: class {},
  invoke: (cmd: string, args?: Record<string, unknown>) => (ipcMock.handler ? ipcMock.handler(cmd, args) : Promise.resolve(null)),
}));

describe("useRepoStore", () => {
  beforeEach(() => {
    ipcMock.handler = null;
    useDiffStore.getState().resetSelection();
    useRepoStore.getState().clearRepository();
    useAppStore.getState().reloadFromStorage();
  });

  it("ignores stale openRepository responses when switching repos quickly", async () => {
    const openResolvers: Record<string, (v: unknown) => void> = {};
    ipcMock.handler = (cmd, args) => {
      const path = String(args?.repoPath ?? args?.path ?? "");
      if (cmd === "open_repo") return new Promise((resolve) => (openResolvers[path] = resolve));
      if (cmd === "load_status") return Promise.resolve([]);
      if (cmd === "list_stashes") return Promise.resolve([]);
      if (cmd === "read_repo_identity") return Promise.resolve({ name: "Test", email: "t@e.st", sshKeyPath: null });
      if (cmd === "load_conflicted_files") return Promise.resolve([]);
      if (cmd === "load_commit_graph") return Promise.resolve({ rows: [], maxLanes: 0, hasMore: false });
      return Promise.resolve(null);
    };

    const snap = (name: string) => ({
      info: { name, workdir: `/tmp/${name}`, headName: "main", isDetached: false, isEmpty: true, isWorktree: false },
      ahead: 0,
      behind: 0,
      stagedCount: 0,
      unstagedCount: 0,
      branches: [],
      worktrees: [],
    });

    const slow = useRepoStore.getState().openRepository("/tmp/slow");
    const fast = useRepoStore.getState().openRepository("/tmp/fast");
    // `openRepository` awaits `stopWatcher()` before issuing `open_repo`.
    await Promise.resolve();

    openResolvers["/tmp/fast"](snap("fast"));
    await fast;
    expect(useRepoStore.getState().snapshot?.info.name).toBe("fast");

    openResolvers["/tmp/slow"](snap("slow"));
    await slow;
    expect(useRepoStore.getState().snapshot?.info.name).toBe("fast");
  });
});
