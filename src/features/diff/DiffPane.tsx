import { useAppState, useRepo } from "@/state/context";
import { DiffViewer } from "./DiffViewer";

/** The diff of whatever is selected in the open repository. */
export function DiffPane() {
  const state = useAppState();
  const repo = useRepo();
  return (
    <DiffViewer
      diff={repo.currentDiff}
      loading={repo.diffLoading}
      sideBySide={state.settings.diffSideBySide}
      showLineNumbers={state.settings.showLineNumbers}
      onToggleSideBySide={(diffSideBySide) => state.updateSettings({ diffSideBySide })}
    />
  );
}
