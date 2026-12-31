import { invoke } from "@tauri-apps/api/core";

export interface GitRemoteInfoDto {
  name: string;
  rawUrl: string;
  host: string;
  owner: string;
  repo: string;
  webUrl: string;
}

export interface GitHubAccountDto {
  id: string;
  login: string;
  name: string;
  avatarUrl: string;
  host: string;
  authMethod: string;
  scopes: string[];
  profileId: string | null;
  isDefault: boolean;
}

export interface GitHubRepoDto {
  id: number;
  fullName: string;
  name: string;
  owner: string;
  isPrivate: boolean;
  description: string;
  defaultBranch: string;
  cloneUrl: string;
  sshUrl: string;
  htmlUrl: string;
  updatedAt: string;
}

export interface PullRequestDto {
  number: number;
  title: string;
  state: string;
  draft: boolean;
  author: string;
  authorAvatarUrl: string;
  headRef: string;
  baseRef: string;
  headSha: string;
  htmlUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface PullRequestDetailDto {
  number: number;
  title: string;
  body: string;
  state: string;
  draft: boolean;
  merged: boolean;
  mergeableState: string;
  author: string;
  authorAvatarUrl: string;
  headRef: string;
  baseRef: string;
  headSha: string;
  htmlUrl: string;
  additions: number;
  deletions: number;
  changedFiles: number;
  comments: number;
  createdAt: string;
  updatedAt: string;
}

export interface CheckRunItemDto {
  id: number;
  name: string;
  status: string;
  conclusion: string;
  htmlUrl: string;
}

export interface CheckRunSummaryDto {
  state: "success" | "failure" | "pending" | "neutral";
  total: number;
  passed: number;
  failed: number;
  pending: number;
  runs: CheckRunItemDto[];
}

export interface WorkflowRunDto {
  id: number;
  name: string;
  displayTitle: string;
  headBranch: string;
  headSha: string;
  event: string;
  status: string;
  conclusion: string;
  runNumber: number;
  htmlUrl: string;
  actor: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowJobDto {
  id: number;
  name: string;
  status: string;
  conclusion: string;
  htmlUrl: string;
  startedAt: string;
  completedAt: string;
  stepsTotal: number;
  stepsFailed: number;
}

export const detectGitHubRemote = (repoPath: string) => invoke<GitRemoteInfoDto | null>("detect_github_remote", { repoPath });

export const ghConnectPat = (token: string, profileId: string | null, isDefault: boolean) =>
  invoke<GitHubAccountDto>("gh_connect_pat", { token, profileId, isDefault });

export const ghImportCliToken = (profileId: string | null, isDefault: boolean) =>
  invoke<GitHubAccountDto>("gh_import_cli_token", { profileId, isDefault });

export const ghDisconnectAccount = (accountId: string) => invoke<void>("gh_disconnect_account", { accountId });

export const ghListRepos = (accountId: string, query: string | null = null, page: number | null = null) =>
  invoke<GitHubRepoDto[]>("gh_list_repos", { accountId, query, page });

export const ghListPrs = (accountId: string, owner: string, repo: string, state: "open" | "closed" | "all" = "open") =>
  invoke<PullRequestDto[]>("gh_list_prs", { accountId, owner, repo, state });

export const ghGetPr = (accountId: string, owner: string, repo: string, number: number) =>
  invoke<PullRequestDetailDto>("gh_get_pr", { accountId, owner, repo, number });

export const ghCreatePr = (
  accountId: string,
  owner: string,
  repo: string,
  title: string,
  body: string,
  head: string,
  base: string,
  draft: boolean,
) => invoke<PullRequestDetailDto>("gh_create_pr", { accountId, owner, repo, title, body, head, base, draft });

export const ghCheckoutPr = (repoPath: string, number: number) => invoke<string>("gh_checkout_pr", { repoPath, number });

export const ghCommitChecks = (accountId: string, owner: string, repo: string, gitRef: string) =>
  invoke<CheckRunSummaryDto>("gh_commit_checks", { accountId, owner, repo, gitRef });

export const ghListWorkflowRuns = (accountId: string, owner: string, repo: string, branch: string | null = null) =>
  invoke<WorkflowRunDto[]>("gh_list_workflow_runs", { accountId, owner, repo, branch });

export const ghListWorkflowJobs = (accountId: string, owner: string, repo: string, runId: number) =>
  invoke<WorkflowJobDto[]>("gh_list_workflow_jobs", { accountId, owner, repo, runId });
