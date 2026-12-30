import type { CommitFileEntryDto, CommitGraphPageDto, ConflictFileDto, DiffResultDto, ReflogEntryDto, RepoIdentityDto, RepoSnapshotDto, SignatureInfoDto, StashEntryDto, StatusEntryDto } from "@/ipc/git";
import { Notifier } from "@/shared/lib/store";

import * as git from "@/ipc/git";

export type CenterTab = "Changes" | "Graph" | "Conflicts" | "Reflog" | (string & {});

/** Wraps the Git commands and the debounced file watcher. */
export class RepoController extends Notifier {
  gitVersion: string | null = null;
  missingGit = false;
  loading = false;
  mutating = false;
  error: string | null = null;
  commitError: string | null = null;

  activePath: string | null = null;
  snapshot: RepoSnapshotDto | null = null;
  status: StatusEntryDto[] = [];
  stashes: StashEntryDto[] = [];
  reflog: ReflogEntryDto[] = [];
  conflictedFiles: string[] = [];
  identity: RepoIdentityDto | null = null;
  selectedConflictFile: ConflictFileDto | null = null;
  selectedCommitSignature: SignatureInfoDto | null = null;
  graph: CommitGraphPageDto | null = null;
  remoteStatus: string | null = null;

  centerTab: CenterTab = "Changes";
  selectedFilePath: string | null = null;
  selectedFileStaged = false;
  selectedCommitId: string | null = null;
  commitFiles: CommitFileEntryDto[] = [];
  selectedCommitFilePath: string | null = null;
  currentDiff: DiffResultDto | null = null;
  diffLoading = false;

  private watchSeq = Date.now();
  private activeWatchId: number | null = null;

  private formatError(e: unknown): string {
    if (e && typeof e === "object" && "message" in e) {
      if ((e as git.BridgeError).kind === "missing_git") this.missingGit = true;
      return String((e as git.BridgeError).message);
    }
    return String(e);
  }

  async init() {
    try {
      this.gitVersion = await git.checkGitAvailable();
      this.missingGit = false;
    } catch (e) {
      this.error = this.formatError(e);
    }
    this.notify();
  }

  async openRepository(path: string) {
    this.loading = true;
    this.error = null;
    this.commitError = null;
    this.selectedFilePath = null;
    this.selectedCommitId = null;
    this.commitFiles = [];
    this.selectedCommitFilePath = null;
    this.currentDiff = null;
    this.activePath = path;
    this.notify();

    await this.stopWatcher();

    try {
      this.snapshot = await git.openRepo(path);
      const st = await git.loadStatus(path);
      this.status = st;
      this.stashes = await git.listStashes(path);
      this.reflog = await git.loadReflog(path, 100);
      this.identity = await git.readRepoIdentity(path);
      const cf = await git.loadConflictedFiles(path);
      this.conflictedFiles = cf;
      this.selectedConflictFile = cf.length ? await git.loadConflictFile(path, cf[0]) : null;
      const gr = await git.loadCommitGraph(path, 250, 0);
      this.graph = gr;
      this.startWatcher(path);

      // Auto-select first changed file if any.
      const first = st[0];
      if (first) await this.selectFile(first.path, first.isStaged && !first.isUnstaged);
      else if (gr.rows.length) await this.selectCommit(gr.rows[0].commit.id);
    } catch (e) {
      this.error = this.formatError(e);
    } finally {
      this.loading = false;
      this.notify();
    }
  }

  async refresh() {
    const path = this.activePath;
    if (path === null || this.loading) return;
    this.loading = true;
    this.error = null;
    this.notify();

    try {
      const snap = await git.openRepo(path);
      const st = await git.loadStatus(path);
      const sh = await git.listStashes(path);
      const rl = await git.loadReflog(path, 100);
      const id = await git.readRepoIdentity(path);
      const cf = await git.loadConflictedFiles(path);
      const gr = await git.loadCommitGraph(path, 250, 0);
      this.snapshot = snap;
      this.status = st;
      this.stashes = sh;
      this.reflog = rl;
      this.identity = id;
      this.conflictedFiles = cf;
      if (cf.length) {
        const prev = this.selectedConflictFile?.path;
        this.selectedConflictFile = await git.loadConflictFile(path, prev && cf.includes(prev) ? prev : cf[0]);
      } else {
        this.selectedConflictFile = null;
      }
      this.graph = gr;
      if (this.selectedFilePath !== null) {
        if (st.some((e) => e.path === this.selectedFilePath)) {
          this.currentDiff = await git.loadDiff(path, this.selectedFilePath, this.selectedFileStaged);
        } else {
          this.selectedFilePath = null;
          this.currentDiff = null;
        }
      }
    } catch (e) {
      this.error = this.formatError(e);
    } finally {
      this.loading = false;
      this.notify();
    }
  }

  clearRepository() {
    void this.stopWatcher();
    this.activePath = null;
    this.snapshot = null;
    this.status = [];
    this.stashes = [];
    this.graph = null;
    this.remoteStatus = null;
    this.selectedFilePath = null;
    this.selectedCommitId = null;
    this.commitFiles = [];
    this.selectedCommitFilePath = null;
    this.currentDiff = null;
    this.error = null;
    this.commitError = null;
    this.notify();
  }

  setCenterTab(tab: CenterTab) {
    if (this.centerTab === tab) return;
    this.centerTab = tab;
    this.notify();
  }

  private async loadingDiff(load: () => Promise<void>) {
    this.diffLoading = true;
    this.notify();
    try {
      await load();
    } catch (e) {
      this.error = this.formatError(e);
      this.currentDiff = null;
    } finally {
      this.diffLoading = false;
      this.notify();
    }
  }

  async selectFile(path: string, staged: boolean) {
    const repo = this.activePath;
    if (repo === null) return;
    this.selectedFilePath = path;
    this.selectedFileStaged = staged;
    this.selectedCommitId = null;
    this.commitFiles = [];
    this.selectedCommitFilePath = null;
    await this.loadingDiff(async () => {
      this.currentDiff = await git.loadDiff(repo, path, staged);
    });
  }

  async selectCommit(commitId: string) {
    const repo = this.activePath;
    if (repo === null) return;
    this.selectedCommitId = commitId;
    this.selectedFilePath = null;
    this.selectedCommitFilePath = null;
    this.commitFiles = [];
    await this.loadingDiff(async () => {
      const files = await git.loadCommitFiles(repo, commitId);
      this.commitFiles = files;
      this.selectedCommitSignature = await git.loadCommitSignature(repo, commitId);
      if (files.length) {
        this.selectedCommitFilePath = files[0].path;
        this.currentDiff = await git.loadCommitFileDiff(repo, commitId, files[0].path);
      } else {
        this.currentDiff = await git.loadCommitDiff(repo, commitId);
      }
    });
  }

  async selectCommitFile(path: string) {
    const repo = this.activePath;
    const cid = this.selectedCommitId;
    if (repo === null || cid === null) return;
    this.selectedCommitFilePath = path;
    await this.loadingDiff(async () => {
      this.currentDiff = await git.loadCommitFileDiff(repo, cid, path);
    });
  }

  async selectStash(reference: string) {
    const repo = this.activePath;
    if (repo === null) return;
    this.selectedCommitId = null;
    this.selectedFilePath = null;
    this.selectedCommitFilePath = null;
    this.commitFiles = [];
    await this.loadingDiff(async () => {
      this.currentDiff = await git.loadStashDiff(repo, reference);
    });
  }

  async loadMoreCommits() {
    const repo = this.activePath;
    const current = this.graph;
    if (repo === null || current === null || !current.hasMore || this.loading) return;
    this.loading = true;
    this.notify();
    try {
      const next = await git.loadCommitGraph(repo, 250, current.rows.length);
      this.graph = {
        rows: [...current.rows, ...next.rows],
        maxLanes: Math.max(next.maxLanes, current.maxLanes),
        hasMore: next.hasMore,
      };
    } catch (e) {
      this.error = this.formatError(e);
    } finally {
      this.loading = false;
      this.notify();
    }
  }

  /**
   * Runs one repository mutation: ignores it while another is running, refreshes on success,
   * and returns `fallback` on failure.
   */
  private async mutate<R, F>(
    op: (repo: string) => Promise<R>,
    fallback: F,
    opts: { keepError?: boolean; refreshOnError?: boolean; status?: string } = {},
  ): Promise<R | F> {
    const repo = this.activePath;
    if (repo === null || this.mutating) return fallback;
    this.mutating = true;
    if (!opts.keepError) this.error = null;
    if (opts.status) this.remoteStatus = opts.status;
    this.notify();
    try {
      const result = await op(repo);
      if (opts.status) this.remoteStatus = String(result);
      await this.refresh();
      return result;
    } catch (e) {
      this.error = this.formatError(e);
      if (opts.status) this.remoteStatus = null;
      if (opts.refreshOnError) await this.refresh();
      return fallback;
    } finally {
      this.mutating = false;
      this.notify();
    }
  }

  private async attempt(op: (repo: string) => Promise<unknown>, opts?: { keepError?: boolean; refreshOnError?: boolean }) {
    return this.mutate(async (r) => (await op(r), true), false, opts);
  }

  stageFile = async (path: string) => void (await this.attempt((r) => git.stageFile(r, path), { keepError: true }));
  unstageFile = async (path: string) => void (await this.attempt((r) => git.unstageFile(r, path), { keepError: true }));
  stageAll = async () => void (await this.attempt((r) => git.stageAll(r), { keepError: true }));
  unstageAll = async () => void (await this.attempt((r) => git.unstageAll(r), { keepError: true }));
  discardAll = async () => void (await this.attempt((r) => git.discardAll(r), { keepError: true }));
  discardFile = async (path: string, isUntracked: boolean) =>
    void (await this.attempt((r) => git.discardFile(r, path, isUntracked), { keepError: true }));
  stageFolder = async (paths: string[]) => {
    if (paths.length) await this.attempt((r) => git.stageFiles(r, paths), { keepError: true });
  };
  unstageFolder = async (paths: string[]) => {
    if (paths.length) await this.attempt((r) => git.unstageFiles(r, paths), { keepError: true });
  };

  async initRepository(path: string): Promise<boolean> {
    if (this.mutating) return false;
    this.mutating = true;
    this.error = null;
    this.notify();
    try {
      await git.initRepo(path);
      return true;
    } catch (e) {
      this.error = this.formatError(e);
      return false;
    } finally {
      this.mutating = false;
      this.notify();
    }
  }

  async cloneRepository(url: string, destination: string): Promise<boolean> {
    if (this.mutating) return false;
    this.mutating = true;
    this.error = null;
    this.remoteStatus = "Cloning…";
    this.notify();
    try {
      await git.cloneRepo(url, destination);
      return true;
    } catch (e) {
      this.error = this.formatError(e);
      return false;
    } finally {
      this.remoteStatus = null;
      this.mutating = false;
      this.notify();
    }
  }

  async commit({ subject, body, amend }: { subject: string; body: string; amend: boolean }): Promise<boolean> {
    const repo = this.activePath;
    if (repo === null || this.mutating) return false;
    const trimmed = subject.trim();
    if (!trimmed) {
      this.commitError = "Commit subject cannot be empty.";
      this.notify();
      return false;
    }
    this.mutating = true;
    this.commitError = null;
    this.notify();
    try {
      await git.commitChanges(repo, trimmed, body, amend);
      await this.refresh();
      return true;
    } catch (e) {
      this.commitError = this.formatError(e);
      return false;
    } finally {
      this.mutating = false;
      this.notify();
    }
  }

  undoLastCommit = () => {
    if (this.activePath !== null && !this.mutating) this.commitError = null;
    return this.attempt((r) => git.undoLastCommit(r));
  };

  mergeBranch = (name: string) =>
    this.mutate(async (r) => (await git.mergeBranch(r, name)) || `Merged ${name}`, null);
  mergeSquash = (name: string) => this.mutate((r) => git.mergeSquash(r, name), null, { refreshOnError: true });
  cherryPickCommit = (id: string) => this.attempt((r) => git.cherryPickCommit(r, id));
  revertCommit = (id: string) => this.attempt((r) => git.revertCommit(r, id));
  createWorktree = (target: string, branch: string) => this.attempt((r) => git.createWorktree(r, target, branch));
  removeWorktree = (target: string, force = false) => this.attempt((r) => git.removeWorktree(r, target, force));
  createBranch = (name: string, { startPoint = null, checkout = true }: { startPoint?: string | null; checkout?: boolean } = {}) =>
    this.attempt((r) => git.createBranch(r, name, startPoint, checkout));
  switchBranch = (name: string) => this.attempt((r) => git.switchBranch(r, name));
  deleteBranch = (name: string, force = false) => this.attempt((r) => git.deleteBranch(r, name, force));
  renameBranch = (oldName: string, newName: string) => this.attempt((r) => git.renameBranch(r, oldName, newName));
  pushStash = ({ message = null, includeUntracked = true }: { message?: string | null; includeUntracked?: boolean } = {}) =>
    this.attempt((r) => git.pushStash(r, message, includeUntracked));
  applyStash = (ref: string) => this.attempt((r) => git.applyStash(r, ref));
  popStash = (ref: string) => this.attempt((r) => git.popStash(r, ref));
  dropStash = (ref: string) => this.attempt((r) => git.dropStash(r, ref));
  stashToBranch = (branch: string, ref: string) =>
    this.attempt((r) => git.stashToBranch(r, branch, ref), { refreshOnError: true });

  fetch = () => this.mutate((r) => git.fetchRemote(r, null), null, { status: "Fetching…" });
  pull = () => this.mutate((r) => git.pullRemote(r), null, { status: "Pulling…" });
  push = (setUpstream = false) =>
    this.mutate((r) => git.pushRemote(r, setUpstream, this.snapshot?.info.headName ?? null), null, { status: "Pushing…" });
  pushForceWithLease = (branch: string | null = null) => this.mutate((r) => git.pushForceWithLease(r, branch), null);

  async selectConflictFile(path: string) {
    const repo = this.activePath;
    if (repo === null) return;
    try {
      this.selectedConflictFile = await git.loadConflictFile(repo, path);
    } catch (e) {
      this.error = this.formatError(e);
    }
    this.notify();
  }

  resolveConflictBlock = async (path: string, blockIndex: number, choice: string) =>
    void (await this.attempt((r) => git.resolveConflictBlock(r, path, blockIndex, choice)));
  autoResolveAll = (strategy: string) => this.mutate((r) => git.autoResolveConflicts(r, strategy), null);
  abortMerge = async () => void (await this.attempt((r) => git.abortMerge(r)));
  continueRebase = async () => void (await this.attempt((r) => git.continueRebase(r)));
  abortRebase = async () => void (await this.attempt((r) => git.abortRebase(r)));
  startRebase = (target: string) => this.mutate((r) => git.startRebase(r, target), null, { refreshOnError: true });
  skipRebase = () => this.mutate((r) => git.skipRebase(r), null, { refreshOnError: true });
  abortCherryPick = () => this.attempt((r) => git.abortCherryPick(r));
  abortRevert = () => this.attempt((r) => git.abortRevert(r));
  timeTravelTo = (id: string, mode: string) => this.attempt((r) => git.timeTravelTo(r, id, mode));
  resetToCommit = (id: string, mode: string) => this.attempt((r) => git.resetToCommit(r, id, mode));

  applyIdentity({ name, email, sshKeyPath = null }: { name: string; email: string; sshKeyPath?: string | null }) {
    const key = sshKeyPath?.trim() || null;
    return this.attempt((r) => git.applyRepoIdentity(r, name, email, key));
  }

  createTag = (name: string, { target = null, message = null }: { target?: string | null; message?: string | null } = {}) =>
    this.attempt((r) => git.createTag(r, name, target, message));
  deleteTag = (name: string) => this.attempt((r) => git.deleteTag(r, name));
  pushTag = (name: string) => this.mutate((r) => git.pushTag(r, name), null);
  untrackAndIgnore = (path: string) => this.attempt((r) => git.untrackAndIgnore(r, path));
  purgePathFromHistory = (path: string, addToGitignore = true) =>
    this.mutate((r) => git.purgePathFromHistory(r, path, addToGitignore), null);
  optimizeRepo = () => this.mutate((r) => git.optimizeRepo(r), null);
  cleanUntracked = () => this.mutate((r) => git.cleanUntracked(r), null);
  pruneRemoteBranches = () => this.mutate((r) => git.pruneRemoteBranches(r), null);

  private async query<R>(op: (repo: string) => Promise<R[]>): Promise<R[]> {
    const repo = this.activePath;
    if (repo === null) return [];
    try {
      return await op(repo);
    } catch (e) {
      this.error = this.formatError(e);
      this.notify();
      return [];
    }
  }
  findLargeFiles = (limit = 20) => this.query((r) => git.findLargeFiles(r, limit));
  cleanUntrackedDryRun = () => this.query((r) => git.cleanUntrackedDryRun(r));

  private startWatcher(path: string) {
    const id = ++this.watchSeq;
    this.activeWatchId = id;
    git
      .watchRepo(path, id, () => {
        if (this.activeWatchId === id && this.activePath === path) void this.refresh();
      })
      .catch(() => {});
  }

  private async stopWatcher() {
    const id = this.activeWatchId;
    this.activeWatchId = null;
    if (id !== null) await git.stopWatch(id).catch(() => {});
  }

  dispose() {
    void this.stopWatcher();
  }
}
