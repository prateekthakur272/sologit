/** Active file/commit/stash selection and diff loading, isolated so diff churn never re-renders chrome. */
import { create } from "zustand";
import type { CommitFileEntryDto, DiffResultDto, SignatureInfoDto, StatusEntryDto } from "@/ipc/git";
import * as git from "@/ipc/git";

export interface DiffStoreState {
  selectedFilePath: string | null;
  selectedFileStaged: boolean;
  selectedCommitId: string | null;
  commitFiles: CommitFileEntryDto[];
  selectedCommitFilePath: string | null;
  selectedCommitSignature: SignatureInfoDto | null;
  currentDiff: DiffResultDto | null;
  diffLoading: boolean;

  resetSelection: () => void;
  selectFile: (repoPath: string, path: string, staged: boolean, onError: (e: unknown) => void) => Promise<void>;
  selectCommit: (repoPath: string, commitId: string, onError: (e: unknown) => void) => Promise<void>;
  selectCommitFile: (repoPath: string, path: string, onError: (e: unknown) => void) => Promise<void>;
  selectStash: (repoPath: string, reference: string, onError: (e: unknown) => void) => Promise<void>;
  refreshSelectedFileDiff: (repoPath: string, status: StatusEntryDto[]) => Promise<void>;
}

const emptySelection = {
  selectedFilePath: null as string | null,
  selectedFileStaged: false,
  selectedCommitId: null as string | null,
  commitFiles: [] as CommitFileEntryDto[],
  selectedCommitFilePath: null as string | null,
  selectedCommitSignature: null as SignatureInfoDto | null,
  currentDiff: null as DiffResultDto | null,
  diffLoading: false,
};

let diffSeq = 0;

export const useDiffStore = create<DiffStoreState>()((set, get) => ({
  ...emptySelection,

  resetSelection: () => {
    diffSeq++;
    set(emptySelection);
  },

  selectFile: async (repoPath, path, staged, onError) => {
    const seq = ++diffSeq;
    set({
      selectedFilePath: path,
      selectedFileStaged: staged,
      selectedCommitId: null,
      commitFiles: [],
      selectedCommitFilePath: null,
      selectedCommitSignature: null,
      diffLoading: true,
    });
    try {
      const diff = await git.loadDiff(repoPath, path, staged);
      if (seq !== diffSeq) return;
      set({ currentDiff: diff, diffLoading: false });
    } catch (e) {
      if (seq !== diffSeq) return;
      onError(e);
      set({ currentDiff: null, diffLoading: false });
    }
  },

  selectCommit: async (repoPath, commitId, onError) => {
    const seq = ++diffSeq;
    set({
      selectedCommitId: commitId,
      selectedFilePath: null,
      selectedCommitFilePath: null,
      commitFiles: [],
      selectedCommitSignature: null,
      diffLoading: true,
    });
    try {
      const [files, signature] = await Promise.all([git.loadCommitFiles(repoPath, commitId), git.loadCommitSignature(repoPath, commitId)]);
      if (seq !== diffSeq) return;
      const firstFile = files[0]?.path ?? null;
      const diff = firstFile ? await git.loadCommitFileDiff(repoPath, commitId, firstFile) : await git.loadCommitDiff(repoPath, commitId);
      if (seq !== diffSeq) return;
      set({
        commitFiles: files,
        selectedCommitSignature: signature,
        selectedCommitFilePath: firstFile,
        currentDiff: diff,
        diffLoading: false,
      });
    } catch (e) {
      if (seq !== diffSeq) return;
      onError(e);
      set({ currentDiff: null, diffLoading: false });
    }
  },

  selectCommitFile: async (repoPath, path, onError) => {
    const cid = get().selectedCommitId;
    if (cid === null) return;
    const seq = ++diffSeq;
    set({ selectedCommitFilePath: path, diffLoading: true });
    try {
      const diff = await git.loadCommitFileDiff(repoPath, cid, path);
      if (seq !== diffSeq) return;
      set({ currentDiff: diff, diffLoading: false });
    } catch (e) {
      if (seq !== diffSeq) return;
      onError(e);
      set({ currentDiff: null, diffLoading: false });
    }
  },

  selectStash: async (repoPath, reference, onError) => {
    const seq = ++diffSeq;
    set({
      selectedCommitId: null,
      selectedFilePath: null,
      selectedCommitFilePath: null,
      commitFiles: [],
      selectedCommitSignature: null,
      diffLoading: true,
    });
    try {
      const diff = await git.loadStashDiff(repoPath, reference);
      if (seq !== diffSeq) return;
      set({ currentDiff: diff, diffLoading: false });
    } catch (e) {
      if (seq !== diffSeq) return;
      onError(e);
      set({ currentDiff: null, diffLoading: false });
    }
  },

  refreshSelectedFileDiff: async (repoPath, status) => {
    const { selectedFilePath, selectedFileStaged } = get();
    if (selectedFilePath === null) return;
    if (!status.some((e) => e.path === selectedFilePath)) {
      diffSeq++;
      set({ selectedFilePath: null, currentDiff: null });
      return;
    }
    const seq = ++diffSeq;
    const diff = await git.loadDiff(repoPath, selectedFilePath, selectedFileStaged);
    if (seq !== diffSeq) return;
    set({ currentDiff: diff });
  },
}));
