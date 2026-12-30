import { AppConfig, AppMetadata } from "@/shared/lib/config";
import { hasUpdate, UpdateChecker } from "@/shared/lib/update";
import type { AppState } from "@/state/appState";

/** A manual update check, from the Help menu. */
export async function checkForUpdates(state: AppState) {
  UpdateChecker.clearDismissed();
  const result = await UpdateChecker.check(AppMetadata.version);
  if (result.error !== null) state.showToast(`Couldn't check for updates: ${result.error}`);
  else if (hasUpdate(result)) {
    state.availableUpdate = result.version;
    state.modal = { kind: "updateAvailable", version: result.version! };
  } else {
    state.availableUpdate = null;
    state.showToast(`${AppConfig.NAME} is up to date (${AppMetadata.version})`);
  }
}
