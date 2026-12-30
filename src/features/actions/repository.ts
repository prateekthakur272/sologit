/** Opening, creating, cloning and forgetting repositories. */
import type { RepoRef } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import { useAppStore } from "@/state/appStore";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import { reportError } from "./report";

export async function openRepository() {
  const dir = await Platform.pickDirectory("Open Git Repository");
  if (dir !== null) useAppStore.getState().addRepository(dir);
}

export async function initRepository({ announce = true } = {}) {
  const dir = await Platform.pickDirectory("Initialize New Git Repository");
  if (dir === null) return;
  if (await useRepoStore.getState().initRepository(dir)) {
    useAppStore.getState().addRepository(dir);
    if (announce) useUiStore.getState().showToast("Initialized repository");
  } else if (announce) reportError();
}

export function promptCloneRepository({ confirm = "Choose Folder…", pickerTitle = "Clone Destination", announceFailure = true } = {}) {
  useUiStore.getState().prompt({
    title: "Clone Repository",
    label: "Repository URL (HTTPS or SSH)",
    confirm,
    onOk: async (url) => {
      const dir = await Platform.pickDirectory(pickerTitle);
      if (dir === null) return;
      if (await useRepoStore.getState().cloneRepository(url, dir)) {
        useAppStore.getState().addRepository(dir);
        useUiStore.getState().showToast("Cloned repository");
      } else if (announceFailure) reportError();
    },
  });
}

export function confirmRemoveRepository(target: RepoRef) {
  useUiStore.getState().confirm({
    title: "Remove Repository",
    message: `Remove "${target.name}" from SoloGit? Files on disk will not be deleted.`,
    confirm: "Remove",
    onOk: () => {
      useAppStore.getState().removeRepository(target.path);
      useUiStore.getState().showToast(`Removed ${target.name}`);
    },
  });
}
