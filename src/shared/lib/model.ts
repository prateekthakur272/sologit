/** How the app chooses between the light and dark palettes. */
export type ThemeMode = "system" | "light" | "dark";

export const THEME_MODES: { id: ThemeMode; label: string }[] = [
  { id: "system", label: "System" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

export const isDarkTheme = (mode: ThemeMode, systemDark: boolean) => (mode === "system" ? systemDark : mode === "dark");

/** Persisted user preferences. */
export interface AppSettings {
  theme: ThemeMode;
  fontSize: number;
  autoFetch: boolean;
  diffSideBySide: boolean;
  showLineNumbers: boolean;
  changesTreeMode: boolean;
  showCommitGraph: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "system",
  fontSize: 13,
  autoFetch: false,
  diffSideBySide: true,
  showLineNumbers: true,
  changesTreeMode: false,
  showCommitGraph: true,
};

/** Commit signing key format supported by Git's `gpg.format`. */
export type SigningFormat = "openpgp" | "ssh";

/** Saved Git identity profile (Personal, Work, OSS, etc.) stored in `~/.sologit/profiles.json`. */
export interface GitProfile {
  id: string;
  label: string;
  name: string;
  email: string;
  sshKeyPath: string;
  signingKey?: string;
  signingFormat?: SigningFormat;
  isDefault?: boolean;
}

/** An opened repository entry. */
export interface RepoRef {
  path: string;
  name: string;
}

/** Element bounds in window coordinates. */
export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

export const basename = (path: string) =>
  path
    .replace(/[\\/]+$/, "")
    .split(/[\\/]/)
    .pop() || path;

export const dirname = (path: string) => {
  const i = Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\"));
  return i <= 0 ? (i === 0 ? "/" : ".") : path.slice(0, i);
};

export const joinPath = (a: string, b: string) => `${a.replace(/[\\/]+$/, "")}/${b}`;
