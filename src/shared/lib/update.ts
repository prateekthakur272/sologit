import { invoke } from "@tauri-apps/api/core";
import { AppConfig, AppMetadata } from "./config";
import { Log } from "./log";
import { AppStore } from "./storage";

/** Result of a single update check. */
export interface UpdateResult {
  version: string | null;
  isDismissed: boolean;
  error: string | null;
}

export const hasUpdate = (r: UpdateResult) => r.version !== null;

export const shouldShowDialog = (r: UpdateResult) => hasUpdate(r) && !r.isDismissed;

interface HttpReply {
  status: number;
  location: string | null;
  body: string;
}

const DISMISSED = "dismissedUpdateVersion";

const get = (url: string, accept: string | null = null) =>
  invoke<HttpReply>("update_get", { url, userAgent: AppMetadata.userAgent, accept });

const describe = (e: unknown) => (e instanceof Error ? e.message : typeof e === "string" ? e : "unexpected answer from GitHub");

/** Reads the newest release tag from the redirect of the releases page, which has no rate limit. */
async function latestFromRedirect(url: string): Promise<{ tag: string | null; none: boolean; problem: string | null }> {
  const res = await get(url);
  if (res.status < 300 || res.status >= 400) return { tag: null, none: false, problem: `GitHub answered ${res.status}` };
  if (!res.location) return { tag: null, none: false, problem: "GitHub sent no release link" };
  const path = new URL(res.location, url).pathname.split("/").filter(Boolean);
  const at = path.lastIndexOf("tag");
  if (at >= 0 && at + 1 < path.length) return { tag: decodeURIComponent(path[at + 1]), none: false, problem: null };
  return { tag: null, none: true, problem: null };
}

async function latestFromApi(url: string): Promise<string> {
  const res = await get(url, "application/vnd.github+json");
  if (res.status === 403 || res.status === 429) throw new Error("GitHub is limiting requests from this network, try again later");
  if (res.status !== 200) throw new Error(`GitHub answered ${res.status}`);
  const tag = (JSON.parse(res.body) as { tag_name?: unknown }).tag_name;
  if (typeof tag !== "string") throw new Error("GitHub sent no release");
  return tag;
}

export function isNewer(remote: string, local: string): boolean {
  const part = (v: string, i: number) => {
    const s = v.split(".")[i] ?? "0";
    return /^\d+$/.test(s) ? Number(s) : 0;
  };
  for (let i = 0; i < 3; i++) {
    const r = part(remote, i);
    const l = part(local, i);
    if (r !== l) return r > l;
  }
  return false;
}

export const UpdateChecker = {
  async check(currentVersion: string): Promise<UpdateResult> {
    let tag: string | null = null;
    let noReleases = false;
    let problems: string[] = [];
    try {
      const r = await latestFromRedirect(AppConfig.RELEASES_URL);
      tag = r.tag;
      noReleases = r.none;
      if (tag === null && !noReleases) problems.push(r.problem!);
    } catch (e) {
      Log.warning("update", "Update check (web) failed", e);
      problems.push(describe(e));
    }
    if (tag === null && !noReleases) {
      try {
        tag = await latestFromApi(AppConfig.RELEASES_API_URL);
        problems = [];
      } catch (e) {
        Log.warning("update", "Update check (API) failed", e);
        problems.push(describe(e));
      }
    }
    if (tag === null) {
      return { version: null, isDismissed: false, error: noReleases || !problems.length ? null : problems[problems.length - 1] };
    }
    const remote = tag.replace(/^v/, "");
    if (!isNewer(remote, currentVersion)) return { version: null, isDismissed: false, error: null };
    return { version: remote, isDismissed: this.isDismissed(remote), error: null };
  },
  dismissVersion: (version: string) => AppStore.setFlag(DISMISSED, version),
  isDismissed: (version: string) => AppStore.flagString(DISMISSED) === version,
  clearDismissed: () => AppStore.setFlag(DISMISSED, null),
};
