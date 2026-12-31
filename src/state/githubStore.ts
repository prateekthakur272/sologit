/** GitHub integration state: connected accounts (metadata only), detected remote, PRs, and CI checks. */
import { create } from "zustand";
import * as gh from "@/ipc/github";
import type {
  CheckRunSummaryDto,
  GitHubAccountDto,
  GitRemoteInfoDto,
  PullRequestDetailDto,
  PullRequestDto,
  WorkflowJobDto,
  WorkflowRunDto,
} from "@/ipc/github";
import { AppStore } from "@/shared/lib/storage";

export type PrFilter = "open" | "closed" | "all";

export interface GitHubStoreState {
  accounts: readonly GitHubAccountDto[];
  activeRemote: GitRemoteInfoDto | null;
  activeAccountId: string | null;

  prs: PullRequestDto[];
  prFilter: PrFilter;
  prsLoading: boolean;
  prsError: string | null;
  selectedPrNumber: number | null;
  selectedPr: PullRequestDetailDto | null;
  prDetailLoading: boolean;

  checks: CheckRunSummaryDto | null;
  checksLoading: boolean;

  workflowRuns: WorkflowRunDto[];
  workflowRunsLoading: boolean;
  workflowRunsError: string | null;
  workflowBranchFilter: "all" | "current";
  selectedRunId: number | null;
  selectedRunJobs: WorkflowJobDto[];
  jobsLoading: boolean;

  authBusy: boolean;
  authError: string | null;

  reloadFromStorage: () => void;
  clearAuthError: () => void;
  resolveAccountForProfile: (profileId: string | null) => GitHubAccountDto | null;

  connectPat: (token: string, profileId?: string | null) => Promise<GitHubAccountDto | null>;
  importCliToken: (profileId?: string | null) => Promise<GitHubAccountDto | null>;
  disconnectAccount: (accountId: string) => Promise<void>;
  linkAccountToProfile: (accountId: string, profileId: string | null) => void;
  setDefaultAccount: (accountId: string) => void;

  refreshRemote: (repoPath: string | null, profileId: string | null, headSha?: string | null) => Promise<void>;
  setPrFilter: (filter: PrFilter) => void;
  loadPrs: (filter?: PrFilter) => Promise<void>;
  selectPr: (number: number | null) => Promise<void>;
  createPr: (input: { title: string; body: string; head: string; base: string; draft: boolean }) => Promise<PullRequestDetailDto | null>;
  loadChecks: (gitRef: string) => Promise<void>;

  setWorkflowBranchFilter: (filter: "all" | "current", branch?: string | null) => void;
  loadWorkflowRuns: (branch?: string | null) => Promise<void>;
  selectWorkflowRun: (runId: number | null) => Promise<void>;
}

let remoteSeq = 0;
let prSeq = 0;
let prDetailSeq = 0;
let checksSeq = 0;
let workflowSeq = 0;
let jobSeq = 0;

function extractErr(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return String(e);
}

/** Picks the account linked to the repo's Git profile, then default, then first connected account. */
export function resolveGitHubAccount(accounts: readonly GitHubAccountDto[], profileId: string | null): GitHubAccountDto | null {
  if (accounts.length === 0) return null;
  if (profileId) {
    const linked = accounts.find((a) => a.profileId === profileId);
    if (linked) return linked;
  }
  return accounts.find((a) => a.isDefault) ?? accounts[0] ?? null;
}

function upsertAccount(current: readonly GitHubAccountDto[], next: GitHubAccountDto): GitHubAccountDto[] {
  const without = current.filter((a) => a.id !== next.id);
  const mapped = next.isDefault ? without.map((a) => (a.isDefault ? { ...a, isDefault: false } : a)) : without;
  return [...mapped, next];
}

export const useGitHubStore = create<GitHubStoreState>()((set, get) => ({
  accounts: AppStore.loadGitHubAccounts(),
  activeRemote: null,
  activeAccountId: null,

  prs: [],
  prFilter: "open",
  prsLoading: false,
  prsError: null,
  selectedPrNumber: null,
  selectedPr: null,
  prDetailLoading: false,

  checks: null,
  checksLoading: false,

  workflowRuns: [],
  workflowRunsLoading: false,
  workflowRunsError: null,
  workflowBranchFilter: "all",
  selectedRunId: null,
  selectedRunJobs: [],
  jobsLoading: false,

  authBusy: false,
  authError: null,

  reloadFromStorage: () => {
    set({ accounts: AppStore.loadGitHubAccounts() });
  },

  clearAuthError: () => set({ authError: null }),

  resolveAccountForProfile: (profileId) => resolveGitHubAccount(get().accounts, profileId),

  connectPat: async (token, profileId = null) => {
    set({ authBusy: true, authError: null });
    try {
      const isDefault = get().accounts.length === 0;
      const account = await gh.ghConnectPat(token.trim(), profileId, isDefault);
      const accounts = upsertAccount(get().accounts, account);
      AppStore.saveGitHubAccounts(accounts);
      set({ accounts, authBusy: false });
      return account;
    } catch (e) {
      set({ authBusy: false, authError: extractErr(e) });
      return null;
    }
  },

  importCliToken: async (profileId = null) => {
    set({ authBusy: true, authError: null });
    try {
      const isDefault = get().accounts.length === 0;
      const account = await gh.ghImportCliToken(profileId, isDefault);
      const accounts = upsertAccount(get().accounts, account);
      AppStore.saveGitHubAccounts(accounts);
      set({ accounts, authBusy: false });
      return account;
    } catch (e) {
      set({ authBusy: false, authError: extractErr(e) });
      return null;
    }
  },

  disconnectAccount: async (accountId) => {
    await gh.ghDisconnectAccount(accountId).catch(() => {});
    const remaining = get().accounts.filter((a) => a.id !== accountId);
    const hasDefault = remaining.some((a) => a.isDefault);
    const accounts = !hasDefault && remaining.length > 0 ? [{ ...remaining[0], isDefault: true }, ...remaining.slice(1)] : remaining;
    AppStore.saveGitHubAccounts(accounts);
    const activeAccountId =
      get().activeAccountId === accountId ? (resolveGitHubAccount(accounts, null)?.id ?? null) : get().activeAccountId;
    set({
      accounts,
      activeAccountId,
      ...(activeAccountId === null ? { prs: [], selectedPrNumber: null, selectedPr: null, checks: null, prsError: null } : {}),
    });
  },

  linkAccountToProfile: (accountId, profileId) => {
    const accounts = get().accounts.map((a) => (a.id === accountId ? { ...a, profileId } : a));
    AppStore.saveGitHubAccounts(accounts);
    set({ accounts });
  },

  setDefaultAccount: (accountId) => {
    const accounts = get().accounts.map((a) => ({ ...a, isDefault: a.id === accountId }));
    AppStore.saveGitHubAccounts(accounts);
    set({ accounts });
  },

  refreshRemote: async (repoPath, profileId, headSha = null) => {
    const seq = ++remoteSeq;
    if (!repoPath) {
      set({ activeRemote: null, activeAccountId: null, prs: [], selectedPrNumber: null, selectedPr: null, checks: null, prsError: null });
      return;
    }
    try {
      const remote = await gh.detectGitHubRemote(repoPath);
      if (seq !== remoteSeq) return;
      const account = remote ? resolveGitHubAccount(get().accounts, profileId) : null;
      const prev = get().activeRemote;
      const changedRepo = prev?.webUrl !== remote?.webUrl;
      set({
        activeRemote: remote,
        activeAccountId: account?.id ?? null,
        ...(changedRepo
          ? {
              prs: [],
              selectedPrNumber: null,
              selectedPr: null,
              checks: null,
              prsError: null,
              workflowRuns: [],
              workflowRunsError: null,
              selectedRunId: null,
              selectedRunJobs: [],
            }
          : {}),
      });
      if (remote && account) {
        if (changedRepo || get().workflowRuns.length === 0) void get().loadWorkflowRuns(null);
        if (changedRepo) void get().loadPrs(get().prFilter);
        if (headSha) void get().loadChecks(headSha);
      }
    } catch {
      if (seq === remoteSeq) set({ activeRemote: null, activeAccountId: null });
    }
  },

  setPrFilter: (filter) => {
    if (get().prFilter === filter) return;
    set({ prFilter: filter });
    void get().loadPrs(filter);
  },

  loadPrs: async (filter) => {
    const { activeAccountId, activeRemote } = get();
    if (!activeAccountId || !activeRemote) return;
    const st = filter ?? get().prFilter;
    const seq = ++prSeq;
    set({ prsLoading: true, prsError: null });
    try {
      const prs = await gh.ghListPrs(activeAccountId, activeRemote.owner, activeRemote.repo, st);
      if (seq === prSeq) set({ prs, prsLoading: false });
    } catch (e) {
      if (seq === prSeq) set({ prsLoading: false, prsError: extractErr(e) });
    }
  },

  selectPr: async (number) => {
    const seq = ++prDetailSeq;
    if (number === null) {
      set({ selectedPrNumber: null, selectedPr: null, prDetailLoading: false });
      return;
    }
    const { activeAccountId, activeRemote } = get();
    if (!activeAccountId || !activeRemote) return;
    set({ selectedPrNumber: number, selectedPr: null, prDetailLoading: true });
    try {
      const detail = await gh.ghGetPr(activeAccountId, activeRemote.owner, activeRemote.repo, number);
      if (seq === prDetailSeq) set({ selectedPr: detail, prDetailLoading: false });
    } catch (e) {
      if (seq === prDetailSeq) set({ prDetailLoading: false, prsError: extractErr(e) });
    }
  },

  createPr: async ({ title, body, head, base, draft }) => {
    const { activeAccountId, activeRemote } = get();
    if (!activeAccountId || !activeRemote) return null;
    try {
      const created = await gh.ghCreatePr(activeAccountId, activeRemote.owner, activeRemote.repo, title, body, head, base, draft);
      void get().loadPrs(get().prFilter);
      set({ selectedPrNumber: created.number, selectedPr: created });
      return created;
    } catch (e) {
      set({ prsError: extractErr(e) });
      return null;
    }
  },

  loadChecks: async (gitRef) => {
    const { activeAccountId, activeRemote } = get();
    if (!activeAccountId || !activeRemote || !gitRef.trim()) return;
    const seq = ++checksSeq;
    set({ checksLoading: true });
    try {
      const checks = await gh.ghCommitChecks(activeAccountId, activeRemote.owner, activeRemote.repo, gitRef);
      if (seq === checksSeq) set({ checks, checksLoading: false });
    } catch {
      if (seq === checksSeq) set({ checksLoading: false });
    }
  },

  setWorkflowBranchFilter: (filter, branch = null) => {
    if (get().workflowBranchFilter === filter) return;
    set({ workflowBranchFilter: filter });
    void get().loadWorkflowRuns(filter === "current" ? branch : null);
  },

  loadWorkflowRuns: async (branch = null) => {
    const { activeAccountId, activeRemote } = get();
    if (!activeAccountId || !activeRemote) return;
    const seq = ++workflowSeq;
    set({ workflowRunsLoading: true, workflowRunsError: null });
    try {
      const runs = await gh.ghListWorkflowRuns(activeAccountId, activeRemote.owner, activeRemote.repo, branch);
      if (seq !== workflowSeq) return;
      const curSelected = get().selectedRunId;
      const nextSelected = runs.some((r) => r.id === curSelected) ? curSelected : (runs[0]?.id ?? null);
      set({ workflowRuns: runs, workflowRunsLoading: false });
      if (nextSelected !== null && nextSelected !== curSelected) {
        void get().selectWorkflowRun(nextSelected);
      } else if (nextSelected === null) {
        set({ selectedRunId: null, selectedRunJobs: [] });
      }
    } catch (e) {
      if (seq === workflowSeq) set({ workflowRunsLoading: false, workflowRunsError: extractErr(e) });
    }
  },

  selectWorkflowRun: async (runId) => {
    const seq = ++jobSeq;
    if (runId === null) {
      set({ selectedRunId: null, selectedRunJobs: [], jobsLoading: false });
      return;
    }
    const { activeAccountId, activeRemote } = get();
    if (!activeAccountId || !activeRemote) return;
    set({ selectedRunId: runId, selectedRunJobs: [], jobsLoading: true });
    try {
      const jobs = await gh.ghListWorkflowJobs(activeAccountId, activeRemote.owner, activeRemote.repo, runId);
      if (seq === jobSeq) set({ selectedRunJobs: jobs, jobsLoading: false });
    } catch {
      if (seq === jobSeq) set({ jobsLoading: false });
    }
  },
}));
