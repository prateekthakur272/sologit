import { useEffect } from "react";
import { AppMetadata } from "@/shared/lib/config";
import { AppStore } from "@/shared/lib/storage";
import { hasUpdate, shouldShowDialog, UpdateChecker } from "@/shared/lib/update";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";

/** First-launch work: look for Git, offer onboarding, and check for updates. */
export function useStartup() {
  useEffect(() => {
    void (async () => {
      await useRepoStore.getState().init();
      const ui = useUiStore.getState();
      if (AppStore.flagString("onboardingDone") !== "true" && !ui.modal) ui.setModal({ kind: "onboarding" });
      else if (useRepoStore.getState().missingGit && !ui.modal) ui.setModal({ kind: "installGit" });
      const result = await UpdateChecker.check(AppMetadata.version);
      if (hasUpdate(result)) {
        const latestUi = useUiStore.getState();
        latestUi.setAvailableUpdate(result.version);
        if (shouldShowDialog(result) && !latestUi.modal) latestUi.setModal({ kind: "updateAvailable", version: result.version! });
      }
    })();
  }, []);
}
