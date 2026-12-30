import { getVersion } from "@tauri-apps/api/app";
import { invoke } from "@tauri-apps/api/core";

/** Static application configuration: the name, credits and links shown in the About and developer dialogs. */
const HOMEPAGE = "https://github.com/prateekthakur272/sologit";

export const AppConfig = {
  NAME: "SoloGit",
  VENDOR: "Prateek Thakur",
  DESCRIPTION: "A fast, clean, desktop Git client built with Tauri.",
  HOMEPAGE,
  DEVELOPER_URL: "https://github.com/prateekthakur272",
  ISSUES_URL: `${HOMEPAGE}/issues/new`,
  MORE_APPS_URL: "https://prateekthakur272.github.io/github-marketplace/",
  TAGLINE: "A fast, focused desktop Git client — repositories, branches, diffs and history without the clutter.",
  RELEASES_URL: `${HOMEPAGE}/releases/latest`,
  RELEASES_API_URL: "https://api.github.com/repos/prateekthakur272/sologit/releases/latest",
} as const;

export interface HostInfo {
  os: "macos" | "windows" | "linux" | (string & {});
  osVersion: string;
  dataDir: string;
}

/** What the running app reports about itself. Read once at startup, before anything renders. */
export const AppMetadata = {
  version: "dev",
  host: { os: "macos", osVersion: "", dataDir: "" } as HostInfo,
  get full() {
    return this.version;
  },
  get userAgent() {
    return `${AppConfig.NAME}/${this.version}`;
  },
  async load() {
    try {
      this.host = await invoke<HostInfo>("host_info");
      this.version = (await getVersion()).trim() || "dev";
    } catch (e) {
      console.warn("Cannot read the app metadata", e);
    }
  },
};
