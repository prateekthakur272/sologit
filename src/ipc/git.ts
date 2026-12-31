import { Channel, invoke } from "@tauri-apps/api/core";

// Typed wrappers over the Tauri commands in src-tauri/src/commands.

export interface BridgeError {
  kind: string;
  message: string;
  detail: string | null;
}

export interface RepoInfoDto {
  path: string;
  workdir: string;
  name: string;
  headName: string;
  headCommit: string | null;
  isDetached: boolean;
  isEmpty: boolean;
  isWorktree: boolean;
  isBare: boolean;
}

export interface BranchInfoDto {
  name: string;
  fullName: string;
  targetId: string;
  isRemote: boolean;
  isCurrent: boolean;
}

export interface TagInfoDto {
  name: string;
  targetId: string;
}

export interface WorktreeInfoDto {
  path: string;
  branch: string | null;
  headId: string | null;
  isMain: boolean;
  isBare: boolean;
  isDetached: boolean;
}

export interface RefInfoDto {
  fullName: string;
  shortName: string;
  targetId: string;
  kind: string;
}

export interface RepoSnapshotDto {
  info: RepoInfoDto;
  branches: BranchInfoDto[];
  tags: TagInfoDto[];
  worktrees: WorktreeInfoDto[];
  refs: RefInfoDto[];
  stagedCount: number;
  unstagedCount: number;
  ahead: number;
  behind: number;
}

export interface CommitFileEntryDto {
  path: string;
  status: string;
}

export interface StatusEntryDto {
  path: string;
  oldPath: string | null;
  stagedStatus: string | null;
  unstagedStatus: string | null;
  isStaged: boolean;
  isUnstaged: boolean;
  nonUtf8Path: boolean;
}

export interface CommitSummaryDto {
  id: string;
  shortId: string;
  subject: string;
  body: string;
  authorName: string;
  authorEmail: string;
  timestampSecs: number;
  relativeTime: string;
  parentIds: string[];
  refs: string[];
}

export interface GraphEdgeDto {
  fromLane: number;
  toLane: number;
  colorIndex: number;
  isPassThrough: boolean;
  isOutgoing: boolean;
  isIncoming: boolean;
}

export interface GraphRowDto {
  commit: CommitSummaryDto;
  lane: number;
  colorIndex: number;
  activeLanes: number;
  edges: GraphEdgeDto[];
}

export interface CommitGraphPageDto {
  rows: GraphRowDto[];
  maxLanes: number;
  hasMore: boolean;
}

export interface DiffLineDto {
  kind: string;
  content: string;
  oldLine: number | null;
  newLine: number | null;
}

export interface DiffHunkDto {
  header: string;
  oldStart: number;
  oldCount: number;
  newStart: number;
  newCount: number;
  lines: DiffLineDto[];
}

export interface DiffResultDto {
  path: string;
  oldPath: string | null;
  hunks: DiffHunkDto[];
  isBinary: boolean;
  isTooLarge: boolean;
  additions: number;
  deletions: number;
}

export interface CommitResultDto {
  commitId: string;
  shortId: string;
  summary: string;
}

export interface StashEntryDto {
  index: number;
  reference: string;
  commitId: string;
  message: string;
  timestampSecs: number;
  relativeTime: string;
}

export interface ConflictBlockDto {
  index: number;
  oursLabel: string;
  theirsLabel: string;
  ours: string;
  base: string | null;
  theirs: string;
  startLine: number;
  endLine: number;
}

export interface ConflictFileDto {
  path: string;
  blocks: ConflictBlockDto[];
  content: string;
}

export interface AutoResolveReportDto {
  resolvedFiles: string[];
  remainingFiles: string[];
  blocksResolved: number;
}

export interface BlameLineDto {
  lineNumber: number;
  commitId: string;
  shortId: string;
  author: string;
  summary: string;
  timestampSecs: number;
  content: string;
}

export interface SignatureInfoDto {
  status: string;
  signer: string;
  keyId: string;
}

export interface ReflogEntryDto {
  commitId: string;
  shortId: string;
  selector: string;
  action: string;
  timestampSecs: number;
  relativeTime: string;
}

export interface RepoIdentityDto {
  name: string;
  email: string;
  sshCommand: string;
  signingKey: string;
  gpgFormat: string;
  gpgSign: boolean;
  isLocal: boolean;
}

export interface RepoSummaryDto {
  path: string;
  branch: string;
  staged: number;
  unstaged: number;
  ahead: number;
  behind: number;
  missing: boolean;
}

export interface LargeFileEntryDto {
  path: string;
  sizeBytes: number;
  oid: string;
}

export interface OptimizeReportDto {
  beforeSummary: string;
  afterSummary: string;
}

export interface WatchEventDto {
  repoPath: string;
  reason: string;
  timestampMs: number;
}

export const checkGitAvailable = () => invoke<string>("check_git_available");

export const openRepo = (path: string) => invoke<RepoSnapshotDto>("open_repo", { path });

export const loadCommitGraph = (repoPath: string, maxCount: number, skip: number) =>
  invoke<CommitGraphPageDto>("load_commit_graph", { repoPath, maxCount, skip });

export const loadStatus = (repoPath: string) => invoke<StatusEntryDto[]>("load_status", { repoPath });

export const loadDiff = (repoPath: string, path: string, staged: boolean) => invoke<DiffResultDto>("load_diff", { repoPath, path, staged });

export const loadCommitDiff = (repoPath: string, commitId: string) => invoke<DiffResultDto>("load_commit_diff", { repoPath, commitId });

export const stageFile = (repoPath: string, path: string) => invoke<void>("stage_file", { repoPath, path });

export const unstageFile = (repoPath: string, path: string) => invoke<void>("unstage_file", { repoPath, path });

export const stageAll = (repoPath: string) => invoke<void>("stage_all", { repoPath });

export const unstageAll = (repoPath: string) => invoke<void>("unstage_all", { repoPath });

export const commitChanges = (repoPath: string, subject: string, body: string, amend: boolean) =>
  invoke<CommitResultDto>("commit_changes", { repoPath, subject, body, amend });

export const stopWatch = (watchId: number) => invoke<void>("stop_watch", { watchId });

export const discardFile = (repoPath: string, path: string, isUntracked: boolean) =>
  invoke<void>("discard_file", { repoPath, path, isUntracked });

export const createBranch = (repoPath: string, name: string, startPoint: string | null, checkout: boolean) =>
  invoke<void>("create_branch", { repoPath, name, startPoint, checkout });

export const switchBranch = (repoPath: string, name: string) => invoke<void>("switch_branch", { repoPath, name });

export const deleteBranch = (repoPath: string, name: string, force: boolean) => invoke<void>("delete_branch", { repoPath, name, force });

export const listStashes = (repoPath: string) => invoke<StashEntryDto[]>("list_stashes", { repoPath });

export const pushStash = (repoPath: string, message: string | null, includeUntracked: boolean) =>
  invoke<void>("push_stash", { repoPath, message, includeUntracked });

export const applyStash = (repoPath: string, reference: string) => invoke<void>("apply_stash", { repoPath, reference });

export const popStash = (repoPath: string, reference: string) => invoke<void>("pop_stash", { repoPath, reference });

export const dropStash = (repoPath: string, reference: string) => invoke<void>("drop_stash", { repoPath, reference });

export const fetchRemote = (repoPath: string, remote: string | null) => invoke<string>("fetch_remote", { repoPath, remote });

export const pullRemote = (repoPath: string) => invoke<string>("pull_remote", { repoPath });

export const pushRemote = (repoPath: string, setUpstream: boolean, branch: string | null) =>
  invoke<string>("push_remote", { repoPath, setUpstream, branch });

export const stageFiles = (repoPath: string, paths: string[]) => invoke<void>("stage_files", { repoPath, paths });

export const unstageFiles = (repoPath: string, paths: string[]) => invoke<void>("unstage_files", { repoPath, paths });

export const undoLastCommit = (repoPath: string) => invoke<void>("undo_last_commit", { repoPath });

export const loadStashDiff = (repoPath: string, reference: string) => invoke<DiffResultDto>("load_stash_diff", { repoPath, reference });

export const loadCommitFiles = (repoPath: string, commitId: string) =>
  invoke<CommitFileEntryDto[]>("load_commit_files", { repoPath, commitId });

export const loadCommitFileDiff = (repoPath: string, commitId: string, path: string) =>
  invoke<DiffResultDto>("load_commit_file_diff", { repoPath, commitId, path });

export const discardAll = (repoPath: string) => invoke<void>("discard_all", { repoPath });

export const initRepo = (path: string) => invoke<void>("init_repo", { path });

export const cloneRepo = (url: string, destination: string) => invoke<void>("clone_repo", { url, destination });

export const mergeBranch = (repoPath: string, name: string) => invoke<string>("merge_branch", { repoPath, name });

export const cherryPickCommit = (repoPath: string, commitId: string) => invoke<void>("cherry_pick_commit", { repoPath, commitId });

export const revertCommit = (repoPath: string, commitId: string) => invoke<void>("revert_commit", { repoPath, commitId });

export const createWorktree = (repoPath: string, targetPath: string, branch: string) =>
  invoke<void>("create_worktree", { repoPath, targetPath, branch });

export const removeWorktree = (repoPath: string, targetPath: string, force: boolean) =>
  invoke<void>("remove_worktree", { repoPath, targetPath, force });

export const loadConflictedFiles = (repoPath: string) => invoke<string[]>("load_conflicted_files", { repoPath });

export const loadConflictFile = (repoPath: string, path: string) => invoke<ConflictFileDto>("load_conflict_file", { repoPath, path });

export const resolveConflictFile = (repoPath: string, path: string, strategy: string) =>
  invoke<number>("resolve_conflict_file", { repoPath, path, strategy });

export const resolveConflictBlock = (repoPath: string, path: string, blockIndex: number, choice: string) =>
  invoke<number>("resolve_conflict_block", { repoPath, path, blockIndex, choice });

export const autoResolveConflicts = (repoPath: string, strategy: string) =>
  invoke<AutoResolveReportDto>("auto_resolve_conflicts", { repoPath, strategy });

export const loadFileBlame = (repoPath: string, path: string) => invoke<BlameLineDto[]>("load_file_blame", { repoPath, path });

export const loadCommitSignature = (repoPath: string, commitId: string) =>
  invoke<SignatureInfoDto>("load_commit_signature", { repoPath, commitId });

export const startRebase = (repoPath: string, targetRef: string) => invoke<string>("start_rebase", { repoPath, targetRef });

export const continueRebase = (repoPath: string) => invoke<string>("continue_rebase", { repoPath });

export const abortRebase = (repoPath: string) => invoke<void>("abort_rebase", { repoPath });

export const skipRebase = (repoPath: string) => invoke<string>("skip_rebase", { repoPath });

export const abortMerge = (repoPath: string) => invoke<void>("abort_merge", { repoPath });

export const applyHunkPatch = (repoPath: string, patch: string, cached: boolean, reverse: boolean) =>
  invoke<void>("apply_hunk_patch", { repoPath, patch, cached, reverse });

export const loadReflog = (repoPath: string, maxCount: number) => invoke<ReflogEntryDto[]>("load_reflog", { repoPath, maxCount });

export const timeTravelTo = (repoPath: string, commitId: string, mode: string) =>
  invoke<void>("time_travel_to", { repoPath, commitId, mode });

export const readRepoIdentity = (repoPath: string) => invoke<RepoIdentityDto>("read_repo_identity", { repoPath });

export const applyRepoIdentity = (
  repoPath: string,
  name: string,
  email: string,
  sshKeyPath: string | null,
  signingKey: string | null = null,
  signingFormat: string | null = null,
) => invoke<void>("apply_repo_identity", { repoPath, name, email, sshKeyPath, signingKey, signingFormat });

export const clearRepoIdentity = (repoPath: string) => invoke<void>("clear_repo_identity", { repoPath });

export const checkKeyFile = (path: string) => invoke<boolean>("check_key_file", { path });

export const readReposSummary = (paths: string[]) => invoke<RepoSummaryDto[]>("read_repos_summary", { paths });

export const renameBranch = (repoPath: string, oldName: string, newName: string) =>
  invoke<void>("rename_branch", { repoPath, oldName, newName });

export const mergeSquash = (repoPath: string, name: string) => invoke<string>("merge_squash", { repoPath, name });

export const createTag = (repoPath: string, name: string, target: string | null, message: string | null) =>
  invoke<void>("create_tag", { repoPath, name, target, message });

export const deleteTag = (repoPath: string, name: string) => invoke<void>("delete_tag", { repoPath, name });

export const pushTag = (repoPath: string, name: string) => invoke<string>("push_tag", { repoPath, name });

export const resetToCommit = (repoPath: string, commitId: string, mode: string) =>
  invoke<void>("reset_to_commit", { repoPath, commitId, mode });

export const abortCherryPick = (repoPath: string) => invoke<void>("abort_cherry_pick", { repoPath });

export const abortRevert = (repoPath: string) => invoke<void>("abort_revert", { repoPath });

export const pushForceWithLease = (repoPath: string, branch: string | null) =>
  invoke<string>("push_force_with_lease", { repoPath, branch });

export const stashToBranch = (repoPath: string, branchName: string, reference: string) =>
  invoke<void>("stash_to_branch", { repoPath, branchName, reference });

export const untrackAndIgnore = (repoPath: string, path: string) => invoke<void>("untrack_and_ignore", { repoPath, path });

export const purgePathFromHistory = (repoPath: string, path: string, addToGitignore: boolean) =>
  invoke<string>("purge_path_from_history", { repoPath, path, addToGitignore });

export const optimizeRepo = (repoPath: string) => invoke<OptimizeReportDto>("optimize_repo", { repoPath });

export const findLargeFiles = (repoPath: string, limit: number) => invoke<LargeFileEntryDto[]>("find_large_files", { repoPath, limit });

export const cleanUntrackedDryRun = (repoPath: string) => invoke<string[]>("clean_untracked_dry_run", { repoPath });

export const cleanUntracked = (repoPath: string) => invoke<string>("clean_untracked", { repoPath });

export const pruneRemoteBranches = (repoPath: string) => invoke<string>("prune_remote_branches", { repoPath });

export function watchRepo(repoPath: string, watchId: number, onChange: (ev: WatchEventDto) => void) {
  const onEvent = new Channel<WatchEventDto>();
  onEvent.onmessage = onChange;
  return invoke<void>("watch_repo", { repoPath, watchId, onEvent });
}
