import { type AppSettings, basename, type GitProfile, type RepoRef } from "@/shared/lib/model";
import { AppStore } from "@/shared/lib/storage";
import { Notifier } from "@/shared/lib/store";
import type { Modal } from "./modal";

export type { Modal };

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

/** Which title-bar menu is open, and where each title and the open panel sit in window coordinates. */
export class TitleMenuState extends Notifier {
  private _open: string | null = null;
  anchors: Record<string, Rect> = {};
  panel: Rect | null = null;

  get open() {
    return this._open;
  }
  set open(v: string | null) {
    if (this._open === v) return;
    this._open = v;
    if (v === null) this.panel = null;
    this.notify();
  }
  close = () => {
    this.open = null;
  };
}

/** Action button displayed inside a notification toast. */
export interface ToastAction {
  label: string;
  onTap: () => void;
  primary?: boolean;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export class AppState extends Notifier {
  readonly titleMenu = new TitleMenuState();

  private _settings: AppSettings;
  private _modal: Modal | null = null;
  private _availableUpdate: string | null = null;
  private _sidebarVisible: boolean;
  private _sidebarWidth: number;
  private _splitFraction: number;
  private _commitFilesFraction: number;
  private _sidebarTab: string;
  private _profiles: GitProfile[];
  private _repoProfiles: Record<string, string>;
  private _repositories: RepoRef[];
  private _activeRepoPath: string | null;
  private persistTimer: ReturnType<typeof setTimeout> | undefined;
  private toastTimer: ReturnType<typeof setTimeout> | undefined;

  prefsSection: string | null = null;
  toast: string | null = null;
  toastActions: ToastAction[] = [];

  constructor() {
    super();
    this._settings = AppStore.loadSettings();
    const saved = AppStore.loadState();
    this._sidebarWidth = saved.sidebarWidth;
    this._splitFraction = saved.splitFraction;
    this._commitFilesFraction = saved.commitFilesFraction;
    this._sidebarVisible = saved.sidebarVisible;
    this._sidebarTab = saved.sidebarTab ?? "Changes";
    this._repositories = saved.repositories.map((path) => ({ path, name: basename(path) }));
    this._profiles = AppStore.loadProfiles();
    this._repoProfiles = { ...saved.repoProfiles };
    this._activeRepoPath = saved.activeRepo ?? this._repositories[0]?.path ?? null;
    this.titleMenu.subscribe(() => this.notify());
  }

  get settings() {
    return this._settings;
  }
  updateSettings(next: Partial<AppSettings>) {
    this._settings = { ...this._settings, ...next };
    AppStore.saveSettings(this._settings);
    this.notify();
  }
  zoom(delta: number) {
    const next = delta === 0 ? 13 : clamp(this._settings.fontSize + delta, 10, 20);
    if (next !== this._settings.fontSize) this.updateSettings({ fontSize: next });
  }
  toggleDiffLayout() {
    this.updateSettings({ diffSideBySide: !this._settings.diffSideBySide });
  }

  get modal() {
    return this._modal;
  }
  set modal(v: Modal | null) {
    // Dialogs without a payload are the same dialog when their kind matches.
    const same = this._modal === v || (v && this._modal && v.kind === this._modal.kind && Object.keys(v).length === 1);
    if (same) return;
    this._modal = v;
    this.notify();
  }

  /** Asks for a yes / no answer before running `onOk`. */
  confirm(options: Omit<Extract<Modal, { kind: "confirm" }>, "kind">) {
    this.modal = { kind: "confirm", ...options };
  }
  /** Asks for one line of text and passes it to `onOk`. */
  prompt({ initial = "", ...options }: Omit<Extract<Modal, { kind: "prompt" }>, "kind" | "initial"> & { initial?: string }) {
    this.modal = { kind: "prompt", initial, ...options };
  }
  closeModal() {
    this.modal = null;
  }
  openPreferences(section: string | null = null) {
    if (section !== null) this.prefsSection = section;
    this.modal = { kind: "settings" };
  }
  togglePalette() {
    this.modal = this.modal?.kind === "palette" ? null : { kind: "palette" };
  }
  toggleSidebar() {
    this.sidebarVisible = !this.sidebarVisible;
  }

  get availableUpdate() {
    return this._availableUpdate;
  }
  set availableUpdate(v: string | null) {
    if (this._availableUpdate === v) return;
    this._availableUpdate = v;
    this.notify();
  }

  private persistSoon() {
    clearTimeout(this.persistTimer);
    this.persistTimer = setTimeout(() => this.persist(), 300);
  }

  get sidebarVisible() {
    return this._sidebarVisible;
  }
  set sidebarVisible(v: boolean) {
    if (this._sidebarVisible === v) return;
    this._sidebarVisible = v;
    this.persistSoon();
    this.notify();
  }

  get sidebarWidth() {
    return this._sidebarWidth;
  }
  set sidebarWidth(v: number) {
    const c = clamp(v, 0.12, 0.45);
    if (this._sidebarWidth === c) return;
    this._sidebarWidth = c;
    this.persistSoon();
    this.notify();
  }

  get splitFraction() {
    return this._splitFraction;
  }
  set splitFraction(v: number) {
    const c = clamp(v, 0.15, 0.85);
    if (this._splitFraction === c) return;
    this._splitFraction = c;
    this.persistSoon();
    this.notify();
  }

  get commitFilesFraction() {
    return this._commitFilesFraction;
  }
  set commitFilesFraction(v: number) {
    const c = clamp(v, 0.15, 0.6);
    if (this._commitFilesFraction === c) return;
    this._commitFilesFraction = c;
    this.persistSoon();
    this.notify();
  }

  get sidebarTab() {
    return this._sidebarTab;
  }
  set sidebarTab(v: string) {
    if (this._sidebarTab === v) return;
    this._sidebarTab = v;
    this.notify();
  }

  get profiles(): readonly GitProfile[] {
    return this._profiles;
  }
  addProfile(profile: GitProfile) {
    this._profiles = [...this._profiles, profile];
    AppStore.saveProfiles(this._profiles);
    this.notify();
  }
  removeProfile(id: string) {
    this._profiles = this._profiles.filter((p) => p.id !== id);
    this._repoProfiles = Object.fromEntries(Object.entries(this._repoProfiles).filter(([, pid]) => pid !== id));
    AppStore.saveProfiles(this._profiles);
    this.persist();
    this.notify();
  }

  get repoProfiles(): Readonly<Record<string, string>> {
    return this._repoProfiles;
  }
  profileIdForRepo(path: string): string | null {
    return this._repoProfiles[path] ?? null;
  }
  profileForRepo(path: string): GitProfile | null {
    const pid = this._repoProfiles[path];
    return this._profiles.find((p) => p.id === pid) ?? null;
  }
  assignProfileToRepo(repoPath: string, profileId: string | null) {
    const next = { ...this._repoProfiles };
    if (!profileId) delete next[repoPath];
    else next[repoPath] = profileId;
    this._repoProfiles = next;
    this.persist();
    this.notify();
  }

  get repositories(): readonly RepoRef[] {
    return this._repositories;
  }
  get activeRepoPath() {
    return this._activeRepoPath;
  }
  get activeRepo(): RepoRef | null {
    return this._repositories.find((r) => r.path === this._activeRepoPath) ?? null;
  }
  addRepository(path: string) {
    if (!this._repositories.some((r) => r.path === path)) {
      this._repositories = [...this._repositories, { path, name: basename(path) }];
    }
    this._activeRepoPath = path;
    this.persist();
    this.notify();
  }
  selectRepository(path: string) {
    if (this._activeRepoPath === path) return;
    this._activeRepoPath = path;
    this.persist();
    this.notify();
  }
  removeRepository(path: string) {
    this._repositories = this._repositories.filter((r) => r.path !== path);
    if (this._activeRepoPath === path) this._activeRepoPath = this._repositories[0]?.path ?? null;
    this.persist();
    this.notify();
  }

  showToast(msg: string | null, { duration, actions = [] }: { duration?: number; actions?: ToastAction[] } = {}) {
    clearTimeout(this.toastTimer);
    this.toast = msg;
    this.toastActions = msg === null ? [] : [...actions];
    this.notify();
    if (msg !== null) {
      this.toastTimer = setTimeout(
        () => {
          this.toast = null;
          this.toastActions = [];
          this.notify();
        },
        duration ?? (actions.length ? 6000 : 3000),
      );
    }
  }

  layoutSnapshot(): unknown[] {
    return [
      this._sidebarVisible,
      this._sidebarWidth,
      this._splitFraction,
      this._sidebarTab,
      this._activeRepoPath,
      ...this._repositories.map((r) => r.path),
    ];
  }

  persist() {
    AppStore.saveState({
      repositories: this._repositories.map((r) => r.path),
      activeRepo: this._activeRepoPath,
      sidebarWidth: this._sidebarWidth,
      splitFraction: this._splitFraction,
      commitFilesFraction: this._commitFilesFraction,
      sidebarVisible: this._sidebarVisible,
      sidebarTab: this._sidebarTab,
      repoProfiles: this._repoProfiles,
    });
  }

  dispose() {
    clearTimeout(this.persistTimer);
    clearTimeout(this.toastTimer);
  }
}
