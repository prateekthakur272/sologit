import { useEffect } from "react";
import { AppMetadata } from "@/shared/lib/config";
import { AppStore } from "@/shared/lib/storage";
import { hasUpdate, shouldShowDialog, UpdateChecker } from "@/shared/lib/update";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

/** First-launch work: look for Git, offer onboarding, and check for updates. */
export function useStartup(state: AppState, repo: RepoController) {
  useEffect(() => {
    void (async () => {
      await repo.init();
      if (AppStore.flagString("onboardingDone") !== "true" && !state.modal) state.modal = { kind: "onboarding" };
      else if (repo.missingGit && !state.modal) state.modal = { kind: "installGit" };
      const result = await UpdateChecker.check(AppMetadata.version);
      if (hasUpdate(result)) {
        state.availableUpdate = result.version;
        if (shouldShowDialog(result) && !state.modal) state.modal = { kind: "updateAvailable", version: result.version! };
      }
    })();
  }, [state, repo]);
}
