import { Platform } from "@/shared/lib/platform";
import type { AppState } from "@/state/appState";

/** Copies `text` and says so. */
export function copyWithToast(state: AppState, text: string, message = `Copied "${text}"`) {
  void Platform.copy(text);
  state.showToast(message);
}
