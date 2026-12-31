import { AppConfig, AppMetadata } from "@/shared/lib/config";
import { hasUpdate, UpdateChecker } from "@/shared/lib/update";
import { useUiStore } from "@/state/uiStore";

/** A manual update check, from the Help menu. */
export async function checkForUpdates() {
  const ui = useUiStore.getState();
  UpdateChecker.clearDismissed();
  const result = await UpdateChecker.check(AppMetadata.version);
  if (result.error !== null) ui.showToast(`Couldn't check for updates: ${result.error}`, { tone: "error" });
  else if (hasUpdate(result)) {
    ui.setAvailableUpdate(result.version);
    ui.setModal({ kind: "updateAvailable", version: result.version! });
  } else {
    ui.setAvailableUpdate(null);
    ui.showToast(`${AppConfig.NAME} is up to date (${AppMetadata.version})`);
  }
}
