import { AppMenus } from "@/features/menu/menus";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

/** Handles the app-wide shortcuts. Returns true when the key was consumed. */
export function handleKey(state: AppState, e: KeyboardEvent, repo?: RepoController): boolean {
  if (e.key === "Escape" && state.titleMenu.open !== null) {
    state.titleMenu.close();
    return true;
  }
  if (!e.metaKey && !e.ctrlKey) return false;
  const k = e.key.toLowerCase();
  const open = !!repo && repo.activePath !== null;

  // ⇧⌘P is Push (a menu shortcut), so only the unshifted P opens the palette.
  if (k === "k" || (k === "p" && !e.shiftKey)) {
    state.modal = state.modal?.kind === "palette" ? null : { kind: "palette" };
    return true;
  }
  if (k === "b") {
    state.sidebarVisible = !state.sidebarVisible;
    return true;
  }
  if (k === "r" && open) {
    void repo.refresh();
    return true;
  }
  if (open) {
    const tab = ({ "1": "Changes", "2": "History", "3": "Stashes", "4": "Conflicts", "5": "Reflog" } as Record<string, string>)[k];
    if (tab) {
      repo.setCenterTab(tab);
      return true;
    }
  }
  if (k === "o") {
    void AppMenus.openRepo(state);
    return true;
  }
  if (k === "w") {
    const active = state.activeRepo;
    if (!active) return false;
    state.removeRepository(active.path);
    return true;
  }
  if (k === ",") {
    state.modal = { kind: "settings" };
    return true;
  }
  if (k === "=" || k === "+") return (state.zoom(1), true);
  if (k === "-") return (state.zoom(-1), true);
  if (k === "0") return (state.zoom(0), true);
  return false;
}
