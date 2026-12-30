/** Opening, creating, cloning and forgetting repositories. */
import type { RepoRef } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import { reportError } from "./report";

export async function openRepository(state: AppState) {
  const dir = await Platform.pickDirectory("Open Git Repository");
  if (dir !== null) state.addRepository(dir);
}

export async function initRepository(state: AppState, repo: RepoController, { announce = true } = {}) {
  const dir = await Platform.pickDirectory("Initialize New Git Repository");
  if (dir === null) return;
  if (await repo.initRepository(dir)) {
    state.addRepository(dir);
    if (announce) state.showToast("Initialized repository");
  } else if (announce) reportError(state, repo);
}

export function promptCloneRepository(
  state: AppState,
  repo: RepoController,
  { confirm = "Choose Folder…", pickerTitle = "Clone Destination", announceFailure = true } = {},
) {
  state.prompt({
    title: "Clone Repository",
    label: "Repository URL (HTTPS or SSH)",
    confirm,
    onOk: async (url) => {
      const dir = await Platform.pickDirectory(pickerTitle);
      if (dir === null) return;
      if (await repo.cloneRepository(url, dir)) {
        state.addRepository(dir);
        state.showToast("Cloned repository");
      } else if (announceFailure) reportError(state, repo);
    },
  });
}

export function confirmRemoveRepository(state: AppState, target: RepoRef) {
  state.confirm({
    title: "Remove Repository",
    message: `Remove "${target.name}" from SoloGit? Files on disk will not be deleted.`,
    confirm: "Remove",
    onOk: () => {
      state.removeRepository(target.path);
      state.showToast(`Removed ${target.name}`);
    },
  });
}
