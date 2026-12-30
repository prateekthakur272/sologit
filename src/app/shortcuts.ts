import { hasRepo } from "@/features/actions/report";
import { openRepository } from "@/features/actions/repository";
import { selectActiveRepo, useAppStore } from "@/state/appStore";
import { type CenterTab, useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";

const TAB_KEYS: Record<string, CenterTab> = { "1": "Changes", "2": "History", "3": "Stashes", "4": "Conflicts", "5": "Reflog" };

/** Handles the app-wide shortcuts. Returns true when the key was consumed. */
export function handleKey(e: KeyboardEvent): boolean {
  const ui = useUiStore.getState();
  const app = useAppStore.getState();
  const repo = useRepoStore.getState();

  if (e.key === "Escape" && ui.titleMenuOpen !== null) {
    ui.closeTitleMenu();
    return true;
  }
  if (!e.metaKey && !e.ctrlKey) return false;
  const k = e.key.toLowerCase();
  const loaded = hasRepo();

  // ⇧⌘P is Push (a menu shortcut), so only the unshifted P opens the palette.
  if (k === "k" || (k === "p" && !e.shiftKey)) {
    ui.togglePalette();
    return true;
  }
  if (k === "b") {
    app.toggleSidebar();
    return true;
  }
  if (k === "r" && loaded) {
    void repo.refresh();
    return true;
  }
  if (loaded && TAB_KEYS[k]) {
    repo.setCenterTab(TAB_KEYS[k]);
    return true;
  }
  if (k === "o") {
    void openRepository();
    return true;
  }
  if (k === "w") {
    const active = selectActiveRepo(app);
    if (!active) return false;
    app.removeRepository(active.path);
    return true;
  }
  if (k === ",") {
    ui.openPreferences();
    return true;
  }
  if (k === "=" || k === "+") return (app.zoom(1), true);
  if (k === "-") return (app.zoom(-1), true);
  if (k === "0") return (app.zoom(0), true);
  return false;
}
