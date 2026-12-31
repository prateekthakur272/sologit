/** Active repository snapshot, Git operations, remote sync, and debounced file watcher. */
import { create } from "zustand";
import type { CommitGraphPageDto, ConflictFileDto, RepoIdentityDto, RepoSnapshotDto, StashEntryDto, StatusEntryDto } from "@/ipc/git";
import * as git from "@/ipc/git";
import { useDiffStore } from "./diffStore";

export type CenterTab = "Changes" | "History" | "Stashes" | "Conflicts" | "Graph" | "Reflog" | "PRs" | "Workflows";

export interface RepoStoreState {
  gitVersion: string | null;
  missingGit: boolean;
  loading: boolean;
  mutating: boolean;
  error: string | null;
  commitError: string | null;
  remoteStatus: string | null;

  activePath: string | null;
  snapshot: RepoSnapshotDto | null;
  status: StatusEntryDto[];
  stashes: StashEntryDto[];
  conflictedFiles: string[];
  identity: RepoIdentityDto | null;
  selectedConflictFile: ConflictFileDto | null;
  graph: CommitGraphPageDto | null;
  centerTab: CenterTab;

  clearError: () => void;
  setCenterTab: (tab: CenterTab) => void;

  init: () => Promise<void>;
  openRepository: (path: string) => Promise<void>;
  refresh: () => Promise<void>;
  clearRepository: () => void;

  selectFile: (path: string, staged: boolean) => Promise<void>;
  selectCommit: (commitId: string) => Promise<void>;
  selectCommitFile: (path: string) => Promise<void>;
  selectStash: (reference: string) => Promise<void>;
  loadMoreCommits: () => Promise<void>;
  selectConflictFile: (path: string) => Promise<void>;

  stageFile: (path: string) => Promise<void>;
  unstageFile: (path: string) => Promise<void>;
  stageAll: () => Promise<void>;
  unstageAll: () => Promise<void>;
  discardAll: () => Promise<void>;
  discardFile: (path: string, isUntracked: boolean) => Promise<void>;
  stageFolder: (paths: string[]) => Promise<void>;
  unstageFolder: (paths: string[]) => Promise<void>;

  initRepository: (path: string) => Promise<boolean>;
  cloneRepository: (url: string, destination: string) => Promise<boolean>;
  commit: (args: { subject: string; body: string; amend: boolean }) => Promise<boolean>;
  undoLastCommit: () => Promise<boolean>;

  mergeBranch: (name: string) => Promise<string | null>;
  mergeSquash: (name: string) => Promise<string | null>;
  cherryPickCommit: (id: string) => Promise<boolean>;
  revertCommit: (id: string) => Promise<boolean>;
  createWorktree: (target: string, branch: string) => Promise<boolean>;
  removeWorktree: (target: string, force?: boolean) => Promise<boolean>;
  createBranch: (name: string, opts?: { startPoint?: string | null; checkout?: boolean }) => Promise<boolean>;
  switchBranch: (name: string) => Promise<boolean>;
  deleteBranch: (name: string, force?: boolean) => Promise<boolean>;
  renameBranch: (oldName: string, newName: string) => Promise<boolean>;

  pushStash: (opts?: { message?: string | null; includeUntracked?: boolean }) => Promise<boolean>;
  applyStash: (ref: string) => Promise<boolean>;
  popStash: (ref: string) => Promise<boolean>;
  dropStash: (ref: string) => Promise<boolean>;
  stashToBranch: (branch: string, ref: string) => Promise<boolean>;

  fetch: () => Promise<string | null>;
  pull: () => Promise<string | null>;
  push: (setUpstream?: boolean) => Promise<string | null>;
  pushForceWithLease: (branch?: string | null) => Promise<string | null>;

  resolveConflictBlock: (path: string, blockIndex: number, choice: string) => Promise<void>;
  autoResolveAll: (strategy: string) => Promise<git.AutoResolveReportDto | null>;
  abortMerge: () => Promise<void>;
  continueRebase: () => Promise<void>;
  abortRebase: () => Promise<void>;
  startRebase: (target: string) => Promise<string | null>;
  skipRebase: () => Promise<string | null>;
  abortCherryPick: () => Promise<boolean>;
  abortRevert: () => Promise<boolean>;
  timeTravelTo: (id: string, mode: string) => Promise<boolean>;
  resetToCommit: (id: string, mode: string) => Promise<boolean>;

  applyIdentity: (args: {
    name: string;
    email: string;
    sshKeyPath?: string | null;
    signingKey?: string | null;
    signingFormat?: string | null;
  }) => Promise<boolean>;
  clearIdentity: () => Promise<boolean>;
  createTag: (name: string, opts?: { target?: string | null; message?: string | null }) => Promise<boolean>;
  deleteTag: (name: string) => Promise<boolean>;
  pushTag: (name: string) => Promise<string | null>;
  untrackAndIgnore: (path: string) => Promise<boolean>;
  purgePathFromHistory: (path: string, addToGitignore?: boolean) => Promise<string | null>;
  optimizeRepo: () => Promise<git.OptimizeReportDto | null>;
  cleanUntracked: () => Promise<string | null>;
  pruneRemoteBranches: () => Promise<string | null>;

  findLargeFiles: (limit?: number) => Promise<git.LargeFileEntryDto[]>;
  cleanUntrackedDryRun: () => Promise<string[]>;
  dispose: () => void;
}

let watchSeq = Date.now();
let activeWatchId: number | null = null;
let repoSeq = 0;

function extractError(e: unknown): { message: string; missingGit: boolean } {
  if (e && typeof e === "object" && "message" in e) {
    const be = e as git.BridgeError;
    return { message: String(be.message), missingGit: be.kind === "missing_git" };
  }
  return { message: String(e), missingGit: false };
}

async function stopWatcher() {
  const id = activeWatchId;
  activeWatchId = null;
  if (id !== null) await git.stopWatch(id).catch(() => {});
}

function startWatcher(path: string, onEvent: () => void) {
  const id = ++watchSeq;
  activeWatchId = id;
  git
    .watchRepo(path, id, () => {
      if (activeWatchId === id && useRepoStore.getState().activePath === path) onEvent();
    })
    .catch(() => {});
}

export const useRepoStore = create<RepoStoreState>()((set, get) => {
  const recordError = (e: unknown) => {
    const { message, missingGit } = extractError(e);
    set((s) => ({ error: message, missingGit: missingGit || s.missingGit }));
    return message;
  };

  /** Runs a repository mutation, guards concurrent mutations, and refreshes on success. */
  const mutate = async <R, F>(
    op: (repo: string) => Promise<R>,
    fallback: F,
    opts: { keepError?: boolean; refreshOnError?: boolean; status?: string } = {},
  ): Promise<R | F> => {
    const repo = get().activePath;
    if (repo === null || get().mutating) return fallback;
    set((s) => ({
      mutating: true,
      error: opts.keepError ? s.error : null,
      remoteStatus: opts.status ?? s.remoteStatus,
    }));
    try {
      const result = await op(repo);
      if (opts.status) set({ remoteStatus: String(result) });
      await get().refresh();
      return result;
    } catch (e) {
      recordError(e);
      if (opts.status) set({ remoteStatus: null });
      if (opts.refreshOnError) await get().refresh();
      return fallback;
    } finally {
      set({ mutating: false });
    }
  };

  const attempt = (op: (repo: string) => Promise<unknown>, opts?: { keepError?: boolean; refreshOnError?: boolean }) =>
    mutate(async (r) => (await op(r), true), false, opts);

  const query = async <R>(op: (repo: string) => Promise<R[]>): Promise<R[]> => {
    const repo = get().activePath;
    if (repo === null) return [];
    try {
      return await op(repo);
    } catch (e) {
      recordError(e);
      return [];
    }
  };

  const loadRepoData = (path: string) =>
    Promise.all([
      git.openRepo(path),
      git.loadStatus(path),
      git.listStashes(path),
      git.readRepoIdentity(path),
      git.loadConflictedFiles(path),
      git.loadCommitGraph(path, 250, 0),
    ]);

  return {
    gitVersion: null,
    missingGit: false,
    loading: false,
    mutating: false,
    error: null,
    commitError: null,
    remoteStatus: null,

    activePath: null,
    snapshot: null,
    status: [],
    stashes: [],
    conflictedFiles: [],
    identity: null,
    selectedConflictFile: null,
    graph: null,
    centerTab: "Changes",

    clearError: () => set({ error: null }),
    setCenterTab: (tab) => {
      if (get().centerTab !== tab) set({ centerTab: tab });
    },

    init: async () => {
      try {
        const gitVersion = await git.checkGitAvailable();
        set({ gitVersion, missingGit: false });
      } catch (e) {
        recordError(e);
      }
    },

    openRepository: async (path) => {
      const seq = ++repoSeq;
      useDiffStore.getState().resetSelection();
      set({ loading: true, error: null, commitError: null, activePath: path });
      await stopWatcher();

      try {
        const [snapshot, status, stashes, identity, conflictedFiles, graph] = await loadRepoData(path);
        if (seq !== repoSeq) return;
        const selectedConflictFile = conflictedFiles.length ? await git.loadConflictFile(path, conflictedFiles[0]) : null;
        if (seq !== repoSeq) return;

        set({ snapshot, status, stashes, identity, conflictedFiles, selectedConflictFile, graph, loading: false });
        startWatcher(path, () => void get().refresh());

        const first = status[0];
        if (first) await useDiffStore.getState().selectFile(path, first.path, first.isStaged && !first.isUnstaged, recordError);
        else if (graph.rows.length) await useDiffStore.getState().selectCommit(path, graph.rows[0].commit.id, recordError);
      } catch (e) {
        if (seq !== repoSeq) return;
        recordError(e);
        set({ loading: false });
      }
    },

    refresh: async () => {
      const path = get().activePath;
      if (path === null || get().loading) return;
      const seq = ++repoSeq;
      set({ loading: true, error: null });

      try {
        const [snapshot, status, stashes, identity, conflictedFiles, graph] = await loadRepoData(path);
        if (seq !== repoSeq) return;
        let selectedConflictFile: ConflictFileDto | null = null;
        if (conflictedFiles.length) {
          const prev = get().selectedConflictFile?.path;
          selectedConflictFile = await git.loadConflictFile(path, prev && conflictedFiles.includes(prev) ? prev : conflictedFiles[0]);
        }
        if (seq !== repoSeq) return;

        set({ snapshot, status, stashes, identity, conflictedFiles, selectedConflictFile, graph });
        await useDiffStore.getState().refreshSelectedFileDiff(path, status);
      } catch (e) {
        if (seq !== repoSeq) return;
        recordError(e);
      } finally {
        if (seq === repoSeq) set({ loading: false });
      }
    },

    clearRepository: () => {
      repoSeq++;
      void stopWatcher();
      useDiffStore.getState().resetSelection();
      set({
        activePath: null,
        snapshot: null,
        status: [],
        stashes: [],
        conflictedFiles: [],
        selectedConflictFile: null,
        graph: null,
        remoteStatus: null,
        error: null,
        commitError: null,
      });
    },

    selectFile: async (path, staged) => {
      const repo = get().activePath;
      if (repo !== null) await useDiffStore.getState().selectFile(repo, path, staged, recordError);
    },

    selectCommit: async (commitId) => {
      const repo = get().activePath;
      if (repo !== null) await useDiffStore.getState().selectCommit(repo, commitId, recordError);
    },

    selectCommitFile: async (path) => {
      const repo = get().activePath;
      if (repo !== null) await useDiffStore.getState().selectCommitFile(repo, path, recordError);
    },

    selectStash: async (reference) => {
      const repo = get().activePath;
      if (repo !== null) await useDiffStore.getState().selectStash(repo, reference, recordError);
    },

    loadMoreCommits: async () => {
      const repo = get().activePath;
      const current = get().graph;
      if (repo === null || current === null || !current.hasMore || get().loading) return;
      const seq = repoSeq;
      set({ loading: true });
      try {
        const next = await git.loadCommitGraph(repo, 250, current.rows.length);
        if (seq !== repoSeq) return;
        set({
          graph: {
            rows: [...current.rows, ...next.rows],
            maxLanes: Math.max(next.maxLanes, current.maxLanes),
            hasMore: next.hasMore,
          },
        });
      } catch (e) {
        if (seq === repoSeq) recordError(e);
      } finally {
        if (seq === repoSeq) set({ loading: false });
      }
    },

    selectConflictFile: async (path) => {
      const repo = get().activePath;
      if (repo === null) return;
      try {
        const selectedConflictFile = await git.loadConflictFile(repo, path);
        set({ selectedConflictFile });
      } catch (e) {
        recordError(e);
      }
    },

    stageFile: async (path) => void (await attempt((r) => git.stageFile(r, path), { keepError: true })),
    unstageFile: async (path) => void (await attempt((r) => git.unstageFile(r, path), { keepError: true })),
    stageAll: async () => void (await attempt((r) => git.stageAll(r), { keepError: true })),
    unstageAll: async () => void (await attempt((r) => git.unstageAll(r), { keepError: true })),
    discardAll: async () => void (await attempt((r) => git.discardAll(r), { keepError: true })),
    discardFile: async (path, isUntracked) => void (await attempt((r) => git.discardFile(r, path, isUntracked), { keepError: true })),
    stageFolder: async (paths) => {
      if (paths.length) await attempt((r) => git.stageFiles(r, paths), { keepError: true });
    },
    unstageFolder: async (paths) => {
      if (paths.length) await attempt((r) => git.unstageFiles(r, paths), { keepError: true });
    },

    initRepository: async (path) => {
      if (get().mutating) return false;
      set({ mutating: true, error: null });
      try {
        await git.initRepo(path);
        return true;
      } catch (e) {
        recordError(e);
        return false;
      } finally {
        set({ mutating: false });
      }
    },

    cloneRepository: async (url, destination) => {
      if (get().mutating) return false;
      set({ mutating: true, error: null, remoteStatus: "Cloning…" });
      try {
        await git.cloneRepo(url, destination);
        return true;
      } catch (e) {
        recordError(e);
        return false;
      } finally {
        set({ remoteStatus: null, mutating: false });
      }
    },

    commit: async ({ subject, body, amend }) => {
      const repo = get().activePath;
      if (repo === null || get().mutating) return false;
      const trimmed = subject.trim();
      if (!trimmed) {
        set({ commitError: "Commit subject cannot be empty." });
        return false;
      }
      set({ mutating: true, commitError: null });
      try {
        await git.commitChanges(repo, trimmed, body, amend);
        await get().refresh();
        return true;
      } catch (e) {
        const { message, missingGit } = extractError(e);
        set((s) => ({ commitError: message, missingGit: missingGit || s.missingGit }));
        return false;
      } finally {
        set({ mutating: false });
      }
    },

    undoLastCommit: () => {
      if (get().activePath !== null && !get().mutating) set({ commitError: null });
      return attempt((r) => git.undoLastCommit(r));
    },

    mergeBranch: (name) => mutate(async (r) => (await git.mergeBranch(r, name)) || `Merged ${name}`, null),
    mergeSquash: (name) => mutate((r) => git.mergeSquash(r, name), null, { refreshOnError: true }),
    cherryPickCommit: (id) => attempt((r) => git.cherryPickCommit(r, id)),
    revertCommit: (id) => attempt((r) => git.revertCommit(r, id)),
    createWorktree: (target, branch) => attempt((r) => git.createWorktree(r, target, branch)),
    removeWorktree: (target, force = false) => attempt((r) => git.removeWorktree(r, target, force)),
    createBranch: (name, { startPoint = null, checkout = true } = {}) => attempt((r) => git.createBranch(r, name, startPoint, checkout)),
    switchBranch: (name) => attempt((r) => git.switchBranch(r, name)),
    deleteBranch: (name, force = false) => attempt((r) => git.deleteBranch(r, name, force)),
    renameBranch: (oldName, newName) => attempt((r) => git.renameBranch(r, oldName, newName)),

    pushStash: ({ message = null, includeUntracked = true } = {}) => attempt((r) => git.pushStash(r, message, includeUntracked)),
    applyStash: (ref) => attempt((r) => git.applyStash(r, ref)),
    popStash: (ref) => attempt((r) => git.popStash(r, ref)),
    dropStash: (ref) => attempt((r) => git.dropStash(r, ref)),
    stashToBranch: (branch, ref) => attempt((r) => git.stashToBranch(r, branch, ref), { refreshOnError: true }),

    fetch: () => mutate((r) => git.fetchRemote(r, null), null, { status: "Fetching…" }),
    pull: () => mutate((r) => git.pullRemote(r), null, { status: "Pulling…" }),
    push: (setUpstream = false) =>
      mutate((r) => git.pushRemote(r, setUpstream, get().snapshot?.info.headName ?? null), null, { status: "Pushing…" }),
    pushForceWithLease: (branch = null) => mutate((r) => git.pushForceWithLease(r, branch), null),

    resolveConflictBlock: async (path, blockIndex, choice) =>
      void (await attempt((r) => git.resolveConflictBlock(r, path, blockIndex, choice))),
    autoResolveAll: (strategy) => mutate((r) => git.autoResolveConflicts(r, strategy), null),
    abortMerge: async () => void (await attempt((r) => git.abortMerge(r))),
    continueRebase: async () => void (await attempt((r) => git.continueRebase(r))),
    abortRebase: async () => void (await attempt((r) => git.abortRebase(r))),
    startRebase: (target) => mutate((r) => git.startRebase(r, target), null, { refreshOnError: true }),
    skipRebase: () => mutate((r) => git.skipRebase(r), null, { refreshOnError: true }),
    abortCherryPick: () => attempt((r) => git.abortCherryPick(r)),
    abortRevert: () => attempt((r) => git.abortRevert(r)),
    timeTravelTo: (id, mode) => attempt((r) => git.timeTravelTo(r, id, mode)),
    resetToCommit: (id, mode) => attempt((r) => git.resetToCommit(r, id, mode)),

    applyIdentity: ({ name, email, sshKeyPath = null, signingKey = null, signingFormat = null }) => {
      const key = sshKeyPath?.trim() || null;
      const sig = signingKey?.trim() || null;
      const fmt = sig ? signingFormat?.trim() || "openpgp" : null;
      return attempt((r) => git.applyRepoIdentity(r, name, email, key, sig, fmt));
    },

    clearIdentity: () => attempt((r) => git.clearRepoIdentity(r)),

    createTag: (name, { target = null, message = null } = {}) => attempt((r) => git.createTag(r, name, target, message)),
    deleteTag: (name) => attempt((r) => git.deleteTag(r, name)),
    pushTag: (name) => mutate((r) => git.pushTag(r, name), null),
    untrackAndIgnore: (path) => attempt((r) => git.untrackAndIgnore(r, path)),
    purgePathFromHistory: (path, addToGitignore = true) => mutate((r) => git.purgePathFromHistory(r, path, addToGitignore), null),
    optimizeRepo: () => mutate((r) => git.optimizeRepo(r), null),
    cleanUntracked: () => mutate((r) => git.cleanUntracked(r), null),
    pruneRemoteBranches: () => mutate((r) => git.pruneRemoteBranches(r), null),

    findLargeFiles: (limit = 20) => query((r) => git.findLargeFiles(r, limit)),
    cleanUntrackedDryRun: () => query((r) => git.cleanUntrackedDryRun(r)),

    dispose: () => {
      void stopWatcher();
    },
  };
});
