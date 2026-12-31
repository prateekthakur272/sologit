import * as gh from "@/ipc/github";
import { Platform } from "@/shared/lib/platform";
import { useGitHubStore } from "@/state/githubStore";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";

/** Opens the active repository on github.com. */
export function openRepoOnGitHub() {
  const remote = useGitHubStore.getState().activeRemote;
  if (remote) void Platform.openUrl(remote.webUrl);
}

/** Opens a specific commit on github.com. */
export function openCommitOnGitHub(sha: string) {
  const remote = useGitHubStore.getState().activeRemote;
  if (remote) void Platform.openUrl(`${remote.webUrl}/commit/${encodeURIComponent(sha)}`);
}

/** Opens a specific branch tree on github.com. */
export function openBranchOnGitHub(branch: string) {
  const remote = useGitHubStore.getState().activeRemote;
  if (remote) void Platform.openUrl(`${remote.webUrl}/tree/${encodeURIComponent(branch)}`);
}

/** Fetches and checks out a pull request branch (`pr-<number>`). */
export async function checkoutPullRequest(number: number): Promise<boolean> {
  const repo = useRepoStore.getState();
  const ui = useUiStore.getState();
  if (!repo.activePath) return false;
  try {
    const branch = await gh.ghCheckoutPr(repo.activePath, number);
    await repo.refresh();
    ui.showToast(`Checked out PR #${number} as "${branch}"`, { tone: "success" });
    return true;
  } catch (e) {
    const msg = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e);
    ui.showToast(msg || `Could not check out PR #${number}`, { tone: "error" });
    return false;
  }
}
