import { invoke } from "@tauri-apps/api/core";
import { readText, writeText } from "@tauri-apps/plugin-clipboard-manager";
import { open } from "@tauri-apps/plugin-dialog";
import { openUrl } from "@tauri-apps/plugin-opener";
import { AppConfig, AppMetadata } from "./config";
import { Log } from "./log";

async function pick(title: string, directory: boolean): Promise<string | null> {
  try {
    const res = await open({ title, directory, multiple: false });
    return typeof res === "string" ? res : null;
  } catch (e) {
    Log.warning("platform", `${directory ? "Folder" : "File"} dialog failed`, e);
    return null;
  }
}

/** Desktop integration: native dialogs, default browser, file manager, clipboard. */
export const Platform = {
  get isMac() {
    return AppMetadata.host.os === "macos";
  },
  get isWindows() {
    return AppMetadata.host.os === "windows";
  },
  get isLinux() {
    return AppMetadata.host.os === "linux";
  },
  pickDirectory: (title: string) => pick(title, true),
  pickFile: (title: string) => pick(title, false),
  openUrl: (url: string) => openUrl(url).catch(() => {}),
  /** Label for the reveal action in the platform's file manager. */
  get revealLabel() {
    return this.isMac ? "Show in Finder" : this.isWindows ? "Show in Explorer" : "Show in file manager";
  },
  reveal: (path: string) => invoke<void>("reveal_path", { path }).catch(() => {}),
  copy: (text: string) => writeText(text).catch(() => {}),
  paste: () => readText().catch(() => ""),
};

/**
 * Builds the link that opens a new GitHub issue. Only the app version and the operating system are
 * added: no file paths, repository names, or settings.
 */
export const IssueReport = {
  body(): string {
    const os = `${AppMetadata.host.os} ${AppMetadata.host.osVersion}`.replace(/\s+/g, " ").trim();
    return [
      "**What happened?**",
      "",
      "",
      "**What did you expect?**",
      "",
      "",
      "**Steps to reproduce**",
      "1. ",
      "2. ",
      "3. ",
      "",
      "---",
      "**Environment**",
      `- ${AppConfig.NAME} ${AppMetadata.full}`,
      `- OS: ${os}`,
      "",
    ].join("\n");
  },
  url(title = ""): string {
    const q = new URLSearchParams();
    if (title) q.set("title", title);
    q.set("body", this.body());
    return `${AppConfig.ISSUES_URL}?${q}`;
  },
};
