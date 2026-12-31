/** Persisted application settings, layout geometry, repositories, and Git identity profiles. */
import { create } from "zustand";
import { type AppSettings, basename, type GitProfile, type RepoRef } from "@/shared/lib/model";
import { AppStore } from "@/shared/lib/storage";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export interface AppStoreState {
  settings: AppSettings;
  sidebarVisible: boolean;
  sidebarWidth: number;
  splitFraction: number;
  commitFilesFraction: number;
  sidebarTab: string;
  profiles: readonly GitProfile[];
  repoProfiles: Readonly<Record<string, string>>;
  repositories: readonly RepoRef[];
  activeRepoPath: string | null;

  updateSettings: (next: Partial<AppSettings>) => void;
  zoom: (delta: number) => void;
  toggleDiffLayout: () => void;

  setSidebarVisible: (v: boolean) => void;
  toggleSidebar: () => void;
  setSidebarWidth: (v: number) => void;
  setSplitFraction: (v: number) => void;
  setCommitFilesFraction: (v: number) => void;
  setSidebarTab: (v: string) => void;

  addProfile: (profile: GitProfile) => void;
  updateProfile: (profile: GitProfile) => void;
  setDefaultProfile: (id: string | null) => void;
  removeProfile: (id: string) => void;
  assignProfileToRepo: (repoPath: string, profileId: string | null) => void;

  addRepository: (path: string) => void;
  selectRepository: (path: string) => void;
  removeRepository: (path: string) => void;

  persist: () => void;
  reloadFromStorage: () => void;
  dispose: () => void;
}

let persistTimer: ReturnType<typeof setTimeout> | undefined;

function readInitial() {
  const settings = AppStore.loadSettings();
  const saved = AppStore.loadState();
  const repositories: RepoRef[] = saved.repositories.map((path) => ({ path, name: basename(path) }));
  return {
    settings,
    sidebarWidth: saved.sidebarWidth,
    splitFraction: saved.splitFraction,
    commitFilesFraction: saved.commitFilesFraction,
    sidebarVisible: saved.sidebarVisible,
    sidebarTab: saved.sidebarTab ?? "Changes",
    repositories,
    profiles: AppStore.loadProfiles(),
    repoProfiles: { ...saved.repoProfiles },
    activeRepoPath: saved.activeRepo ?? repositories[0]?.path ?? null,
  };
}

function saveStateSnapshot(s: AppStoreState) {
  AppStore.saveState({
    repositories: s.repositories.map((r) => r.path),
    activeRepo: s.activeRepoPath,
    sidebarWidth: s.sidebarWidth,
    splitFraction: s.splitFraction,
    commitFilesFraction: s.commitFilesFraction,
    sidebarVisible: s.sidebarVisible,
    sidebarTab: s.sidebarTab,
    repoProfiles: { ...s.repoProfiles },
  });
}

function schedulePersist() {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(() => useAppStore.getState().persist(), 300);
}

export const useAppStore = create<AppStoreState>()((set, get) => ({
  ...readInitial(),

  updateSettings: (next) => {
    const settings = { ...get().settings, ...next };
    AppStore.saveSettings(settings);
    set({ settings });
  },

  zoom: (delta) => {
    const current = get().settings.fontSize;
    const next = delta === 0 ? 13 : clamp(current + delta, 10, 20);
    if (next !== current) get().updateSettings({ fontSize: next });
  },

  toggleDiffLayout: () => {
    get().updateSettings({ diffSideBySide: !get().settings.diffSideBySide });
  },

  setSidebarVisible: (v) => {
    if (get().sidebarVisible === v) return;
    set({ sidebarVisible: v });
    schedulePersist();
  },

  toggleSidebar: () => {
    get().setSidebarVisible(!get().sidebarVisible);
  },

  setSidebarWidth: (v) => {
    const c = clamp(v, 0.12, 0.45);
    if (get().sidebarWidth === c) return;
    set({ sidebarWidth: c });
    schedulePersist();
  },

  setSplitFraction: (v) => {
    const c = clamp(v, 0.15, 0.85);
    if (get().splitFraction === c) return;
    set({ splitFraction: c });
    schedulePersist();
  },

  setCommitFilesFraction: (v) => {
    const c = clamp(v, 0.15, 0.6);
    if (get().commitFilesFraction === c) return;
    set({ commitFilesFraction: c });
    schedulePersist();
  },

  setSidebarTab: (v) => {
    if (get().sidebarTab === v) return;
    set({ sidebarTab: v });
  },

  addProfile: (profile) => {
    const clearDefault = (p: GitProfile): GitProfile => {
      if (!p.isDefault) return p;
      const copy = { ...p };
      delete copy.isDefault;
      return copy;
    };
    const base = profile.isDefault ? get().profiles.map(clearDefault) : [...get().profiles];
    const profiles = [...base, profile];
    AppStore.saveProfiles(profiles);
    set({ profiles });
  },

  updateProfile: (profile) => {
    const exists = get().profiles.some((p) => p.id === profile.id);
    if (!exists) return;
    const profiles = get().profiles.map((p) => {
      if (p.id === profile.id) return profile;
      if (profile.isDefault && p.isDefault) {
        const copy = { ...p };
        delete copy.isDefault;
        return copy;
      }
      return p;
    });
    AppStore.saveProfiles(profiles);
    set({ profiles });
  },

  setDefaultProfile: (id) => {
    const profiles = get().profiles.map((p) => {
      if (id !== null && p.id === id) return { ...p, isDefault: true };
      if (p.isDefault) {
        const copy = { ...p };
        delete copy.isDefault;
        return copy;
      }
      return p;
    });
    AppStore.saveProfiles(profiles);
    set({ profiles });
  },

  removeProfile: (id) => {
    const profiles = get().profiles.filter((p) => p.id !== id);
    const repoProfiles = Object.fromEntries(Object.entries(get().repoProfiles).filter(([, pid]) => pid !== id));
    AppStore.saveProfiles(profiles);
    set({ profiles, repoProfiles });
    get().persist();
  },

  assignProfileToRepo: (repoPath, profileId) => {
    const repoProfiles = { ...get().repoProfiles };
    if (!profileId) delete repoProfiles[repoPath];
    else repoProfiles[repoPath] = profileId;
    set({ repoProfiles });
    get().persist();
  },

  addRepository: (path) => {
    const current = get().repositories;
    const repositories = current.some((r) => r.path === path) ? current : [...current, { path, name: basename(path) }];
    set({ repositories, activeRepoPath: path });
    get().persist();
  },

  selectRepository: (path) => {
    if (get().activeRepoPath === path) return;
    set({ activeRepoPath: path });
    get().persist();
  },

  removeRepository: (path) => {
    const repositories = get().repositories.filter((r) => r.path !== path);
    const activeRepoPath = get().activeRepoPath === path ? (repositories[0]?.path ?? null) : get().activeRepoPath;
    set({ repositories, activeRepoPath });
    get().persist();
  },

  persist: () => saveStateSnapshot(get()),

  reloadFromStorage: () => {
    clearTimeout(persistTimer);
    set(readInitial());
  },

  dispose: () => {
    clearTimeout(persistTimer);
  },
}));

/** Pure selectors for derived app state. */
export const selectActiveRepo = (s: AppStoreState): RepoRef | null => s.repositories.find((r) => r.path === s.activeRepoPath) ?? null;
export const selectProfileIdForRepo = (s: AppStoreState, path: string): string | null => s.repoProfiles[path] ?? null;
export const selectProfileForRepo = (s: AppStoreState, path: string): GitProfile | null => {
  const pid = s.repoProfiles[path];
  return s.profiles.find((p) => p.id === pid) ?? null;
};
