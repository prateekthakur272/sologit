import { Platform } from "@/shared/lib/platform";
import { useUiStore } from "@/state/uiStore";

/** Copies `text` and says so. */
export function copyWithToast(text: string, message = `Copied "${text}"`) {
  void Platform.copy(text);
  useUiStore.getState().showToast(message);
}
