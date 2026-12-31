import { invoke } from "@tauri-apps/api/core";
import type { GitHubAccountDto } from "@/ipc/github";
import { Log } from "./log";
import { type AppSettings, DEFAULT_SETTINGS, type GitProfile, THEME_MODES } from "./model";

/** Saved UI layout / session state. */
export interface SavedState {
  repositories: string[];
  activeRepo: string | null;
  sidebarWidth: number;
  splitFraction: number;
  commitFilesFraction: number;
  sidebarVisible: boolean;
  sidebarTab: string | null;
  repoProfiles: Record<string, string>;
}

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

/** In-memory copy of the files in `~/.sologit`, loaded once before the first render. */
let files: Record<string, string> = {};

let writes: Promise<unknown> = Promise.resolve();

function read(name: string): unknown {
  const text = files[name];
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text);
  } catch (e) {
    Log.warning("storage", `Cannot read ${name}, using defaults`, e);
    return undefined;
  }
}

function write(name: string, value: unknown) {
  const text = JSON.stringify(value, null, 2);
  files[name] = text;
  writes = writes.then(() => invoke("save_data", { name, text })).catch((e) => Log.error("storage", `Cannot write ${name}`, e));
}

export const AppStore = {
  async load() {
    try {
      files = await invoke<Record<string, string>>("load_data");
    } catch (e) {
      files = {};
      Log.warning("storage", "Cannot load saved data", e);
    }
  },

  /** Resolves once everything written so far is on disk. */
  flush: () => writes,

  loadProfiles(): GitProfile[] {
    const arr = read("profiles.json");
    if (!Array.isArray(arr)) return [];
    const out: GitProfile[] = [];
    const seenIds = new Set<string>();
    let hasDefault = false;
    for (const m of arr) {
      if (!isObj(m) || typeof m.label !== "string" || typeof m.name !== "string" || typeof m.email !== "string") continue;
      let id = typeof m.id === "string" && m.id.trim() ? m.id.trim() : `profile_${Date.now()}_${out.length}`;
      while (seenIds.has(id)) id = `${id}_${out.length}`;
      seenIds.add(id);
      const signingKey = typeof m.signingKey === "string" ? m.signingKey.trim() : "";
      const signingFormat = m.signingFormat === "ssh" ? "ssh" : "openpgp";
      const isDefault = m.isDefault === true && !hasDefault;
      if (isDefault) hasDefault = true;
      out.push({
        id,
        label: m.label.trim(),
        name: m.name.trim(),
        email: m.email.trim(),
        sshKeyPath: typeof m.sshKeyPath === "string" ? m.sshKeyPath.trim() : "",
        ...(signingKey ? { signingKey, signingFormat } : {}),
        ...(isDefault ? { isDefault: true } : {}),
      });
    }
    return out;
  },

  saveProfiles: (profiles: GitProfile[]) => write("profiles.json", profiles),

  /** Loads non-secret GitHub account metadata (strips any unexpected token field). */
  loadGitHubAccounts(): GitHubAccountDto[] {
    const arr = read("github.json");
    if (!Array.isArray(arr)) return [];
    const out: GitHubAccountDto[] = [];
    const seen = new Set<string>();
    let hasDefault = false;
    for (const m of arr) {
      if (!isObj(m) || typeof m.id !== "string" || typeof m.login !== "string") continue;
      const id = m.id.trim();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const isDefault = m.isDefault === true && !hasDefault;
      if (isDefault) hasDefault = true;
      out.push({
        id,
        login: m.login.trim(),
        name: typeof m.name === "string" ? m.name.trim() : m.login.trim(),
        avatarUrl: typeof m.avatarUrl === "string" ? m.avatarUrl : "",
        host: typeof m.host === "string" && m.host ? m.host : "github.com",
        authMethod: typeof m.authMethod === "string" ? m.authMethod : "pat",
        scopes: Array.isArray(m.scopes) ? m.scopes.filter((s): s is string => typeof s === "string") : [],
        profileId: typeof m.profileId === "string" && m.profileId ? m.profileId : null,
        isDefault,
      });
    }
    return out;
  },

  saveGitHubAccounts: (accounts: GitHubAccountDto[]) => write("github.json", accounts),

  /** True when nothing has been saved yet. */
  isFirstRun: () => files["settings.json"] === undefined && files["state.json"] === undefined,

  loadSettings(): AppSettings {
    const m = read("settings.json");
    const d = DEFAULT_SETTINGS;
    if (!isObj(m)) return { ...d };
    const b = (k: keyof AppSettings) => (typeof m[k] === "boolean" ? (m[k] as boolean) : (d[k] as boolean));
    const size = typeof m.fontSize === "number" ? Math.trunc(m.fontSize) : d.fontSize;
    return {
      theme: THEME_MODES.find((t) => t.id === m.theme)?.id ?? d.theme,
      fontSize: Math.min(20, Math.max(10, size)),
      autoFetch: b("autoFetch"),
      diffSideBySide: b("diffSideBySide"),
      showLineNumbers: b("showLineNumbers"),
      changesTreeMode: b("changesTreeMode"),
      showCommitGraph: b("showCommitGraph"),
    };
  },

  saveSettings: (s: AppSettings) => write("settings.json", s),

  loadState(): SavedState {
    const m = read("state.json");
    const o: Obj = isObj(m) ? m : {};
    const num = (v: unknown, d: number) => (typeof v === "number" ? v : d);
    const str = (v: unknown) => (typeof v === "string" ? v : null);
    return {
      repositories: Array.isArray(o.repositories) ? o.repositories.filter((r): r is string => typeof r === "string") : [],
      activeRepo: str(o.activeRepo),
      sidebarWidth: num(o.sidebarWidth, 0.22),
      splitFraction: num(o.splitFraction, 0.45),
      commitFilesFraction: num(o.commitFilesFraction, 0.28),
      sidebarVisible: typeof o.sidebarVisible === "boolean" ? o.sidebarVisible : true,
      sidebarTab: str(o.sidebarTab),
      repoProfiles: isObj(o.repoProfiles)
        ? (Object.fromEntries(Object.entries(o.repoProfiles).filter(([, v]) => typeof v === "string")) as Record<string, string>)
        : {},
    };
  },

  saveState: (s: SavedState) => write("state.json", s),

  /** A small named value that is neither a user setting nor session state. */
  flagString(key: string): string | null {
    const m = read("prefs.json");
    return isObj(m) && typeof m[key] === "string" ? (m[key] as string) : null;
  },

  setFlag(key: string, value: string | null) {
    const m = read("prefs.json");
    const next: Obj = isObj(m) ? { ...m } : {};
    if (value === null) {
      if (!(key in next) && files["prefs.json"] === undefined) return;
      delete next[key];
    } else next[key] = value;
    write("prefs.json", next);
  },
};
