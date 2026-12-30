import { useAppStore } from "@/state/appStore";
import { useDiffStore } from "@/state/diffStore";
import { DiffViewer } from "./DiffViewer";

/** The diff of whatever is selected in the open repository. */
export function DiffPane() {
  const diff = useDiffStore((s) => s.currentDiff);
  const loading = useDiffStore((s) => s.diffLoading);
  const sideBySide = useAppStore((s) => s.settings.diffSideBySide);
  const showLineNumbers = useAppStore((s) => s.settings.showLineNumbers);
  const updateSettings = useAppStore((s) => s.updateSettings);
  return (
    <DiffViewer
      diff={diff}
      loading={loading}
      sideBySide={sideBySide}
      showLineNumbers={showLineNumbers}
      onToggleSideBySide={(diffSideBySide) => updateSettings({ diffSideBySide })}
    />
  );
}
