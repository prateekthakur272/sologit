import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import { DiffViewer } from "./DiffViewer";

export const Diff = ({ state, repo }: { state: AppState; repo: RepoController }) => (
  <DiffViewer
    diff={repo.currentDiff}
    loading={repo.diffLoading}
    sideBySide={state.settings.diffSideBySide}
    showLineNumbers={state.settings.showLineNumbers}
    onToggleSideBySide={(v: boolean) => state.updateSettings({ diffSideBySide: v })}
  />
);
