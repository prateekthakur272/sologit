import { openRepository } from "@/features/actions/repository";
import { hasRepo } from "@/features/actions/report";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

const TAB_KEYS: Record<string, string> = { "1": "Changes", "2": "History", "3": "Stashes", "4": "Conflicts", "5": "Reflog" };

/** Handles the app-wide shortcuts. Returns true when the key was consumed. */
export function handleKey(state: AppState, e: KeyboardEvent, repo: RepoController): boolean {
  if (e.key === "Escape" && state.titleMenu.open !== null) {
    state.titleMenu.close();
    return true;
  }
  if (!e.metaKey && !e.ctrlKey) return false;
  const k = e.key.toLowerCase();
  const loaded = hasRepo(repo);

  // ⇧⌘P is Push (a menu shortcut), so only the unshifted P opens the palette.
  if (k === "k" || (k === "p" && !e.shiftKey)) {
    state.togglePalette();
    return true;
  }
  if (k === "b") {
    state.toggleSidebar();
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
    void openRepository(state);
    return true;
  }
  if (k === "w") {
    const active = state.activeRepo;
    if (!active) return false;
    state.removeRepository(active.path);
    return true;
  }
  if (k === ",") {
    state.openPreferences();
    return true;
  }
  if (k === "=" || k === "+") return (state.zoom(1), true);
  if (k === "-") return (state.zoom(-1), true);
  if (k === "0") return (state.zoom(0), true);
  return false;
}
