import type { DiffResultDto } from "@/ipc/git";
import { PanelHeader } from "@/shared/components/layout";
import { Segmented } from "@/shared/components/segmented";
import { CenteredMessage } from "@/shared/components/surfaces";
import "@/shared/theme/views.css";
import { DiffLines } from "./DiffLines";
import { DiffStat } from "./DiffStat";
import { cx } from "@/shared/lib/css";
import styles from "./DiffViewer.module.css";

export interface DiffViewerProps {
  diff: DiffResultDto | null;
  loading: boolean;
  sideBySide: boolean;
  showLineNumbers: boolean;
  onToggleSideBySide: (v: boolean) => void;
}

/** Diff viewer with Unified and Side-by-Side modes. */
export function DiffViewer({ diff: d, loading, sideBySide, showLineNumbers, onToggleSideBySide }: DiffViewerProps) {
  return (
    <div className="col fill">
      <PanelHeader
        title={d ? d.path : "Diff"}
        trailing={
          <>
            {d && !d.isBinary && !d.isTooLarge && (
              <div className={cx("row shrink0", styles.stats)}>
                <DiffStat text={`+${d.additions}`} color="var(--ok)" />
                <DiffStat text={`−${d.deletions}`} color="var(--err)" />
              </div>
            )}
            <Segmented
              options={["Unified", "Side by Side"]}
              selected={sideBySide ? "Side by Side" : "Unified"}
              onSelect={(v) => onToggleSideBySide(v === "Side by Side")}
            />
          </>
        }
      />
      <div className="grow">
        {loading ? (
          <CenteredMessage text="Loading diff…" />
        ) : !d ? (
          <CenteredMessage text="Select a file or commit to inspect its diff." />
        ) : d.isBinary ? (
          <CenteredMessage text="Binary file — diff preview unavailable." />
        ) : d.isTooLarge ? (
          <CenteredMessage text="Diff is too large to render (>1 MB or >5,000 lines)." color="var(--warn)" />
        ) : !d.hunks.length ? (
          <CenteredMessage text="No textual differences." />
        ) : (
          <DiffLines diff={d} sideBySide={sideBySide} showLineNumbers={showLineNumbers} />
        )}
      </div>
    </div>
  );
}
